package com.bekotravel.busreservation.common.exception;

public class BusNotFoundException extends BusinessException {

    public BusNotFoundException() {
        super(ErrorCode.BUS_NOT_FOUND);
    }
}
