package com.bekotravel.busreservation.common.security;

/**
 * Permission names as granted authorities. Kept as String constants so they can be used inside
 * {@code @PreAuthorize} expressions; the database table {@code permissions} is the source of truth for mapping.
 */
public final class Permissions {

    public static final String USER_VIEW_SELF = "USER_VIEW_SELF";
    public static final String USER_UPDATE_SELF = "USER_UPDATE_SELF";
    public static final String USER_MANAGE = "USER_MANAGE";
    public static final String STORE_VIEW = "STORE_VIEW";
    public static final String STORE_MANAGE = "STORE_MANAGE";
    public static final String BUS_VIEW = "BUS_VIEW";
    public static final String BUS_MANAGE = "BUS_MANAGE";
    public static final String ROUTE_VIEW = "ROUTE_VIEW";
    public static final String ROUTE_MANAGE = "ROUTE_MANAGE";
    public static final String JOURNEY_VIEW = "JOURNEY_VIEW";
    public static final String JOURNEY_CREATE = "JOURNEY_CREATE";
    public static final String JOURNEY_UPDATE = "JOURNEY_UPDATE";
    public static final String JOURNEY_CANCEL = "JOURNEY_CANCEL";
    public static final String RESERVATION_CREATE = "RESERVATION_CREATE";
    public static final String RESERVATION_VIEW_SELF = "RESERVATION_VIEW_SELF";
    public static final String RESERVATION_VIEW = "RESERVATION_VIEW";
    public static final String RESERVATION_CANCEL_SELF = "RESERVATION_CANCEL_SELF";
    public static final String RESERVATION_CANCEL = "RESERVATION_CANCEL";
    public static final String RESERVATION_CONFIRM = "RESERVATION_CONFIRM";
    public static final String PAYMENT_RECORD = "PAYMENT_RECORD";
    public static final String SHIPMENT_MANAGE = "SHIPMENT_MANAGE";
    public static final String CHECKIN_VIEW = "CHECKIN_VIEW";
    public static final String CHECKIN_EXECUTE = "CHECKIN_EXECUTE";
    public static final String REPORT_VIEW = "REPORT_VIEW";
    public static final String AUDIT_VIEW = "AUDIT_VIEW";
    public static final String SYSTEM_MANAGE = "SYSTEM_MANAGE";

    private Permissions() {
    }
}
