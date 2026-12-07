package com.bekotravel.busreservation.ticket.service;

import com.bekotravel.busreservation.common.config.AppProperties;
import com.bekotravel.busreservation.common.pdf.PdfDocument;
import com.bekotravel.busreservation.common.pdf.PdfDocument.Color;
import com.bekotravel.busreservation.journey.entity.Journey;
import com.bekotravel.busreservation.payment.config.FiscalProperties;
import com.bekotravel.busreservation.payment.service.FiscalStatus;
import com.bekotravel.busreservation.payment.service.PaymentMethod;
import com.bekotravel.busreservation.payment.service.PaymentService;
import com.bekotravel.busreservation.payment.service.ReceiptRecord;
import com.bekotravel.busreservation.reservation.entity.Reservation;
import com.bekotravel.busreservation.reservation.entity.ReservationSeat;
import com.bekotravel.busreservation.reservation.entity.ReservationStatus;
import com.bekotravel.busreservation.route.entity.RouteStop;
import com.bekotravel.busreservation.ticket.entity.Ticket;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;

/**
 * The printable ticket (A4 PDF, Albanian with English labels): one page per passenger with the seat, the trip
 * at the passenger's own stops and the boarding QR code; the first page also carries the fiscal invoice with
 * every element Instruction No. 16/2020 requires (seller and NIPT, invoice number, date and time, business
 * unit, cash register, operator and software codes, items, VAT, total, payment method, currency and exchange
 * rate, NSLF, NIVF and the verification QR code).
 */
@Service
public class TicketPdfService {

    private static final Color NIGHT = Color.hex("0b1424");
    private static final Color INK = Color.hex("172235");
    private static final Color MUTED = Color.hex("5a6578");
    private static final Color LINE = Color.hex("d5dbe4");
    private static final Color SOFT = Color.hex("f1f3f7");
    private static final Color AMBER = Color.hex("f2b33d");
    private static final Color AMBER_DARK = Color.hex("8a5d0c");
    private static final Color RED = Color.hex("c8202a");
    private static final Color LIGHT = Color.hex("c9d0db");
    private static final float LEFT = 40;
    private static final float RIGHT = PdfDocument.WIDTH - 40;
    private static final Locale SQ = Locale.forLanguageTag("sq-AL");

    private final FiscalProperties company;
    private final PaymentService paymentService;
    private final ZoneId zone;
    private final DateTimeFormatter dayFormat;
    private final DateTimeFormatter timeFormat = DateTimeFormatter.ofPattern("HH:mm");
    private final DateTimeFormatter stampFormat = DateTimeFormatter.ofPattern("dd.MM.yyyy HH:mm:ss");

    public TicketPdfService(FiscalProperties company, PaymentService paymentService, AppProperties app) {
        this.company = company;
        this.paymentService = paymentService;
        this.zone = app.booking().businessTimezone();
        this.dayFormat = DateTimeFormatter.ofPattern("EEEE, d MMMM yyyy", SQ);
    }

    public byte[] render(Reservation reservation, Ticket ticket, List<ReservationSeat> seats, ReceiptRecord receipt,
                         String boardingQr) {
        PdfDocument pdf = new PdfDocument("Bileta " + ticket.getTicketNumber());
        Journey journey = reservation.getJourney();
        RouteStop from = reservation.getBoardingStop();
        RouteStop to = reservation.getDropOffStop();
        String fromCity = from == null ? journey.getRoute().getOrigin() : from.getCity();
        String toCity = to == null ? journey.getRoute().getDestination() : to.getCity();
        Instant departs = from == null || from.getDepartureOffsetMinutes() == null ? journey.getDepartureTime()
                : journey.getDepartureTime().plusSeconds(from.getDepartureOffsetMinutes() * 60L);
        Instant arrives = to == null || to.getArrivalOffsetMinutes() == null ? journey.getArrivalTime()
                : journey.getDepartureTime().plusSeconds(to.getArrivalOffsetMinutes() * 60L);

        // The fiscal invoice shares page 1 with the ticket for one or two passengers, else gets its own last page.
        boolean invoiceOnFirstPage = seats.size() <= 2;
        int pages = seats.size() + (invoiceOnFirstPage ? 0 : 1);
        for (int i = 0; i < seats.size(); i++) {
            ReservationSeat seat = seats.get(i);
            pdf.newPage();
            float y = header(pdf);
            if (receipt.fiscalStatus() == FiscalStatus.NOT_FISCALIZED) {
                pdf.fillRect(LEFT, y, RIGHT - LEFT, 24, Color.hex("fbe9ea"));
                pdf.text(LEFT + 10, y + 16, "JO FISKALE – vetëm për testim. NOT A FISCAL INVOICE (test data).",
                        10, true, RED);
                y += 34;
            }
            if (reservation.getStatus() == ReservationStatus.CANCELLED) {
                pdf.text(LEFT, y + 14, "ANULUAR / CANCELLED", 14, true, RED);
                y += 24;
            }
            y = passenger(pdf, y, seat, i + 1, seats.size());
            y = trip(pdf, y, fromCity, toCity, departs, arrives, journey);
            y = ticketInfo(pdf, y, reservation, ticket, boardingQr);
            if (i == 0 && invoiceOnFirstPage) {
                invoice(pdf, y + 4, reservation, seats, receipt, fromCity, toCity);
            } else {
                pdf.text(LEFT, y + 20, "Fatura tatimore nr. " + receipt.receiptNumber() + " ndodhet në faqen "
                        + (invoiceOnFirstPage ? 1 : pages) + ".", 9, false, MUTED);
            }
            footer(pdf, i + 1, pages);
        }
        if (!invoiceOnFirstPage) {
            pdf.newPage();
            invoice(pdf, header(pdf), reservation, seats, receipt, fromCity, toCity);
            footer(pdf, pages, pages);
        }
        return pdf.toBytes();
    }

    // ------------------------------------------------------------------ sections

    private float header(PdfDocument pdf) {
        pdf.fillRect(0, 0, PdfDocument.WIDTH, 84, NIGHT);
        pdf.fillRect(0, 84, PdfDocument.WIDTH, 3, AMBER);
        pdf.text(LEFT, 44, "BEKO TRAVEL", 24, true, Color.WHITE);
        pdf.text(LEFT, 64, "Udhëtoni me besim!", 11, false, AMBER);
        pdf.textRight(RIGHT, 42, "BILETË UDHËTIMI", 16, true, Color.WHITE);
        pdf.textRight(RIGHT, 60, "Travel ticket · Biglietto · Billet", 9, false, LIGHT);
        return 104;
    }

    private float passenger(PdfDocument pdf, float y, ReservationSeat seat, int index, int count) {
        label(pdf, LEFT, y + 10, "UDHËTARI / PASSENGER" + (count > 1 ? "  (" + index + "/" + count + ")" : ""));
        String name = seat.getPassenger().getFirstName() + " " + seat.getPassenger().getLastName();
        pdf.text(LEFT, y + 32, name.trim(), 18, true, INK);
        label(pdf, RIGHT - 110, y + 10, "VENDI / SEAT");
        pdf.textRight(RIGHT, y + 46, seat.getSeat().getSeatNumber(), 36, true, RED);
        pdf.line(LEFT, y + 56, RIGHT, y + 56, 0.8f, LINE);
        return y + 64;
    }

    private float trip(PdfDocument pdf, float y, String fromCity, String toCity, Instant departs, Instant arrives,
                       Journey journey) {
        float mid = LEFT + (RIGHT - LEFT) / 2;
        label(pdf, LEFT, y + 10, "NISJA / DEPARTURE");
        pdf.text(LEFT, y + 34, fromCity, 20, true, INK);
        pdf.text(LEFT, y + 54, day(departs), 10, false, MUTED);
        pdf.text(LEFT, y + 76, time(departs), 22, true, AMBER_DARK);

        pdf.fillRect(mid - 40, y + 30, 80, 3, AMBER);
        pdf.fillRect(mid - 44, y + 28, 7, 7, AMBER);
        pdf.fillRect(mid + 37, y + 28, 7, 7, AMBER);

        label(pdf, mid + 60, y + 10, "MBËRRITJA / ARRIVAL (ORIENTUESE)");
        pdf.text(mid + 60, y + 34, toCity, 20, true, INK);
        pdf.text(mid + 60, y + 54, day(arrives), 10, false, MUTED);
        pdf.text(mid + 60, y + 76, time(arrives), 22, true, INK);

        String line = "Linja " + journey.getRoute().getName().replace("→", "–") + " · " + journey.getRoute().getCode()
                + " · Autobusi " + journey.getBus().getRegistrationNumber() + " · Nisja nga "
                + journey.getRoute().getOrigin() + " " + time(journey.getDepartureTime());
        pdf.text(LEFT, y + 96, line, 9, false, MUTED);
        pdf.line(LEFT, y + 106, RIGHT, y + 106, 0.8f, LINE);
        return y + 114;
    }

    private float ticketInfo(PdfDocument pdf, float y, Reservation reservation, Ticket ticket, String boardingQr) {
        float qrSize = 92;
        pdf.qr(RIGHT - qrSize, y, qrSize, boardingQr);
        pdf.textRight(RIGHT, y + qrSize + 10, "Kodi për hipje / Boarding code", 8, false, MUTED);
        float row = y + 12;
        row = pair(pdf, LEFT, row, "Nr. i biletës / Ticket no.", ticket.getTicketNumber());
        row = pair(pdf, LEFT, row, "Nr. i rezervimit / Booking ref.", reservation.getReservationNumber());
        row = pair(pdf, LEFT, row, "Lëshuar më / Issued", stamp(ticket.getIssuedAt()));
        row = pair(pdf, LEFT, row, "Statusi / Status", status(reservation.getStatus()));
        if (reservation.getContactPhone() != null) {
            row = pair(pdf, LEFT, row, "Kontakti / Contact", reservation.getContactPhone());
        }
        float bottom = Math.max(row, y + qrSize + 16);
        pdf.line(LEFT, bottom + 4, RIGHT, bottom + 4, 0.8f, LINE);
        return bottom + 10;
    }

    private void invoice(PdfDocument pdf, float y, Reservation reservation, List<ReservationSeat> seats,
                         ReceiptRecord r, String fromCity, String toCity) {
        pdf.text(LEFT, y + 14, "FATURË TATIMORE", 13, true, INK);
        pdf.text(LEFT + 128, y + 14, "Fiscal invoice · " + (r.paymentMethod() == PaymentMethod.CASH
                ? "pagesë me para në dorë (cash)" : "pagesë me kartë (card)"), 9, false, MUTED);

        float col2 = LEFT + 265;
        float a = y + 32;
        float b = y + 32;
        a = pair(pdf, LEFT, a, "Shitësi / Seller", r.sellerName());
        a = pair(pdf, LEFT, a, "NIPT", r.sellerNuis());
        a = pair(pdf, LEFT, a, "Adresa", r.sellerAddress());
        a = pair(pdf, LEFT, a, "Kodi i njësisë së biznesit", r.businessUnitCode());
        a = pair(pdf, LEFT, a, "Kodi i pajisjes (TCR)", r.tcrCode());
        b = pair(pdf, col2, b, "Nr. i faturës / Invoice no.", r.receiptNumber());
        b = pair(pdf, col2, b, "Data dhe ora / Date and time", stamp(r.issuedAt()));
        b = pair(pdf, col2, b, "Kodi i operatorit", r.operatorCode());
        b = pair(pdf, col2, b, "Kodi i softuerit", r.softwareCode());
        b = pair(pdf, col2, b, "Monedha / Currency", r.currency() + (r.exchangeRate() == null ? ""
                : "  (1 " + r.currency() + " = " + r.exchangeRate().stripTrailingZeros().toPlainString() + " ALL)"));
        float t = Math.max(a, b) + 6;

        // Items: one line per seat.
        pdf.fillRect(LEFT, t, RIGHT - LEFT, 18, SOFT);
        pdf.text(LEFT + 6, t + 12, "Përshkrimi / Description", 8, true, INK);
        pdf.textRight(RIGHT - 190, t + 12, "Sasia", 8, true, INK);
        pdf.textRight(RIGHT - 120, t + 12, "Çmimi", 8, true, INK);
        pdf.textRight(RIGHT - 70, t + 12, "TVSH", 8, true, INK);
        pdf.textRight(RIGHT - 6, t + 12, "Vlera", 8, true, INK);
        t += 18;
        BigDecimal unit = r.totalAmount().divide(BigDecimal.valueOf(Math.max(1, seats.size())), 2, RoundingMode.HALF_UP);
        for (ReservationSeat seat : seats) {
            pdf.text(LEFT + 6, t + 13, "Biletë " + fromCity + " – " + toCity + ", vendi " + seat.getSeat().getSeatNumber(),
                    8.5f, false, INK);
            pdf.textRight(RIGHT - 190, t + 13, "1", 8.5f, false, INK);
            pdf.textRight(RIGHT - 120, t + 13, money(unit, r.currency()), 8.5f, false, INK);
            pdf.textRight(RIGHT - 70, t + 13, r.vatRate().stripTrailingZeros().toPlainString() + "%", 8.5f, false, INK);
            pdf.textRight(RIGHT - 6, t + 13, money(unit, r.currency()), 8.5f, false, INK);
            pdf.line(LEFT, t + 18, RIGHT, t + 18, 0.5f, LINE);
            t += 18;
        }

        // Totals and fiscal codes, with the verification QR code on the right.
        float qrSize = 88;
        float qrY = t + 8;
        String verifyUrl = paymentService.verifyUrl(r);
        if (verifyUrl != null) {
            pdf.qr(LEFT, qrY, qrSize, verifyUrl);
            pdf.text(LEFT, qrY + qrSize + 10, "Verifikoni faturën / Verify", 7.5f, false, MUTED);
        } else {
            pdf.strokeRect(LEFT, qrY, qrSize, qrSize, 0.8f, LINE);
            pdf.paragraph(LEFT + 8, qrY + 40, qrSize - 16, "Kodi QR jepet pas fiskalizimit", 7.5f, false, MUTED, 10);
        }
        float x = LEFT + qrSize + 16;
        float ty = t + 20;
        ty = total(pdf, x, ty, "Vlera pa TVSH / Net", money(r.netAmount(), r.currency()), false);
        ty = total(pdf, x, ty, "TVSH " + r.vatRate().stripTrailingZeros().toPlainString() + "% / VAT",
                money(r.vatAmount(), r.currency()), false);
        ty = total(pdf, x, ty + 2, "TOTALI / TOTAL", money(r.totalAmount(), r.currency()), true);
        if (r.exchangeRate() != null) {
            ty = total(pdf, x, ty, "Totali në lekë", money(r.totalAmount().multiply(r.exchangeRate())
                    .setScale(2, RoundingMode.HALF_UP), "ALL"), false);
        }
        if (r.vatExemption() != null) {
            pdf.text(x, ty + 4, r.vatExemption(), 8, false, MUTED);
            ty += 14;
        }
        pdf.text(x, ty + 6, "NSLF: " + (r.iic() == null ? "–" : r.iic()), 8, false, INK);
        pdf.text(x, ty + 18, "NIVF: " + (r.fic() == null ? (r.fiscalStatus() == FiscalStatus.PENDING
                ? "në pritje të konfirmimit nga Tatimet" : "–") : r.fic()), 8, false, INK);
    }

    private void footer(PdfDocument pdf, int page, int pages) {
        float y = PdfDocument.HEIGHT - 62;
        pdf.line(LEFT, y, RIGHT, y, 0.8f, LINE);
        pdf.paragraph(LEFT, y + 14, RIGHT - LEFT,
                "Paraqituni në vendnisje të paktën 15 minuta para orës së nisjes, me pasaportë ose letërnjoftim të "
                        + "vlefshëm. Mbajeni biletën (letër ose në telefon) gjatë gjithë udhëtimit. Oraret e "
                        + "mbërritjes janë orientuese.", 7.5f, false, MUTED, 10);
        StringBuilder contacts = new StringBuilder(company.sellerName() + " · NIPT " + company.sellerNuis() + " · Zyra "
                + company.sellerPhone());
        if (!company.driverPhones().isEmpty()) {
            contacts.append(" · Shoferi ").append(company.driverPhones());
        }
        if (!company.sellerEmail().isEmpty()) {
            contacts.append(" · ").append(company.sellerEmail());
        }
        if (!company.transportLicence().isEmpty()) {
            contacts.append(" · Licenca ").append(company.transportLicence());
        }
        pdf.text(LEFT, y + 42, contacts.toString(), 7.5f, true, INK);
        pdf.textRight(RIGHT, y + 54, "Faqja " + page + "/" + pages, 7.5f, false, MUTED);
    }

    // ------------------------------------------------------------------ helpers

    private static void label(PdfDocument pdf, float x, float y, String text) {
        pdf.text(x, y, text, 7.5f, true, MUTED);
    }

    private static float pair(PdfDocument pdf, float x, float y, String key, String value) {
        pdf.text(x, y, key, 7.5f, false, MUTED);
        pdf.text(x, y + 11, value == null ? "–" : value, 9.5f, true, INK);
        return y + 22;
    }

    private static float total(PdfDocument pdf, float x, float y, String key, String value, boolean strong) {
        pdf.text(x, y, key, strong ? 11 : 9, strong, INK);
        pdf.textRight(RIGHT, y, value, strong ? 13 : 9, strong, strong ? RED : INK);
        return y + (strong ? 18 : 13);
    }

    private String day(Instant instant) {
        return dayFormat.format(instant.atZone(zone));
    }

    private String time(Instant instant) {
        return timeFormat.format(instant.atZone(zone));
    }

    private String stamp(Instant instant) {
        return stampFormat.format(instant.atZone(zone));
    }

    private static String money(BigDecimal amount, String currency) {
        String symbol = "EUR".equals(currency) ? "€" : currency + " ";
        return symbol + amount.setScale(2, RoundingMode.HALF_UP).toPlainString().replace('.', ',');
    }

    private static String status(ReservationStatus status) {
        return switch (status) {
            case CONFIRMED -> "E konfirmuar / Confirmed";
            case COMPLETED -> "E përdorur / Completed";
            case CANCELLED -> "E anuluar / Cancelled";
            default -> status.name();
        };
    }
}
