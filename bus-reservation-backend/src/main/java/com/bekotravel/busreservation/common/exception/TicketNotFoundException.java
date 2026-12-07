package com.bekotravel.busreservation.common.exception;

public class TicketNotFoundException extends BusinessException {

    public TicketNotFoundException() {
        super(ErrorCode.TICKET_NOT_FOUND);
    }
}
