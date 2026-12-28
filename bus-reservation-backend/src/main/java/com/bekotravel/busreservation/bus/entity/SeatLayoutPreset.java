package com.bekotravel.busreservation.bus.entity;

/**
 * Ready-made seat layouts of real vehicles, generated when a bus is created.
 */
public enum SeatLayoutPreset {

    /**
     * Mercedes-Benz Sprinter Transfer 45, 22 passenger seats + driver, left-hand drive (driver front-left, sliding
     * door on the right). Seen from above with the front on top, 4 columns: doubles on the left (1-2), the aisle
     * (3), singles on the right (4).
     * <ul>
     *   <li>row 1, the cab: seat 1 next to the driver (column 4);</li>
     *   <li>row 2: seats 2-3 on the left, the door on the right;</li>
     *   <li>rows 3-7: two on the left and one on the right (seats 4-18);</li>
     *   <li>row 8, the back row: four across (seats 19-22).</li>
     * </ul>
     * Beko Travel sells 17 seats: 18 and the back row (19-22) are BLOCKED for luggage.
     */
    SPRINTER_TRANSFER_45
}
