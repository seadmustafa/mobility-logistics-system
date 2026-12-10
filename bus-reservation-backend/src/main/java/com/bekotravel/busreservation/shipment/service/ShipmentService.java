package com.bekotravel.busreservation.shipment.service;

import com.bekotravel.busreservation.audit.entity.AuditAction;
import com.bekotravel.busreservation.audit.service.AuditService;
import com.bekotravel.busreservation.common.config.AppProperties;
import com.bekotravel.busreservation.common.exception.BusinessException;
import com.bekotravel.busreservation.common.exception.ErrorCode;
import com.bekotravel.busreservation.common.exception.JourneyNotFoundException;
import com.bekotravel.busreservation.common.response.ApiError;
import com.bekotravel.busreservation.common.response.PageResponse;
import com.bekotravel.busreservation.common.security.AuthenticatedUser;
import com.bekotravel.busreservation.common.util.PhoneNumbers;
import com.bekotravel.busreservation.payment.service.PaymentMethod;
import com.bekotravel.busreservation.payment.service.PaymentService;
import com.bekotravel.busreservation.payment.service.ReceiptRecord;
import com.bekotravel.busreservation.pricing.CargoPricing;
import com.bekotravel.busreservation.shipment.dto.PublicShipmentRequest;
import com.bekotravel.busreservation.shipment.dto.PublicShipmentResponse;
import com.bekotravel.busreservation.shipment.dto.ShipmentRequest;
import com.bekotravel.busreservation.shipment.dto.ShipmentResponse;
import com.bekotravel.busreservation.shipment.dto.ShipmentStatus;
import lombok.extern.slf4j.Slf4j;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

/**
 * Suitcases, parcels and cargo carried on the coaches, priced by the kilo at the rate of the Italy or France line
 * ({@link CargoPricing}). Website requests arrive as REQUESTED; the office weighs the parcel, accepts it, takes the
 * payment (a fiscal receipt from the same numbering as tickets) and prints the shipment note.
 */
@Slf4j
@Service
public class ShipmentService {

    private static final String ENTITY = "SHIPMENT";
    private static final DateTimeFormatter NUMBER_DAY = DateTimeFormatter.ofPattern("yyyyMMdd");
    private static final int MAX_PAGE_SIZE = 100;

    private static final String SELECT = """
            SELECT s.*, r.name AS route_name, j.departure_time AS journey_departure,
                   b.registration_number AS journey_bus
            FROM shipments s
            LEFT JOIN journeys j ON j.id = s.journey_id
            LEFT JOIN routes r ON r.id = j.route_id
            LEFT JOIN buses b ON b.id = j.bus_id
            """;

    private final JdbcTemplate jdbc;
    private final CargoPricing pricing;
    private final PaymentService paymentService;
    private final AuditService auditService;
    private final Clock clock;
    private final ZoneId zone;

    public ShipmentService(JdbcTemplate jdbc, CargoPricing pricing, PaymentService paymentService,
                           AuditService auditService, AppProperties app, Clock clock) {
        this.jdbc = jdbc;
        this.pricing = pricing;
        this.paymentService = paymentService;
        this.auditService = auditService;
        this.clock = clock;
        this.zone = app.booking().businessTimezone();
    }

    // ------------------------------------------------------------------ create

    /** A parcel taken at the counter: weighed already, so it starts ACCEPTED. */
    @Transactional
    public ShipmentResponse create(AuthenticatedUser actor, ShipmentRequest request) {
        Draft draft = new Draft(request.senderFirstName(), request.senderLastName(), request.senderPassport(),
                phone(request.senderPhone(), "senderPhone"), blankToNull(request.receiverName()),
                optionalPhone(request.receiverPhone(), "receiverPhone"), request.description(), request.weightKg(),
                request.originCity(), request.destinationCity(),
                line(request.originCountry(), request.destinationCountry()), request.notes());
        assertJourney(request.journeyId());
        UUID id = insert(draft, ShipmentStatus.ACCEPTED, "STAFF", request.journeyId(), actor.id());
        ShipmentResponse created = get(id);
        auditService.record(AuditAction.SHIPMENT_CREATED, ENTITY, id, summary(created));
        log.info("Shipment {} created at the counter ({} kg, {})", created.shipmentNumber(), created.weightKg(),
                created.amount());
        return created;
    }

    /** Website calculator: records the request so the office can call the customer back. */
    @Transactional
    public PublicShipmentResponse request(PublicShipmentRequest request) {
        Draft draft = new Draft(request.firstName(), request.lastName(), request.passportNumber(),
                phone(request.phone(), "phone"), null, null, request.description(), request.weightKg(),
                request.originCity(), request.destinationCity(),
                line(request.originCountry(), request.destinationCountry()), null);
        UUID id = insert(draft, ShipmentStatus.REQUESTED, "WEB", null, null);
        ShipmentResponse created = get(id);
        auditService.recordAs(null, AuditAction.SHIPMENT_CREATED, ENTITY, id, null, summary(created));
        return new PublicShipmentResponse(created.shipmentNumber(), created.status(), created.lineCountry(),
                created.weightKg(), created.ratePerKg(), created.amount(), created.currency());
    }

    // ------------------------------------------------------------------ read

    @Transactional(readOnly = true)
    public ShipmentResponse get(UUID id) {
        return jdbc.query(SELECT + " WHERE s.id = ?", this::map, id).stream().findFirst()
                .orElseThrow(() -> new BusinessException(ErrorCode.SHIPMENT_NOT_FOUND));
    }

    /** Newest first; {@code query} matches the number, the sender's name, phone or passport, or the receiver. */
    @Transactional(readOnly = true)
    public PageResponse<ShipmentResponse> list(ShipmentStatus status, String query, int page, int size) {
        int safeSize = Math.max(1, Math.min(size, MAX_PAGE_SIZE));
        int safePage = Math.max(0, page);
        StringBuilder where = new StringBuilder(" WHERE 1 = 1");
        List<Object> args = new ArrayList<>();
        if (status != null) {
            where.append(" AND s.status = ?");
            args.add(status.name());
        }
        if (query != null && !query.isBlank()) {
            String like = "%" + query.trim().toLowerCase(Locale.ROOT).replace("%", "\\%").replace("_", "\\_") + "%";
            where.append(" AND (LOWER(s.shipment_number) LIKE ? OR LOWER(s.sender_first_name || ' ' || "
                    + "s.sender_last_name) LIKE ? OR s.sender_phone LIKE ? OR LOWER(COALESCE(s.sender_passport, '')) "
                    + "LIKE ? OR LOWER(COALESCE(s.receiver_name, '')) LIKE ?)");
            for (int i = 0; i < 5; i++) {
                args.add(like);
            }
        }
        Long total = jdbc.queryForObject("SELECT COUNT(*) FROM shipments s" + where, Long.class, args.toArray());
        List<Object> pageArgs = new ArrayList<>(args);
        pageArgs.add(safeSize);
        pageArgs.add((long) safePage * safeSize);
        List<ShipmentResponse> items = jdbc.query(SELECT + where + " ORDER BY s.created_at DESC, s.id LIMIT ? OFFSET ?",
                this::map, pageArgs.toArray());
        long count = total == null ? 0 : total;
        return new PageResponse<>(items, safePage, safeSize, count, (int) ((count + safeSize - 1) / safeSize));
    }

    // ------------------------------------------------------------------ change

    /** Corrects the details (e.g. the weighed kilos); the price follows. Not after payment or departure. */
    @Transactional
    public ShipmentResponse update(UUID id, ShipmentRequest request) {
        ShipmentResponse before = lock(id);
        if (!before.status().isEditable() || before.paid()) {
            throw new BusinessException(ErrorCode.SHIPMENT_NOT_EDITABLE);
        }
        assertJourney(request.journeyId());
        String line = line(request.originCountry(), request.destinationCountry());
        BigDecimal rate = pricing.ratePerKg(line);
        BigDecimal kg = kg(request.weightKg());
        jdbc.update("""
                UPDATE shipments SET sender_first_name = ?, sender_last_name = ?, sender_passport = ?, sender_phone = ?,
                    receiver_name = ?, receiver_phone = ?, description = ?, weight_kg = ?, origin_city = ?,
                    destination_city = ?, line_country = ?, rate_per_kg = ?, amount = ?, journey_id = ?, notes = ?,
                    version = version + 1, updated_at = ?
                WHERE id = ?
                """, request.senderFirstName().trim(), request.senderLastName().trim(),
                passport(request.senderPassport()), phone(request.senderPhone(), "senderPhone"),
                blankToNull(request.receiverName()), optionalPhone(request.receiverPhone(), "receiverPhone"),
                request.description().trim(), kg, request.originCity().trim(), request.destinationCity().trim(), line,
                rate, pricing.price(line, kg), request.journeyId(), blankToNull(request.notes()), now(), id);
        ShipmentResponse after = get(id);
        auditService.record(AuditAction.SHIPMENT_UPDATED, ENTITY, id, summary(before), summary(after));
        return after;
    }

    @Transactional
    public ShipmentResponse changeStatus(UUID id, ShipmentStatus next) {
        ShipmentResponse before = lock(id);
        if (!before.status().canMoveTo(next)) {
            throw new BusinessException(ErrorCode.INVALID_STATUS_TRANSITION);
        }
        if (next == ShipmentStatus.CANCELLED && before.paid()) {
            // A paid parcel has a fiscal receipt; cancelling needs a credit note, which is done outside the app.
            throw new BusinessException(ErrorCode.SHIPMENT_NOT_EDITABLE);
        }
        jdbc.update("UPDATE shipments SET status = ?, version = version + 1, updated_at = ? WHERE id = ?",
                next.name(), now(), id);
        auditService.record(AuditAction.SHIPMENT_STATUS_CHANGED, ENTITY, id, Map.of("status", before.status()),
                Map.of("status", next));
        return get(id);
    }

    /** Takes the payment and issues the fiscal receipt. A website request is accepted by the payment. */
    @Transactional
    public ShipmentResponse pay(AuthenticatedUser actor, UUID id, PaymentMethod method) {
        ShipmentResponse shipment = lock(id);
        if (shipment.paid() || shipment.status() == ShipmentStatus.CANCELLED) {
            throw new BusinessException(ErrorCode.SHIPMENT_NOT_PAYABLE);
        }
        ReceiptRecord receipt = paymentService.recordShipmentPayment(actor, id, method, shipment.amount(),
                shipment.currency());
        if (shipment.status() == ShipmentStatus.REQUESTED) {
            jdbc.update("UPDATE shipments SET status = 'ACCEPTED', version = version + 1, updated_at = ? WHERE id = ?",
                    now(), id);
        }
        log.info("Shipment {} paid: receipt {}", shipment.shipmentNumber(), receipt.receiptNumber());
        return get(id);
    }

    /** The shipment and its receipt (if paid) for the printed note. */
    @Transactional(readOnly = true)
    public Optional<ReceiptRecord> receipt(UUID id) {
        return paymentService.findForShipment(id);
    }

    // ------------------------------------------------------------------ internals

    private record Draft(String firstName, String lastName, String passport, String phone, String receiverName,
                         String receiverPhone, String description, BigDecimal weightKg, String originCity,
                         String destinationCity, String line, String notes) {
    }

    private UUID insert(Draft d, ShipmentStatus status, String source, UUID journeyId, UUID createdBy) {
        UUID id = UUID.randomUUID();
        Instant now = Instant.now(clock);
        Long seq = jdbc.queryForObject("SELECT nextval('shipment_number_seq')", Long.class);
        String number = "SHP-" + NUMBER_DAY.format(now.atZone(zone)) + "-" + String.format("%06d", seq);
        BigDecimal kg = kg(d.weightKg());
        BigDecimal rate = pricing.ratePerKg(d.line());
        jdbc.update("""
                INSERT INTO shipments (id, shipment_number, status, source, sender_first_name, sender_last_name,
                    sender_passport, sender_phone, receiver_name, receiver_phone, description, weight_kg, origin_city,
                    destination_city, line_country, rate_per_kg, amount, currency, journey_id, notes, created_by,
                    created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, id, number, status.name(), source, d.firstName().trim(), d.lastName().trim(),
                passport(d.passport()), d.phone(), d.receiverName(), d.receiverPhone(), d.description().trim(), kg,
                d.originCity().trim(), d.destinationCity().trim(), d.line(), rate, pricing.price(d.line(), kg),
                CargoPricing.CURRENCY, journeyId, blankToNull(d.notes()), createdBy, Timestamp.from(now),
                Timestamp.from(now));
        return id;
    }

    /** Row lock so two clicks never pay twice or race a status change. */
    private ShipmentResponse lock(UUID id) {
        List<UUID> found = jdbc.query("SELECT id FROM shipments WHERE id = ? FOR UPDATE",
                (rs, i) -> rs.getObject(1, UUID.class), id);
        if (found.isEmpty()) {
            throw new BusinessException(ErrorCode.SHIPMENT_NOT_FOUND);
        }
        return get(id);
    }

    private void assertJourney(UUID journeyId) {
        if (journeyId == null) {
            return;
        }
        Integer n = jdbc.queryForObject("SELECT COUNT(*) FROM journeys WHERE id = ?", Integer.class, journeyId);
        if (n == null || n == 0) {
            throw new JourneyNotFoundException();
        }
    }

    private String line(String originCountry, String destinationCountry) {
        String line = CargoPricing.lineOf(upper(destinationCountry), upper(originCountry));
        if (line == null) {
            throw new BusinessException(ErrorCode.CARGO_LINE_NOT_SERVED);
        }
        return line;
    }

    private Timestamp now() {
        return Timestamp.from(Instant.now(clock));
    }

    private static BigDecimal kg(BigDecimal kg) {
        return kg.setScale(1, java.math.RoundingMode.HALF_UP);
    }

    private static String phone(String raw, String field) {
        return PhoneNumbers.normalize(raw).orElseThrow(() -> new BusinessException(ErrorCode.VALIDATION_FAILED,
                List.of(new ApiError.ErrorDetail(field, "PHONE",
                        "must be an international number with country code, e.g. +355 69 123 4567"))));
    }

    private static String optionalPhone(String raw, String field) {
        return raw == null || raw.isBlank() ? null : phone(raw, field);
    }

    private static String passport(String raw) {
        return raw == null || raw.isBlank() ? null : raw.trim().toUpperCase(Locale.ROOT);
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private static String upper(String value) {
        return value == null ? null : value.trim().toUpperCase(Locale.ROOT);
    }

    private static Map<String, Object> summary(ShipmentResponse s) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("shipmentNumber", s.shipmentNumber());
        map.put("status", s.status());
        map.put("weightKg", s.weightKg());
        map.put("destination", s.destinationCity());
        map.put("amount", s.amount() + " " + s.currency());
        return map;
    }

    private ShipmentResponse map(java.sql.ResultSet rs, int i) throws java.sql.SQLException {
        UUID id = rs.getObject("id", UUID.class);
        UUID journeyId = rs.getObject("journey_id", UUID.class);
        Timestamp departure = rs.getTimestamp("journey_departure");
        ShipmentResponse.JourneyInfo journey = journeyId == null ? null : new ShipmentResponse.JourneyInfo(journeyId,
                rs.getString("route_name"), departure == null ? null : departure.toInstant(), rs.getString("journey_bus"));
        Optional<ReceiptRecord> receipt = paymentService.findForShipment(id);
        return new ShipmentResponse(id, rs.getString("shipment_number"),
                ShipmentStatus.valueOf(rs.getString("status")), rs.getString("source"),
                rs.getString("sender_first_name"), rs.getString("sender_last_name"), rs.getString("sender_passport"),
                rs.getString("sender_phone"), rs.getString("receiver_name"), rs.getString("receiver_phone"),
                rs.getString("description"), rs.getBigDecimal("weight_kg"), rs.getString("origin_city"),
                rs.getString("destination_city"), rs.getString("line_country"), rs.getBigDecimal("rate_per_kg"),
                rs.getBigDecimal("amount"), rs.getString("currency"), journey, rs.getString("notes"),
                receipt.isPresent(), receipt.map(paymentService::toResponse).orElse(null),
                rs.getTimestamp("created_at").toInstant(), rs.getTimestamp("updated_at").toInstant());
    }

}
