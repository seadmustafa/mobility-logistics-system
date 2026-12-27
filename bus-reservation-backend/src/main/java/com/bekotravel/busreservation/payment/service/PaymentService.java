package com.bekotravel.busreservation.payment.service;

import com.bekotravel.busreservation.audit.entity.AuditAction;
import com.bekotravel.busreservation.audit.service.AuditService;
import com.bekotravel.busreservation.common.config.AppProperties;
import com.bekotravel.busreservation.common.exception.BusinessException;
import com.bekotravel.busreservation.common.exception.ErrorCode;
import com.bekotravel.busreservation.common.exception.ReservationNotFoundException;
import com.bekotravel.busreservation.common.security.AuthenticatedUser;
import com.bekotravel.busreservation.payment.config.FiscalProperties;
import com.bekotravel.busreservation.payment.dto.ReceiptResponse;
import com.bekotravel.busreservation.reservation.entity.Reservation;
import com.bekotravel.busreservation.reservation.entity.ReservationStatus;
import com.bekotravel.busreservation.reservation.repository.ReservationRepository;
import com.bekotravel.busreservation.reservation.validation.ReservationAccessPolicy;
import lombok.extern.slf4j.Slf4j;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

/**
 * Records the payment of a confirmed reservation (taken on board or at the office) and issues its fiscal
 * receipt: a gap-free number per year and cash register, the VAT split, the NSLF signed with the fiscal
 * certificate, and the NIVF when the tax administration's CIS answers.
 */
@Slf4j
@Service
public class PaymentService {

    private static final String ENTITY = "RESERVATION";

    private final ReservationRepository reservationRepository;
    private final ReservationAccessPolicy accessPolicy;
    private final FiscalProperties fiscal;
    private final FiscalSigner signer;
    private final FiscalizationGateway gateway;
    private final AuditService auditService;
    private final JdbcTemplate jdbc;
    private final ZoneId zone;
    private final Clock clock;

    public PaymentService(ReservationRepository reservationRepository, ReservationAccessPolicy accessPolicy,
                          FiscalProperties fiscal, FiscalSigner signer, FiscalizationGateway gateway,
                          AuditService auditService, JdbcTemplate jdbc, AppProperties app, Clock clock) {
        this.reservationRepository = reservationRepository;
        this.accessPolicy = accessPolicy;
        this.fiscal = fiscal;
        this.signer = signer;
        this.gateway = gateway;
        this.auditService = auditService;
        this.jdbc = jdbc;
        this.zone = app.booking().businessTimezone();
        this.clock = clock;
    }

    @Transactional
    public ReceiptResponse recordPayment(AuthenticatedUser actor, UUID reservationId, PaymentMethod method) {
        // Row lock: two clicks on "paid" never create two receipts or burn a number.
        jdbc.query("SELECT id FROM reservations WHERE id = ? FOR UPDATE", rs -> null, reservationId);
        Reservation reservation = reservationRepository.findWithDetailsById(reservationId)
                .orElseThrow(ReservationNotFoundException::new);
        accessPolicy.assertCanTakePayment(actor, reservation);
        if (reservation.getStatus() != ReservationStatus.CONFIRMED
                && reservation.getStatus() != ReservationStatus.COMPLETED) {
            throw new BusinessException(ErrorCode.RESERVATION_NOT_PAYABLE);
        }
        if (find(reservationId).isPresent()) {
            throw new BusinessException(ErrorCode.PAYMENT_ALREADY_RECORDED);
        }
        ReceiptRecord record = issue(actor, reservationId, null, method, reservation.getTotalAmount(),
                reservation.getCurrency());
        Map<String, Object> after = new LinkedHashMap<>();
        after.put("receiptNumber", record.receiptNumber());
        after.put("paymentMethod", method);
        after.put("total", record.totalAmount() + " " + record.currency());
        after.put("fiscalStatus", record.fiscalStatus());
        auditService.record(AuditAction.PAYMENT_RECORDED, ENTITY, reservationId, Map.of(), after);
        log.info("Payment of {} recorded: receipt {} ({})", reservation.getReservationNumber(),
                record.receiptNumber(), record.fiscalStatus());
        return toResponse(record);
    }

    /**
     * The receipt of a shipment. The caller (ShipmentService) has locked the shipment row, checked that it may be
     * paid and that it has no receipt yet.
     */
    @Transactional
    public ReceiptRecord recordShipmentPayment(AuthenticatedUser actor, UUID shipmentId, PaymentMethod method,
                                               BigDecimal total, String currency) {
        if (findForShipment(shipmentId).isPresent()) {
            throw new BusinessException(ErrorCode.PAYMENT_ALREADY_RECORDED);
        }
        ReceiptRecord record = issue(actor, null, shipmentId, method, total, currency);
        auditService.record(AuditAction.PAYMENT_RECORDED, "SHIPMENT", shipmentId, Map.of(),
                Map.of("receiptNumber", record.receiptNumber(), "paymentMethod", method,
                        "total", record.totalAmount() + " " + record.currency()));
        return record;
    }

    /**
     * Writes the receipt: a gap-free number per year and cash register, the VAT split (prices include VAT), the
     * NSLF when fiscalization is on, and the NIVF when the CIS answers.
     */
    private ReceiptRecord issue(AuthenticatedUser actor, UUID reservationId, UUID shipmentId, PaymentMethod method,
                                BigDecimal amount, String currency) {
        Instant now = Instant.now(clock);
        OffsetDateTime issued = now.atZone(zone).toOffsetDateTime().withNano(0);
        int year = issued.getYear();
        int ord = nextNumber(year, fiscal.tcrCode());
        // "<n>/<year>/<TCR>"; until the cash register is registered, "<n>/<year>".
        String number = ord + "/" + year + (fiscal.tcrCode().isEmpty() ? "" : "/" + fiscal.tcrCode());

        BigDecimal total = amount.setScale(2, RoundingMode.HALF_UP);
        BigDecimal rate = fiscal.vatRate();
        // Prices include VAT. By default (app.fiscal.vat-on-gross) the VAT is the rate of the price paid
        // (€70 at 21%: VAT €14.70, net €55.30), as the business asked; otherwise net = total / (1 + rate).
        BigDecimal vat;
        BigDecimal net;
        if (fiscal.vatOnGross()) {
            vat = total.multiply(rate).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
            net = total.subtract(vat);
        } else {
            net = total.multiply(BigDecimal.valueOf(100))
                    .divide(BigDecimal.valueOf(100).add(rate), 2, RoundingMode.HALF_UP);
            vat = total.subtract(net);
        }
        BigDecimal exchangeRate = "EUR".equals(currency) ? fiscal.eurToAll() : null;

        String iic = null;
        String iicSignature = null;
        FiscalStatus status = FiscalStatus.NOT_FISCALIZED;
        if (fiscal.enabled() && signer.canSign()) {
            FiscalSigner.Signed signed = signer.sign(fiscal.sellerNuis(), issued, ord, fiscal.businessUnitCode(),
                    fiscal.tcrCode(), fiscal.softwareCode(), total);
            iic = signed.iic();
            iicSignature = signed.signature();
            status = FiscalStatus.PENDING;
        }

        UUID id = UUID.randomUUID();
        jdbc.update("""
                INSERT INTO fiscal_receipts (id, reservation_id, shipment_id, receipt_number, ord_number, receipt_year,
                    issued_at, seller_nuis, seller_name, seller_address, business_unit_code, tcr_code, software_code,
                    operator_code, payment_method, currency, exchange_rate, net_amount, vat_rate, vat_amount,
                    total_amount, vat_exemption, iic, iic_signature, fic, fiscal_status, paid_by)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)
                """, id, reservationId, shipmentId, number, ord, year, Timestamp.from(issued.toInstant()),
                fiscal.sellerNuis(), fiscal.sellerName(), fiscal.sellerAddress(), fiscal.businessUnitCode(),
                fiscal.tcrCode(), fiscal.softwareCode(), fiscal.operatorCode(), method.name(), currency,
                exchangeRate, net, rate, vat, total, rate.signum() == 0 ? fiscal.vatExemption() : null, iic,
                iicSignature, status.name(), actor.id());

        ReceiptRecord record = findById(id).orElseThrow();
        if (status == FiscalStatus.PENDING) {
            String fic = gateway.register(record);
            if (fic != null) {
                jdbc.update("UPDATE fiscal_receipts SET fic = ?, fiscal_status = 'FISCALIZED', version = version + 1 "
                        + "WHERE id = ?", fic, id);
                record = findById(id).orElseThrow();
            }
        }
        return record;
    }

    private Optional<ReceiptRecord> findById(UUID id) {
        return jdbc.query("SELECT * FROM fiscal_receipts WHERE id = ?", ROW, id).stream().findFirst();
    }

    public Optional<ReceiptRecord> findForShipment(UUID shipmentId) {
        return jdbc.query("SELECT * FROM fiscal_receipts WHERE shipment_id = ?", ROW, shipmentId)
                .stream().findFirst();
    }

    public Optional<ReceiptRecord> find(UUID reservationId) {
        return jdbc.query("SELECT * FROM fiscal_receipts WHERE reservation_id = ?", ROW, reservationId)
                .stream().findFirst();
    }

    public ReceiptResponse toResponse(ReceiptRecord r) {
        return new ReceiptResponse(r.id(), r.reservationId(), r.shipmentId(), r.receiptNumber(), r.issuedAt(), r.sellerNuis(),
                r.businessUnitCode(), r.tcrCode(), r.softwareCode(), r.operatorCode(), r.paymentMethod(),
                r.currency(), r.exchangeRate(), r.netAmount(), r.vatRate(), r.vatAmount(), r.totalAmount(),
                r.vatExemption(), r.iic(), r.fic(), r.fiscalStatus(), verifyUrl(r));
    }

    /**
     * The tax administration's verification link encoded in the receipt QR code (null when the receipt is not
     * fiscal): {@code …/invoice-check/#/verify?iic=&tin=&crtd=&ord=&bu=&cr=&sw=&prc=}.
     */
    public String verifyUrl(ReceiptRecord r) {
        if (r.iic() == null) {
            return null;
        }
        String created = FiscalSigner.ISSUE_TIME.format(r.issuedAt().atZone(zone).toOffsetDateTime());
        return fiscal.verifyUrl() + "?iic=" + r.iic() + "&tin=" + enc(r.sellerNuis()) + "&crtd=" + enc(created)
                + "&ord=" + r.ordNumber() + "&bu=" + enc(r.businessUnitCode()) + "&cr=" + enc(r.tcrCode())
                + "&sw=" + enc(r.softwareCode()) + "&prc=" + r.totalAmount().setScale(2, RoundingMode.HALF_UP);
    }

    /** Next number for the year and cash register; rolled back with the transaction, so there are no gaps. */
    private int nextNumber(int year, String tcr) {
        Integer next = jdbc.queryForObject("""
                INSERT INTO fiscal_counters (receipt_year, tcr_code, last_number) VALUES (?, ?, 1)
                ON CONFLICT (receipt_year, tcr_code) DO UPDATE SET last_number = fiscal_counters.last_number + 1
                RETURNING last_number
                """, Integer.class, year, tcr);
        return next == null ? 1 : next;
    }

    private static String enc(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }

    private static final RowMapper<ReceiptRecord> ROW = (rs, i) -> new ReceiptRecord(
            rs.getObject("id", UUID.class), rs.getObject("reservation_id", UUID.class),
            rs.getObject("shipment_id", UUID.class),
            rs.getString("receipt_number"), rs.getInt("ord_number"), rs.getInt("receipt_year"),
            rs.getTimestamp("issued_at").toInstant(), rs.getString("seller_nuis"), rs.getString("seller_name"),
            rs.getString("seller_address"), rs.getString("business_unit_code"), rs.getString("tcr_code"),
            rs.getString("software_code"), rs.getString("operator_code"),
            PaymentMethod.valueOf(rs.getString("payment_method")), rs.getString("currency"),
            rs.getBigDecimal("exchange_rate"), rs.getBigDecimal("net_amount"), rs.getBigDecimal("vat_rate"),
            rs.getBigDecimal("vat_amount"), rs.getBigDecimal("total_amount"), rs.getString("vat_exemption"),
            rs.getString("iic"), rs.getString("iic_signature"), rs.getString("fic"),
            FiscalStatus.valueOf(rs.getString("fiscal_status")), rs.getObject("paid_by", UUID.class));
}
