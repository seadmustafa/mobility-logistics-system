package com.bekotravel.busreservation.bus.entity;

/**
 * Ready-made seat layouts of real vehicles, generated when a bus is created.
 */
public enum SeatLayoutPreset {

    /**
     * Mercedes-Benz Sprinter Transfer 45 as Beko Travel runs it: 17 passenger seats + driver, left-hand drive
     * (driver front-left, sliding door on the right), the back of the vehicle kept for luggage. Seen from above
     * with the front on top, 4 columns: doubles on the left (1-2), the aisle (3), singles on the right (4).
     * <ul>
     *   <li>row 1, the cab: seat 1 next to the driver (column 4);</li>
     *   <li>row 2: seats 2-3 on the left, the door on the right;</li>
     *   <li>rows 3-6: two on the left and one on the right (seats 4-15);</li>
     *   <li>row 7: seats 16-17 on the left; behind them, the luggage area.</li>
     * </ul>
     */
    SPRINTER_TRANSFER_45
}
