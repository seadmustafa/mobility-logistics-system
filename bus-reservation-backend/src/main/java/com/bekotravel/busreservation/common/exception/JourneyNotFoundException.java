package com.bekotravel.busreservation.common.exception;

public class JourneyNotFoundException extends BusinessException {

    public JourneyNotFoundException() {
        super(ErrorCode.JOURNEY_NOT_FOUND);
    }
}
