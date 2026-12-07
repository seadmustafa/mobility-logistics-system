package com.bekotravel.busreservation.common.exception;

import com.bekotravel.busreservation.common.response.ApiError;

import java.util.List;

public class SeatAlreadyReservedException extends BusinessException {

    public SeatAlreadyReservedException(List<String> seatNumbers) {
        super(ErrorCode.SEAT_ALREADY_RESERVED, seatNumbers.stream()
                .map(n -> new ApiError.ErrorDetail("seatIds", "SEAT_ALREADY_RESERVED", n))
                .toList());
    }

    public SeatAlreadyReservedException() {
        super(ErrorCode.SEAT_ALREADY_RESERVED);
    }
}
