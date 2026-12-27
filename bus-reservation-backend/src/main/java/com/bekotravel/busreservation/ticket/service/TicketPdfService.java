package com.bekotravel.busreservation.ticket.service;

import com.bekotravel.busreservation.common.config.AppProperties;
import com.bekotravel.busreservation.common.pdf.PdfDocument;
import com.bekotravel.busreservation.common.pdf.PdfDocument.Color;
import com.bekotravel.busreservation.journey.entity.Journey;
import com.bekotravel.busreservation.payment.config.FiscalProperties;
import com.bekotravel.busreservation.payment.service.PaymentMethod;
import com.bekotravel.busreservation.payment.service.PaymentService;
import com.bekotravel.busreservation.payment.service.ReceiptRecord;
import com.bekotravel.busreservation.reservation.entity.Reservation;
import com.bekotravel.busreservation.reservation.entity.ReservationPassenger;
import com.bekotravel.busreservation.reservation.entity.ReservationSeat;
import com.bekotravel.busreservation.reservation.entity.ReservationStatus;
import com.bekotravel.busreservation.route.entity.RouteStop;
import com.bekotravel.busreservation.shipment.dto.ShipmentResponse;
import com.bekotravel.busreservation.shipment.dto.ShipmentStatus;
import com.bekotravel.busreservation.ticket.entity.Ticket;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * The printable ticket (A4 PDF, Albanian with English labels): one page per passenger with the seat, the trip
 * at the passenger's own stops and the boarding QR code; the first page also carries the fiscal invoice with
 * every element Instruction No. 16/2020 requires (seller and NIPT, invoice number, date and time, business
 * unit, cash register, operator and software codes, items, VAT, total, payment method, currency and exchange
 * rate, NSLF, NIVF and the verification QR code).
 * <p>
 * Each passenger's page shows their passport and phone and the trip between their own stops; the invoice lists
 * every passenger's fare and any extra luggage. The same layout prints the shipment note of a parcel
 * ({@link #renderShipment}).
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

    private final PdfDocument.Jpeg logo;

    public TicketPdfService(FiscalProperties company, PaymentService paymentService, AppProperties app) {
        this.logo = loadLogo();
        this.company = company;
        this.paymentService = paymentService;
        this.zone = app.booking().businessTimezone();
        this.dayFormat = DateTimeFormatter.ofPattern("EEEE, d MMMM yyyy", SQ);
    }

    public byte[] render(Reservation reservation, Ticket ticket, List<ReservationSeat> seats, ReceiptRecord receipt,
                         String boardingQr) {
        PdfDocument pdf = new PdfDocument("Bileta " + ticket.getTicketNumber());
        Journey journey = reservation.getJourney();
        List<InvoiceItem> items = items(reservation, seats, receipt);

        // The fiscal invoice shares page 1 with the ticket for one or two passengers, else gets its own last page.
        boolean invoiceOnFirstPage = seats.size() <= 2;
        int pages = seats.size() + (invoiceOnFirstPage ? 0 : 1);
        for (int i = 0; i < seats.size(); i++) {
            ReservationSeat seat = seats.get(i);
            pdf.newPage();
            float y = header(pdf, "BILETË UDHËTIMI", "Travel ticket · Biglietto · Billet");
            if (reservation.getStatus() == ReservationStatus.CANCELLED) {
                pdf.text(LEFT, y + 14, "ANULUAR / CANCELLED", 14, true, RED);
                y += 24;
            }
            Leg leg = leg(reservation, seat.getPassenger());
            y = passenger(pdf, y, seat, i + 1, seats.size());
            y = trip(pdf, y, leg, journey);
            y = ticketInfo(pdf, y, reservation, ticket, boardingQr);
            if (i == 0 && invoiceOnFirstPage) {
                invoice(pdf, y + 4, receipt, items);
            } else {
                pdf.text(LEFT, y + 20, "Fatura tatimore nr. " + receipt.receiptNumber() + " ndodhet në faqen "
                        + (invoiceOnFirstPage ? 1 : pages) + ".", 9, false, MUTED);
            }
            footer(pdf, i + 1, pages);
        }
        if (!invoiceOnFirstPage) {
            pdf.newPage();
            invoice(pdf, header(pdf, "BILETË UDHËTIMI", "Travel ticket · Biglietto · Billet"), receipt, items);
            footer(pdf, pages, pages);
        }
        return pdf.toBytes();
    }

    /**
     * The shipment note (fletë-dërgese) of a suitcase, parcel or cargo: sender, receiver, route, weight and price,
     * and the fiscal invoice once paid. Printed twice in practice: one copy for the customer, one on the parcel.
     */
    public byte[] renderShipment(ShipmentResponse s, ReceiptRecord receipt) {
        PdfDocument pdf = new PdfDocument("Dërgesa " + s.shipmentNumber());
        pdf.newPage();
        float y = header(pdf, "FLETË-DËRGESË", "Shipment note · Spedizione · Envoi");
        if (s.status() == ShipmentStatus.CANCELLED) {
            pdf.text(LEFT, y + 14, "ANULUAR / CANCELLED", 14, true, RED);
            y += 24;
        }

        float mid = LEFT + (RIGHT - LEFT) / 2;
        label(pdf, LEFT, y + 10, "DËRGUESI / SENDER");
        pdf.text(LEFT, y + 32, (s.senderFirstName() + " " + s.senderLastName()).trim(), 16, true, INK);
        float a = pair(pdf, LEFT, y + 46, "Pasaporta / Passport", s.senderPassport());
        a = pair(pdf, LEFT, a, "Telefoni / Phone", s.senderPhone());
        label(pdf, mid + 10, y + 10, "MARRËSI / RECEIVER");
        pdf.text(mid + 10, y + 32, s.receiverName() == null ? "–" : s.receiverName(), 16, true, INK);
        float b = pair(pdf, mid + 10, y + 46, "Telefoni / Phone", s.receiverPhone());
        y = Math.max(a, b) + 2;
        pdf.line(LEFT, y, RIGHT, y, 0.8f, LINE);

        label(pdf, LEFT, y + 16, "NGA / FROM");
        pdf.text(LEFT, y + 38, s.originCity(), 20, true, INK);
        pdf.fillRect(mid - 40, y + 32, 80, 3, AMBER);
        pdf.fillRect(mid - 44, y + 30, 7, 7, AMBER);
        pdf.fillRect(mid + 37, y + 30, 7, 7, AMBER);
        label(pdf, mid + 60, y + 16, "PËR / TO");
        pdf.text(mid + 60, y + 38, s.destinationCity(), 20, true, INK);
        y += 50;
        if (s.journey() != null) {
            String trip = "Udhëtimi " + s.journey().routeName().replace("→", "–")
                    + (s.journey().departureTime() == null ? "" : " · " + day(s.journey().departureTime()) + " "
                    + time(s.journey().departureTime()))
                    + (s.journey().busRegistration() == null ? "" : " · Autobusi " + s.journey().busRegistration());
            pdf.text(LEFT, y + 6, trip, 9, false, MUTED);
            y += 14;
        }
        pdf.line(LEFT, y + 4, RIGHT, y + 4, 0.8f, LINE);

        float qrSize = 92;
        float row = y + 18;
        pdf.qr(RIGHT - qrSize, y + 10, qrSize, s.shipmentNumber());
        pdf.textRight(RIGHT, y + qrSize + 20, "Kodi i dërgesës / Shipment code", 8, false, MUTED);
        row = pair(pdf, LEFT, row, "Nr. i dërgesës / Shipment no.", s.shipmentNumber());
        row = pair(pdf, LEFT, row, "Pesha / Weight", kg(s.weightKg()) + " kg");
        row = pair(pdf, LEFT, row, "Tarifa / Rate", money(s.ratePerKg(), s.currency()) + " / kg ("
                + ("FR".equals(s.lineCountry()) ? "linja e Francës" : "linja e Italisë") + ")");
        row = pair(pdf, LEFT, row, "Pranuar më / Accepted", stamp(s.createdAt()));
        float descY = row;
        pdf.text(LEFT, descY, "Përmbajtja / Contents", 7.5f, false, MUTED);
        row = pdf.paragraph(LEFT, descY + 11, RIGHT - LEFT - qrSize - 20, s.description(), 9.5f, true, INK, 12);
        if (s.notes() != null) {
            row = pdf.paragraph(LEFT, row + 6, RIGHT - LEFT - qrSize - 20, "Shënime: " + s.notes(), 8.5f, false,
                    MUTED, 11);
        }
        y = Math.max(row + 6, y + qrSize + 28);
        pdf.line(LEFT, y, RIGHT, y, 0.8f, LINE);

        if (receipt != null) {
            invoice(pdf, y + 4, receipt, List.of(new InvoiceItem("Dërgesë " + s.originCity() + " – "
                    + s.destinationCity() + ", " + s.description(), kg(s.weightKg()) + " kg", s.ratePerKg(),
                    s.amount())));
        } else {
            total(pdf, LEFT, y + 24, "PËR T'U PAGUAR / AMOUNT DUE", money(s.amount(), s.currency()), true);
            pdf.text(LEFT, y + 44, "E papaguar – fatura tatimore lëshohet në momentin e pagesës.", 9, false, MUTED);
        }
        shipmentFooter(pdf);
        return pdf.toBytes();
    }

    // ------------------------------------------------------------------ sections

    /** One line of the invoice. */
    private record InvoiceItem(String description, String quantity, BigDecimal unitPrice, BigDecimal amount) {
    }

    /** Where one passenger gets on and off, and when. */
    private record Leg(String fromCity, String toCity, Instant departs, Instant arrives) {
    }

    /** The passenger's own stops, else the reservation's, else the whole route. */
    private static Leg leg(Reservation reservation, ReservationPassenger passenger) {
        Journey journey = reservation.getJourney();
        RouteStop from = passenger != null && passenger.getBoardingStop() != null ? passenger.getBoardingStop()
                : reservation.getBoardingStop();
        RouteStop to = passenger != null && passenger.getDropOffStop() != null ? passenger.getDropOffStop()
                : reservation.getDropOffStop();
        String fromCity = from == null ? journey.getRoute().getOrigin() : from.getCity();
        String toCity = to == null ? journey.getRoute().getDestination() : to.getCity();
        Instant departs = from == null || from.getDepartureOffsetMinutes() == null ? journey.getDepartureTime()
                : journey.getDepartureTime().plusSeconds(from.getDepartureOffsetMinutes() * 60L);
        Instant arrives = to == null || to.getArrivalOffsetMinutes() == null ? journey.getArrivalTime()
                : journey.getDepartureTime().plusSeconds(to.getArrivalOffsetMinutes() * 60L);
        return new Leg(fromCity, toCity, departs, arrives);
    }

    /**
     * One line per seat at the passenger's fare, plus one per passenger with extra luggage. Older bookings have no
     * per-passenger fare: the paid total (less luggage) is split evenly.
     */
    private static List<InvoiceItem> items(Reservation reservation, List<ReservationSeat> seats, ReceiptRecord r) {
        BigDecimal luggage = BigDecimal.ZERO;
        for (ReservationSeat seat : seats) {
            if (seat.getPassenger() != null && seat.getPassenger().getLuggageFee() != null) {
                luggage = luggage.add(seat.getPassenger().getLuggageFee());
            }
        }
        BigDecimal even = r.totalAmount().subtract(luggage)
                .divide(BigDecimal.valueOf(Math.max(1, seats.size())), 2, RoundingMode.HALF_UP);
        List<InvoiceItem> items = new ArrayList<>();
        for (ReservationSeat seat : seats) {
            ReservationPassenger p = seat.getPassenger();
            Leg leg = leg(reservation, p);
            BigDecimal fare = p != null && p.getFare() != null ? p.getFare() : even;
            items.add(new InvoiceItem("Biletë " + leg.fromCity() + " – " + leg.toCity() + ", vendi "
                    + seat.getSeat().getSeatNumber(), "1", fare, fare));
        }
        for (ReservationSeat seat : seats) {
            ReservationPassenger p = seat.getPassenger();
            if (p != null && p.getLuggageFee() != null && p.getLuggageFee().signum() > 0) {
                BigDecimal kg = p.getExtraLuggageKg() == null ? BigDecimal.ZERO : p.getExtraLuggageKg();
                BigDecimal rate = kg.signum() == 0 ? p.getLuggageFee()
                        : p.getLuggageFee().divide(kg, 2, RoundingMode.HALF_UP);
                items.add(new InvoiceItem("Bagazh shtesë – " + (p.getFirstName() + " " + p.getLastName()).trim(),
                        kg(kg) + " kg", rate, p.getLuggageFee()));
            }
        }
        return items;
    }

    private float header(PdfDocument pdf, String title, String subtitle) {
        pdf.fillRect(0, 0, PdfDocument.WIDTH, 84, NIGHT);
        pdf.fillRect(0, 84, PdfDocument.WIDTH, 3, AMBER);
        // The Beko Travel logo (black on white) on a white tile.
        float logoW = 168;
        float logoH = logoW * logo.height() / logo.width();
        pdf.fillRect(LEFT, 16, logoW + 20, logoH + 14, Color.WHITE);
        pdf.image(LEFT + 10, 23, logoW, logoH, logo);
        pdf.text(LEFT, 16 + logoH + 14 + 13, "Udhëtoni me besim!", 9.5f, false, AMBER);
        pdf.textRight(RIGHT, 36, title, 16, true, Color.WHITE);
        pdf.textRight(RIGHT, 52, subtitle, 9, false, LIGHT);
        pdf.textRight(RIGHT, 70, "NIPT " + company.sellerNuis(), 10, true, AMBER);
        return 104;
    }

    private float passenger(PdfDocument pdf, float y, ReservationSeat seat, int index, int count) {
        label(pdf, LEFT, y + 10, "UDHËTARI / PASSENGER" + (count > 1 ? "  (" + index + "/" + count + ")" : ""));
        ReservationPassenger p = seat.getPassenger();
        String name = p.getFirstName() + " " + p.getLastName();
        pdf.text(LEFT, y + 32, name.trim(), 18, true, INK);
        label(pdf, RIGHT - 110, y + 10, "VENDI / SEAT");
        pdf.textRight(RIGHT, y + 46, seat.getSeat().getSeatNumber(), 36, true, RED);
        StringBuilder details = new StringBuilder();
        if (p.getPassportNumber() != null) {
            details.append("Pasaporta / Passport: ").append(p.getPassportNumber());
        }
        if (p.getPhone() != null) {
            details.append(details.isEmpty() ? "" : "   ·   ").append("Tel: ").append(p.getPhone());
        }
        if (p.getExtraLuggageKg() != null && p.getExtraLuggageKg().signum() > 0) {
            details.append(details.isEmpty() ? "" : "   ·   ").append("Bagazh shtesë: ")
                    .append(kg(p.getExtraLuggageKg())).append(" kg");
        }
        if (details.isEmpty()) {
            pdf.line(LEFT, y + 56, RIGHT, y + 56, 0.8f, LINE);
            return y + 64;
        }
        pdf.text(LEFT, y + 50, details.toString(), 9.5f, false, INK);
        pdf.line(LEFT, y + 62, RIGHT, y + 62, 0.8f, LINE);
        return y + 70;
    }

    private float trip(PdfDocument pdf, float y, Leg leg, Journey journey) {
        String fromCity = leg.fromCity();
        String toCity = leg.toCity();
        Instant departs = leg.departs();
        Instant arrives = leg.arrives();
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
        float qrSize = 104;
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

    private void invoice(PdfDocument pdf, float y, ReceiptRecord r, List<InvoiceItem> items) {
        pdf.text(LEFT, y + 14, "FATURË TATIMORE", 13, true, INK);
        pdf.text(LEFT + 128, y + 14, "Fiscal invoice · " + (r.paymentMethod() == PaymentMethod.CASH
                ? "pagesë me para në dorë (cash)" : "pagesë me kartë (card)"), 9, false, MUTED);

        float col2 = LEFT + 265;
        float a = y + 32;
        float b = y + 32;
        a = pair(pdf, LEFT, a, "Shitësi / Seller", r.sellerName());
        a = pair(pdf, LEFT, a, "NIPT", r.sellerNuis());
        a = pair(pdf, LEFT, a, "Adresa", r.sellerAddress());
        a = optionalPair(pdf, LEFT, a, "Kodi i njësisë së biznesit", r.businessUnitCode());
        a = optionalPair(pdf, LEFT, a, "Kodi i pajisjes (TCR)", r.tcrCode());
        b = pair(pdf, col2, b, "Nr. i faturës / Invoice no.", r.receiptNumber());
        b = pair(pdf, col2, b, "Data dhe ora / Date and time", stamp(r.issuedAt()));
        b = optionalPair(pdf, col2, b, "Kodi i operatorit", r.operatorCode());
        b = optionalPair(pdf, col2, b, "Kodi i softuerit", r.softwareCode());
        b = pair(pdf, col2, b, "Monedha / Currency", r.currency() + (r.exchangeRate() == null ? ""
                : "  (1 " + r.currency() + " = " + r.exchangeRate().stripTrailingZeros().toPlainString() + " ALL)"));
        float t = Math.max(a, b) + 6;

        // Items: one line per seat and per extra luggage.
        pdf.fillRect(LEFT, t, RIGHT - LEFT, 18, SOFT);
        pdf.text(LEFT + 6, t + 12, "Përshkrimi / Description", 8, true, INK);
        pdf.textRight(RIGHT - 190, t + 12, "Sasia", 8, true, INK);
        pdf.textRight(RIGHT - 120, t + 12, "Çmimi", 8, true, INK);
        pdf.textRight(RIGHT - 70, t + 12, "TVSH", 8, true, INK);
        pdf.textRight(RIGHT - 6, t + 12, "Vlera", 8, true, INK);
        t += 18;
        for (InvoiceItem item : items) {
            String description = item.description();
            float maxWidth = RIGHT - LEFT - 250;
            if (PdfDocument.width(description, 8.5f, false) > maxWidth) {
                while (description.length() > 4 && PdfDocument.width(description + "…", 8.5f, false) > maxWidth) {
                    description = description.substring(0, description.length() - 1);
                }
                description = description.strip() + "…";
            }
            pdf.text(LEFT + 6, t + 13, description, 8.5f, false, INK);
            pdf.textRight(RIGHT - 190, t + 13, item.quantity(), 8.5f, false, INK);
            pdf.textRight(RIGHT - 120, t + 13, money(item.unitPrice(), r.currency()), 8.5f, false, INK);
            pdf.textRight(RIGHT - 70, t + 13, r.vatRate().stripTrailingZeros().toPlainString() + "%", 8.5f, false, INK);
            pdf.textRight(RIGHT - 6, t + 13, money(item.amount(), r.currency()), 8.5f, false, INK);
            pdf.line(LEFT, t + 18, RIGHT, t + 18, 0.5f, LINE);
            t += 18;
        }

        // Totals (prices include VAT) and, once fiscalized, the fiscal codes with the verification QR code.
        float qrSize = 88;
        float qrY = t + 8;
        String verifyUrl = paymentService.verifyUrl(r);
        float x = LEFT;
        if (verifyUrl != null) {
            pdf.qr(LEFT, qrY, qrSize, verifyUrl);
            pdf.text(LEFT, qrY + qrSize + 10, "Verifikoni faturën / Verify", 7.5f, false, MUTED);
            x = LEFT + qrSize + 16;
        }
        String rate = r.vatRate().stripTrailingZeros().toPlainString();
        float ty = t + 20;
        ty = total(pdf, x, ty, "Vlera pa TVSH / Net", money(r.netAmount(), r.currency()), false);
        ty = total(pdf, x, ty, "TVSH " + rate + "% / VAT " + rate + "%", money(r.vatAmount(), r.currency()), false);
        ty = total(pdf, x, ty + 2, "TOTALI me TVSH / TOTAL incl. VAT", money(r.totalAmount(), r.currency()), true);
        if (r.exchangeRate() != null) {
            ty = total(pdf, x, ty, "Totali në lekë", money(r.totalAmount().multiply(r.exchangeRate())
                    .setScale(2, RoundingMode.HALF_UP), "ALL"), false);
        }
        if (r.vatExemption() != null && !r.vatExemption().isBlank()) {
            pdf.text(x, ty + 4, r.vatExemption(), 8, false, MUTED);
            ty += 14;
        }
        if (r.iic() != null) {
            pdf.text(x, ty + 6, "NSLF: " + r.iic(), 8, false, INK);
            pdf.text(x, ty + 18, "NIVF: " + (r.fic() == null ? "në pritje të konfirmimit nga Tatimet" : r.fic()),
                    8, false, INK);
        }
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

    private void shipmentFooter(PdfDocument pdf) {
        float y = PdfDocument.HEIGHT - 62;
        pdf.line(LEFT, y, RIGHT, y, 0.8f, LINE);
        pdf.paragraph(LEFT, y + 14, RIGHT - LEFT,
                "Dërgesa merret në dorëzim me këtë fletë dhe një dokument identifikimi. Mos dërgoni sende të "
                        + "ndaluara, të rrezikshme apo para në dorë. Pesha e konfirmuar në zyrë përcakton çmimin.",
                7.5f, false, MUTED, 10);
        pdf.text(LEFT, y + 42, company.sellerName() + " · NIPT " + company.sellerNuis() + " · Zyra "
                + company.sellerPhone(), 7.5f, true, INK);
    }

    // ------------------------------------------------------------------ helpers

    /** The Beko Travel wordmark printed in the header (classpath {@code pdf/logo.jpg}, RGB JPEG). */
    private static PdfDocument.Jpeg loadLogo() {
        try (InputStream in = new ClassPathResource("pdf/logo.jpg").getInputStream()) {
            return PdfDocument.Jpeg.read(in.readAllBytes());
        } catch (IOException e) {
            throw new UncheckedIOException("pdf/logo.jpg is missing from the classpath", e);
        }
    }

    private static String kg(BigDecimal kg) {
        return kg.setScale(1, RoundingMode.HALF_UP).toPlainString().replace('.', ',');
    }

    private static void label(PdfDocument pdf, float x, float y, String text) {
        pdf.text(x, y, text, 7.5f, true, MUTED);
    }

    private static float pair(PdfDocument pdf, float x, float y, String key, String value) {
        pdf.text(x, y, key, 7.5f, false, MUTED);
        pdf.text(x, y + 11, value == null ? "–" : value, 9.5f, true, INK);
        return y + 22;
    }

    /** A key/value pair, left out when the value is not set (e.g. fiscal codes before registration). */
    private static float optionalPair(PdfDocument pdf, float x, float y, String key, String value) {
        return value == null || value.isBlank() ? y : pair(pdf, x, y, key, value);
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
