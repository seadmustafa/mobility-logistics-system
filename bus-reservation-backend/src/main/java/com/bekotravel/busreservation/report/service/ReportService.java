package com.bekotravel.busreservation.report.service;

import com.bekotravel.busreservation.common.config.AppProperties;
import com.bekotravel.busreservation.common.response.PageResponse;
import com.bekotravel.busreservation.common.security.AuthenticatedUser;
import com.bekotravel.busreservation.common.util.DateRange;
import com.bekotravel.busreservation.report.dto.JourneyReportRow;
import com.bekotravel.busreservation.report.dto.ReportFilter;
import com.bekotravel.busreservation.report.dto.ReservationReportResponse;
import com.bekotravel.busreservation.report.dto.SeatUtilizationRow;
import com.bekotravel.busreservation.report.dto.StoreReportRow;
import com.bekotravel.busreservation.store.service.StoreAccessService;
import org.springframework.data.domain.Pageable;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * Read-only aggregate reports computed in PostgreSQL. Only aggregated figures are returned.
 */
@Service
@Transactional(readOnly = true)
public class ReportService {

    /** Reservations whose seats were given back: not counted as sold. */
    private static final java.util.Set<String> RELEASED_STATUSES = java.util.Set.of("CANCELLED", "EXPIRED");
    /** Only confirmed business counts as revenue; unconfirmed website holds (PENDING) do not. */
    private static final java.util.Set<String> REVENUE_STATUSES = java.util.Set.of("CONFIRMED", "COMPLETED", "NO_SHOW");

    private static final String ACTIVE_SEAT_COUNT =
            "(SELECT COUNT(*) FROM bus_seats bs WHERE bs.bus_id = j.bus_id AND bs.status = 'ACTIVE')";
    private static final String SOLD_SEAT_COUNT =
            "(SELECT COUNT(*) FROM reservation_seats rs WHERE rs.journey_id = j.id AND rs.released_at IS NULL)";

    private final NamedParameterJdbcTemplate jdbc;
    private final StoreAccessService storeAccessService;
    private final AppProperties.Booking booking;

    public ReportService(NamedParameterJdbcTemplate jdbc, StoreAccessService storeAccessService,
                         AppProperties properties) {
        this.jdbc = jdbc;
        this.storeAccessService = storeAccessService;
        this.booking = properties.booking();
    }

    // ------------------------------------------------------------------ reservations (ADMIN)

    public ReservationReportResponse reservations(ReportFilter f) {
        DateRange range = range(f);
        SqlConditions c = new SqlConditions()
                .add("r.created_at >= :from", "from", ts(range.from()))
                .add("r.created_at < :to", "to", ts(range.to()))
                .add("j.store_id = :storeId", "storeId", f.storeId())
                .add("j.route_id = :routeId", "routeId", f.routeId())
                .add("r.journey_id = :journeyId", "journeyId", f.journeyId())
                .add("r.status = :status", "status", f.status());
        String sql = """
                SELECT r.status, r.currency, COUNT(*) AS reservations,
                       COALESCE(SUM((SELECT COUNT(*) FROM reservation_seats rs WHERE rs.reservation_id = r.id)), 0) AS seats,
                       COALESCE(SUM(r.total_amount), 0) AS amount
                FROM reservations r JOIN journeys j ON j.id = r.journey_id
                """ + c.where() + " GROUP BY r.status, r.currency ORDER BY r.status, r.currency";
        List<ReservationReportResponse.StatusRow> rows = jdbc.query(sql, c.params(), (rs, i) ->
                new ReservationReportResponse.StatusRow(rs.getString("status"), rs.getString("currency"),
                        rs.getLong("reservations"), rs.getLong("seats"), rs.getBigDecimal("amount")));

        long totalReservations = rows.stream().mapToLong(ReservationReportResponse.StatusRow::reservations).sum();
        long totalSeats = rows.stream().filter(r -> !RELEASED_STATUSES.contains(r.status()))
                .mapToLong(ReservationReportResponse.StatusRow::seats).sum();
        Map<String, BigDecimal> revenue = new HashMap<>();
        rows.stream().filter(r -> REVENUE_STATUSES.contains(r.status()))
                .forEach(r -> revenue.merge(r.currency(), r.amount(), BigDecimal::add));
        return new ReservationReportResponse(f.from(), f.to(), totalReservations, totalSeats, rows,
                revenue.entrySet().stream().sorted(Map.Entry.comparingByKey())
                        .map(e -> new ReservationReportResponse.CurrencyAmount(e.getKey(), e.getValue())).toList());
    }

    // ------------------------------------------------------------------ journeys (ADMIN)

    public PageResponse<JourneyReportRow> journeys(ReportFilter f, Pageable pageable) {
        SqlConditions c = journeyConditions(f);
        String from = " FROM journeys j JOIN routes rt ON rt.id = j.route_id JOIN stores s ON s.id = j.store_id ";
        Long total = jdbc.queryForObject("SELECT COUNT(*)" + from + c.where(), c.params(), Long.class);
        MapSqlParameterSource params = c.params()
                .addValue("limit", pageable.getPageSize())
                .addValue("offset", pageable.getOffset());
        String sql = "SELECT j.id, rt.code AS route_code, s.code AS store_code, j.departure_time, j.status, "
                + "j.currency, " + ACTIVE_SEAT_COUNT + " AS capacity, " + SOLD_SEAT_COUNT + " AS sold, "
                + "(SELECT COUNT(*) FROM reservations r WHERE r.journey_id = j.id "
                + "AND r.status NOT IN ('CANCELLED', 'EXPIRED')) AS reservations, "
                + "(SELECT COALESCE(SUM(r.total_amount), 0) FROM reservations r WHERE r.journey_id = j.id "
                + "AND r.status IN ('CONFIRMED', 'COMPLETED', 'NO_SHOW')) AS revenue"
                + from + c.where() + " ORDER BY j.departure_time DESC, j.id LIMIT :limit OFFSET :offset";
        List<JourneyReportRow> rows = jdbc.query(sql, params, (rs, i) -> {
            int capacity = rs.getInt("capacity");
            int sold = rs.getInt("sold");
            return new JourneyReportRow(rs.getObject("id", UUID.class), rs.getString("route_code"),
                    rs.getString("store_code"), rs.getTimestamp("departure_time").toInstant(), rs.getString("status"),
                    capacity, sold, percent(sold, capacity), rs.getLong("reservations"), rs.getBigDecimal("revenue"),
                    rs.getString("currency"));
        });
        long totalElements = total == null ? 0 : total;
        int totalPages = (int) Math.ceil((double) totalElements / pageable.getPageSize());
        return new PageResponse<>(rows, pageable.getPageNumber(), pageable.getPageSize(), totalElements, totalPages);
    }

    // ------------------------------------------------------------------ seat utilization (ADMIN)

    public List<SeatUtilizationRow> seatUtilization(ReportFilter f) {
        SqlConditions c = journeyConditions(f).always("j.status <> 'CANCELLED'");
        String sql = "SELECT rt.id, rt.code, rt.name, COUNT(*) AS journeys, COALESCE(SUM(x.capacity), 0) AS capacity, "
                + "COALESCE(SUM(x.sold), 0) AS sold FROM (SELECT j.route_id, " + ACTIVE_SEAT_COUNT + " AS capacity, "
                + SOLD_SEAT_COUNT + " AS sold FROM journeys j" + c.where() + ") x "
                + "JOIN routes rt ON rt.id = x.route_id GROUP BY rt.id, rt.code, rt.name ORDER BY rt.code";
        return jdbc.query(sql, c.params(), (rs, i) -> {
            long capacity = rs.getLong("capacity");
            long sold = rs.getLong("sold");
            return new SeatUtilizationRow(rs.getObject("id", UUID.class), rs.getString("code"), rs.getString("name"),
                    rs.getLong("journeys"), capacity, sold, percent(sold, capacity));
        });
    }

    // ------------------------------------------------------------------ store report (STORE_MANAGER / ADMIN)

    public List<StoreReportRow> stores(AuthenticatedUser actor, ReportFilter f) {
        if (f.storeId() != null) {
            storeAccessService.assertCanAccessStore(actor, f.storeId());
        }
        DateRange range = range(f);
        var scope = storeAccessService.storeScope(actor);
        Set<UUID> storeIds = f.storeId() != null ? Set.of(f.storeId()) : scope.orElse(null);
        if (storeIds != null && storeIds.isEmpty()) {
            return List.of();
        }
        SqlConditions storeFilter = new SqlConditions().add("s.id IN (:storeIds)", "storeIds", storeIds);
        SqlConditions jf = new SqlConditions()
                .add("j.departure_time >= :from", "from", ts(range.from()))
                .add("j.departure_time < :to", "to", ts(range.to()))
                .add("j.route_id = :routeId", "routeId", f.routeId());
        MapSqlParameterSource params = new MapSqlParameterSource(storeFilter.params().getValues());
        params.addValues(jf.params().getValues());
        String journeyScope = " AND j.store_id = s.id" + jf.and();
        String sql = "SELECT s.id, s.code, s.name, "
                + "(SELECT COUNT(*) FROM journeys j WHERE j.status <> 'CANCELLED'" + journeyScope + ") AS journeys, "
                + "(SELECT COUNT(*) FROM reservations r JOIN journeys j ON j.id = r.journey_id WHERE r.status <> 'CANCELLED'"
                + journeyScope + ") AS reservations, "
                + "(SELECT COUNT(*) FROM reservations r JOIN journeys j ON j.id = r.journey_id WHERE r.status = 'CANCELLED'"
                + journeyScope + ") AS cancelled, "
                + "(SELECT COUNT(*) FROM reservation_seats rs JOIN journeys j ON j.id = rs.journey_id WHERE rs.released_at IS NULL"
                + journeyScope + ") AS sold, "
                + "(SELECT COUNT(*) FROM check_ins ci JOIN tickets t ON t.id = ci.ticket_id "
                + "JOIN reservations r ON r.id = t.reservation_id JOIN journeys j ON j.id = r.journey_id "
                + "WHERE ci.status = 'CHECKED_IN'" + journeyScope + ") AS check_ins "
                + "FROM stores s" + storeFilter.where() + " ORDER BY s.code";
        List<Object[]> base = jdbc.query(sql, params, (rs, i) -> new Object[]{
                rs.getObject("id", UUID.class), rs.getString("code"), rs.getString("name"), rs.getLong("journeys"),
                rs.getLong("reservations"), rs.getLong("cancelled"), rs.getLong("sold"), rs.getLong("check_ins")});

        String revenueSql = "SELECT j.store_id, r.currency, SUM(r.total_amount) AS amount FROM reservations r "
                + "JOIN journeys j ON j.id = r.journey_id JOIN stores s ON s.id = j.store_id "
                + "WHERE r.status <> 'CANCELLED'" + storeFilter.and() + jf.and()
                + " GROUP BY j.store_id, r.currency ORDER BY r.currency";
        Map<UUID, List<ReservationReportResponse.CurrencyAmount>> revenue = new HashMap<>();
        jdbc.query(revenueSql, params, rs -> {
            revenue.computeIfAbsent(rs.getObject("store_id", UUID.class), k -> new ArrayList<>())
                    .add(new ReservationReportResponse.CurrencyAmount(rs.getString("currency"),
                            rs.getBigDecimal("amount")));
        });
        return base.stream().map(r -> new StoreReportRow((UUID) r[0], (String) r[1], (String) r[2], (long) r[3],
                (long) r[4], (long) r[5], (long) r[6], (long) r[7],
                revenue.getOrDefault((UUID) r[0], List.of()))).toList();
    }

    // ------------------------------------------------------------------ helpers

    private SqlConditions journeyConditions(ReportFilter f) {
        DateRange range = range(f);
        return new SqlConditions()
                .add("j.departure_time >= :from", "from", ts(range.from()))
                .add("j.departure_time < :to", "to", ts(range.to()))
                .add("j.store_id = :storeId", "storeId", f.storeId())
                .add("j.route_id = :routeId", "routeId", f.routeId())
                .add("j.id = :journeyId", "journeyId", f.journeyId())
                .add("j.status = :status", "status", f.status());
    }

    private DateRange range(ReportFilter f) {
        return DateRange.ofLocalDates(f.from(), f.to(), booking.businessTimezone());
    }

    private static Timestamp ts(Instant instant) {
        return instant == null ? null : Timestamp.from(instant);
    }

    private static double percent(long part, long whole) {
        return whole == 0 ? 0.0 : Math.round(part * 10000.0 / whole) / 100.0;
    }
}
