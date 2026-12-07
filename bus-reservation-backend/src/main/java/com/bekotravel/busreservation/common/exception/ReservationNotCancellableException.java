package com.bekotravel.busreservation.common.exception;

public class ReservationNotCancellableException extends BusinessException {

    public ReservationNotCancellableException(ErrorCode reason) {
        super(reason);
    }

    public ReservationNotCancellableException() {
        super(ErrorCode.RESERVATION_NOT_CANCELLABLE);
    }
}
