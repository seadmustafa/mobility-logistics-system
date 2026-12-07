package com.bekotravel.busreservation.common.exception;

public class UnauthorizedReservationAccessException extends BusinessException {

    public UnauthorizedReservationAccessException() {
        super(ErrorCode.UNAUTHORIZED_RESERVATION_ACCESS);
    }
}
