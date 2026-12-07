// Texts of the real booking flow (seat hold + WhatsApp confirmation). Merged over the base dictionaries
// in i18n.tsx, so keys defined here replace the older "booking request" wording.

type Dict = Record<string, string>;

export const bookingSq: Dict = {
  "book.phone": "Telefoni (WhatsApp)",
  "book.phoneHint":
    "Me prefiksin e shtetit, p.sh. +355 69 123 4567. Rezervimin e konfirmojmë në WhatsApp.",
  "book.phoneInvalid": "Shkruani numrin me prefiksin e shtetit, p.sh. +355 69 123 4567.",
  "book.emailOptional": "Email (opsional)",
  "wizard.passengers.name": "Emri dhe mbiemri si në pasaportë",
  "wizard.passengers.nameNeedsSurname": "Shkruani emrin dhe mbiemrin.",
  "wizard.trip.departsAt": "Nisja",
  "wizard.trip.arrivesAt": "Mbërritja",
  "wizard.trip.perSeat": "për vend",
  "wizard.trip.loading": "Duke ngarkuar nisjet…",
  "wizard.trip.loadError": "Nisjet nuk u ngarkuan. Provoni përsëri ose na shkruani në WhatsApp.",
  "wizard.review.disclaimer":
    "Pas rezervimit, vendet tuaja mbahen për 2 orë. Konfirmojeni në WhatsApp për t'i mbajtur. Pagesa bëhet në autobus ose në zyrën tonë.",
  "wizard.review.submit": "Rezervo dhe mbaj vendet",
  "wizard.review.total": "Totali",
  "wizard.review.payOnBoard": "Paguhet në autobus ose në zyrë",
  "wizard.confirm.title": "Vendet tuaja janë mbajtur",
  "wizard.confirm.saveHint":
    "Ruajeni këtë kod: ju duhet bashkë me numrin e telefonit për të parë statusin.",
  "wizard.confirm.holdUntil": "Të mbajtura deri më",
  "wizard.confirm.seats": "Vendi",
  "wizard.confirm.whatsappCta": "Konfirmo në WhatsApp",
  "wizard.confirm.whatsappHint":
    "Na dërgoni mesazhin e përgatitur në WhatsApp. Ne e konfirmojmë rezervimin dhe ju dërgojmë biletën.",
  "wizard.confirm.next1": "Shtypni “Konfirmo në WhatsApp” dhe dërgoni mesazhin e përgatitur.",
  "wizard.confirm.next2":
    "Ne e konfirmojmë rezervimin në WhatsApp. Nëse nuk konfirmohet në kohë, vendet lirohen automatikisht.",
  "wizard.confirm.next3":
    "Paguani në autobus ose në zyrë. Statusin e shihni me kodin dhe numrin e telefonit.",
  "whatsapp.greeting": "Përshëndetje Beko Travel, dua të konfirmoj rezervimin {ref}.",
  "whatsapp.trip": "Udhëtimi",
  "whatsapp.date": "Data",
  "whatsapp.passengers": "Pasagjerët",
  "whatsapp.name": "Emri",
  "whatsapp.phone": "Telefoni",
  "status.sub": "Vendosni kodin e referencës dhe numrin e telefonit me të cilin rezervuat.",
  "status.notFound":
    "Nuk gjetëm asnjë rezervim me këtë kod dhe numër telefoni. Kontrolloni të dyja dhe provoni përsëri.",
  "status.pendingTitle": "Pret konfirmimin tuaj",
  "status.pendingDesc":
    "Vendet tuaja janë mbajtur. Konfirmojeni në WhatsApp para se të mbarojë koha, përndryshe vendet lirohen.",
  "status.cancelledDesc": "Ky rezervim u anulua.",
  "status.expiredTitle": "Koha e mbajtjes mbaroi",
  "status.expiredDesc":
    "Rezervimi nuk u konfirmua në kohë dhe vendet u liruan. Mund të rezervoni përsëri.",
  "status.completedTitle": "Udhëtimi përfundoi",
  "status.completedDesc": "Faleminderit që udhëtuat me Beko Travel.",
  "status.no_showTitle": "Nuk u paraqit",
  "status.no_showDesc": "Ky rezervim u shënua si i paparaqitur. Na kontaktoni nëse është gabim.",
  "status.ticket": "Bileta",
  "status.downloadTicket": "Shkarko biletën (PDF)",
  "status.ticketAfterPayment":
    "Bileta me faturën tatimore jepet pasi të paguani në autobus ose në zyrë.",
  "status.bookAgain": "Rezervo përsëri",
  "bookingErrors.NOT_ENOUGH_SEATS":
    "Nuk ka mjaftueshëm vende të lira në këtë datë. Zgjidhni një datë tjetër.",
  "bookingErrors.TOO_MANY_ACTIVE_HOLDS":
    "Ky numër telefoni ka tashmë rezervime që presin konfirmim. Konfirmojini ato në WhatsApp ose na kontaktoni.",
  "bookingErrors.JOURNEY_NOT_BOOKABLE":
    "Kjo nisje nuk pranon më rezervime. Zgjidhni një datë tjetër.",
  "bookingErrors.SEAT_ALREADY_RESERVED": "Vendet sapo u zunë. Provoni përsëri.",
  "bookingErrors.TOO_MANY_REQUESTS":
    "Shumë përpjekje. Provoni përsëri pas pak ose na shkruani në WhatsApp.",
  "bookingErrors.NETWORK_ERROR":
    "Shërbimi i rezervimeve nuk arrihet tani. Provoni përsëri pas pak.",
  "bookingErrors.generic": "Diçka shkoi keq. Provoni përsëri ose na shkruani në WhatsApp.",
  "staff.login": "Hyrja e stafit",
  "wizard.passengers.nameHint":
    "Shkruani emrin dhe mbiemrin e çdo udhëtari saktësisht siç janë shkruar në pasaportë.",
  "wizard.passengers.minorNoteTitle": "Udhëtim i të miturit",
  "wizard.passengers.minorNote":
    "Fëmija nën 18 vjeç duhet të udhëtojë i shoqëruar nga të dy prindërit, ose të ketë me vete Autorizimin për Udhëtimin e Fëmijës së Mitur (deklaratë noteriale e prindit/prindërve që nuk udhëtojnë), së bashku me pasaportën e tij të vlefshme.",
  "wizard.date.monthly": "Shiko datat e muajit",
  "wizard.date.none": "—",
  "wizard.date.prevMonth": "Muaji i kaluar",
  "wizard.date.nextMonth": "Muaji tjetër",
  "wizard.date.noDeparture": "Nuk ka nisje në këtë datë.",
  "wizard.date.nextAvailable": "Nisja e radhës",
};

export const bookingEn: Dict = {
  "book.phone": "Phone (WhatsApp)",
  "book.phoneHint":
    "With country code, e.g. +355 69 123 4567. We confirm your booking on WhatsApp.",
  "book.phoneInvalid": "Enter the number with its country code, e.g. +355 69 123 4567.",
  "book.emailOptional": "Email (optional)",
  "wizard.passengers.name": "Full name as in passport",
  "wizard.passengers.nameNeedsSurname": "Enter first and last name.",
  "wizard.trip.departsAt": "Departs",
  "wizard.trip.arrivesAt": "Arrives",
  "wizard.trip.perSeat": "per seat",
  "wizard.trip.loading": "Loading departures…",
  "wizard.trip.loadError":
    "We couldn't load the departures. Please try again or message us on WhatsApp.",
  "wizard.review.disclaimer":
    "After you book, your seats are held for 2 hours. Confirm on WhatsApp to keep them. You pay on board or at our office.",
  "wizard.review.submit": "Book and hold my seats",
  "wizard.review.total": "Total",
  "wizard.review.payOnBoard": "Paid on board or at our office",
  "wizard.confirm.title": "Your seats are held",
  "wizard.confirm.saveHint":
    "Save this code: you need it with your phone number to check your status.",
  "wizard.confirm.holdUntil": "Held until",
  "wizard.confirm.seats": "Seat",
  "wizard.confirm.whatsappCta": "Confirm on WhatsApp",
  "wizard.confirm.whatsappHint":
    "Send us the prepared message on WhatsApp. We confirm your booking and send you your ticket.",
  "wizard.confirm.next1": "Tap “Confirm on WhatsApp” and send the prepared message.",
  "wizard.confirm.next2":
    "We confirm your booking on WhatsApp. If it isn't confirmed in time, the seats are released automatically.",
  "wizard.confirm.next3":
    "Pay on board or at our office. Check your status anytime with your reference code and phone number.",
  "whatsapp.greeting": "Hello Beko Travel, I would like to confirm my booking {ref}.",
  "whatsapp.trip": "Trip",
  "whatsapp.date": "Date",
  "whatsapp.passengers": "Passengers",
  "whatsapp.name": "Name",
  "whatsapp.phone": "Phone",
  "status.sub": "Enter your reference code and the phone number you booked with.",
  "status.notFound":
    "We couldn't find a booking with that reference code and phone number. Check both and try again.",
  "status.pendingTitle": "Waiting for your confirmation",
  "status.pendingDesc":
    "Your seats are held. Confirm on WhatsApp before the hold ends, otherwise the seats are released.",
  "status.cancelledDesc": "This booking was cancelled.",
  "status.expiredTitle": "Hold expired",
  "status.expiredDesc":
    "The booking wasn't confirmed in time and the seats were released. You can book again.",
  "status.completedTitle": "Trip completed",
  "status.completedDesc": "Thank you for travelling with Beko Travel.",
  "status.no_showTitle": "Not boarded",
  "status.no_showDesc": "This booking was marked as not boarded. Contact us if this is a mistake.",
  "status.ticket": "Ticket",
  "status.downloadTicket": "Download the ticket (PDF)",
  "status.ticketAfterPayment":
    "The ticket with the fiscal invoice is available once you have paid on board or at the office.",
  "status.bookAgain": "Book again",
  "bookingErrors.NOT_ENOUGH_SEATS":
    "There aren't enough free seats on this date. Please choose another date.",
  "bookingErrors.TOO_MANY_ACTIVE_HOLDS":
    "This phone number already has bookings waiting for confirmation. Confirm them on WhatsApp or contact us.",
  "bookingErrors.JOURNEY_NOT_BOOKABLE":
    "This departure no longer accepts bookings. Please choose another date.",
  "bookingErrors.SEAT_ALREADY_RESERVED": "Those seats were just taken. Please try again.",
  "bookingErrors.TOO_MANY_REQUESTS":
    "Too many attempts. Please try again shortly or message us on WhatsApp.",
  "bookingErrors.NETWORK_ERROR":
    "The booking service can't be reached right now. Please try again shortly.",
  "bookingErrors.generic": "Something went wrong. Please try again or message us on WhatsApp.",
  "staff.login": "Staff login",
  "wizard.passengers.nameHint":
    "Write each passenger's first and last name exactly as printed in their passport.",
  "wizard.passengers.minorNoteTitle": "Travelling with a minor",
  "wizard.passengers.minorNote":
    "A child under 18 must travel with both parents, or carry a Minor Child Travel Authorization (a notarised consent from the parent or parents who are not travelling), together with the child's own valid passport.",
  "wizard.date.monthly": "See monthly dates",
  "wizard.date.none": "—",
  "wizard.date.prevMonth": "Previous month",
  "wizard.date.nextMonth": "Next month",
  "wizard.date.noDeparture": "No departure on this date.",
  "wizard.date.nextAvailable": "Next departure",
};

export const bookingIt: Dict = {
  "book.phone": "Telefono (WhatsApp)",
  "book.phoneHint":
    "Con prefisso internazionale, es. +39 333 123 4567. Confermiamo la prenotazione su WhatsApp.",
  "book.phoneInvalid": "Inserisci il numero con il prefisso internazionale, es. +39 333 123 4567.",
  "book.emailOptional": "Email (facoltativa)",
  "wizard.passengers.name": "Nome e cognome come sul passaporto",
  "wizard.passengers.nameNeedsSurname": "Inserisci nome e cognome.",
  "wizard.trip.departsAt": "Partenza",
  "wizard.trip.arrivesAt": "Arrivo",
  "wizard.trip.perSeat": "a posto",
  "wizard.trip.loading": "Caricamento partenze…",
  "wizard.trip.loadError": "Impossibile caricare le partenze. Riprova o scrivici su WhatsApp.",
  "wizard.review.disclaimer":
    "Dopo la prenotazione i tuoi posti restano bloccati per 2 ore. Conferma su WhatsApp per mantenerli. Si paga a bordo o in agenzia.",
  "wizard.review.submit": "Prenota e blocca i posti",
  "wizard.review.total": "Totale",
  "wizard.review.payOnBoard": "Pagamento a bordo o in agenzia",
  "wizard.confirm.title": "I tuoi posti sono bloccati",
  "wizard.confirm.saveHint":
    "Conserva questo codice: ti serve insieme al numero di telefono per vedere lo stato.",
  "wizard.confirm.holdUntil": "Bloccati fino a",
  "wizard.confirm.seats": "Posto",
  "wizard.confirm.whatsappCta": "Conferma su WhatsApp",
  "wizard.confirm.whatsappHint":
    "Inviaci il messaggio già pronto su WhatsApp. Confermiamo la prenotazione e ti mandiamo il biglietto.",
  "wizard.confirm.next1": "Tocca “Conferma su WhatsApp” e invia il messaggio già pronto.",
  "wizard.confirm.next2":
    "Confermiamo la prenotazione su WhatsApp. Se non viene confermata in tempo, i posti vengono liberati automaticamente.",
  "wizard.confirm.next3":
    "Paga a bordo o in agenzia. Controlla lo stato quando vuoi con il codice e il numero di telefono.",
  "whatsapp.greeting": "Buongiorno Beko Travel, vorrei confermare la prenotazione {ref}.",
  "whatsapp.trip": "Viaggio",
  "whatsapp.date": "Data",
  "whatsapp.passengers": "Passeggeri",
  "whatsapp.name": "Nome",
  "whatsapp.phone": "Telefono",
  "status.sub": "Inserisci il codice di riferimento e il numero di telefono usato per prenotare.",
  "status.notFound":
    "Nessuna prenotazione trovata con questo codice e numero di telefono. Controlla entrambi e riprova.",
  "status.pendingTitle": "In attesa della tua conferma",
  "status.pendingDesc":
    "I tuoi posti sono bloccati. Conferma su WhatsApp prima della scadenza, altrimenti i posti vengono liberati.",
  "status.cancelledDesc": "Questa prenotazione è stata annullata.",
  "status.expiredTitle": "Blocco scaduto",
  "status.expiredDesc":
    "La prenotazione non è stata confermata in tempo e i posti sono stati liberati. Puoi prenotare di nuovo.",
  "status.completedTitle": "Viaggio completato",
  "status.completedDesc": "Grazie per aver viaggiato con Beko Travel.",
  "status.no_showTitle": "Non presentato",
  "status.no_showDesc":
    "Questa prenotazione risulta non presentata. Contattaci se si tratta di un errore.",
  "status.ticket": "Biglietto",
  "status.downloadTicket": "Scarica il biglietto (PDF)",
  "status.ticketAfterPayment":
    "Il biglietto con la fattura fiscale è disponibile dopo il pagamento a bordo o in agenzia.",
  "status.bookAgain": "Prenota di nuovo",
  "bookingErrors.NOT_ENOUGH_SEATS":
    "Non ci sono abbastanza posti liberi in questa data. Scegli un'altra data.",
  "bookingErrors.TOO_MANY_ACTIVE_HOLDS":
    "Questo numero ha già prenotazioni in attesa di conferma. Confermale su WhatsApp o contattaci.",
  "bookingErrors.JOURNEY_NOT_BOOKABLE":
    "Questa partenza non accetta più prenotazioni. Scegli un'altra data.",
  "bookingErrors.SEAT_ALREADY_RESERVED": "Quei posti sono appena stati presi. Riprova.",
  "bookingErrors.TOO_MANY_REQUESTS": "Troppi tentativi. Riprova tra poco o scrivici su WhatsApp.",
  "bookingErrors.NETWORK_ERROR":
    "Il servizio di prenotazione non è raggiungibile ora. Riprova tra poco.",
  "bookingErrors.generic": "Qualcosa è andato storto. Riprova o scrivici su WhatsApp.",
  "staff.login": "Accesso staff",
  "wizard.passengers.nameHint":
    "Scrivi nome e cognome di ogni passeggero esattamente come sono riportati sul passaporto.",
  "wizard.passengers.minorNoteTitle": "Viaggio di un minore",
  "wizard.passengers.minorNote":
    "Un minore di 18 anni deve viaggiare accompagnato da entrambi i genitori, oppure portare con sé l'Autorizzazione al viaggio del minore (consenso notarile del genitore o dei genitori che non viaggiano), insieme al proprio passaporto valido.",
  "wizard.date.monthly": "Vedi le date del mese",
  "wizard.date.none": "—",
  "wizard.date.prevMonth": "Mese precedente",
  "wizard.date.nextMonth": "Mese successivo",
  "wizard.date.noDeparture": "Nessuna partenza in questa data.",
  "wizard.date.nextAvailable": "Prossima partenza",
};

export const bookingDe: Dict = {
  "book.phone": "Telefon (WhatsApp)",
  "book.phoneHint":
    "Mit Ländervorwahl, z. B. +49 151 1234 5678. Wir bestätigen Ihre Buchung per WhatsApp.",
  "book.phoneInvalid": "Bitte die Nummer mit Ländervorwahl eingeben, z. B. +49 151 1234 5678.",
  "book.emailOptional": "E-Mail (optional)",
  "wizard.passengers.name": "Vor- und Nachname wie im Reisepass",
  "wizard.passengers.nameNeedsSurname": "Bitte Vor- und Nachnamen eingeben.",
  "wizard.trip.departsAt": "Abfahrt",
  "wizard.trip.arrivesAt": "Ankunft",
  "wizard.trip.perSeat": "pro Platz",
  "wizard.trip.loading": "Abfahrten werden geladen…",
  "wizard.trip.loadError":
    "Die Abfahrten konnten nicht geladen werden. Bitte erneut versuchen oder uns per WhatsApp schreiben.",
  "wizard.review.disclaimer":
    "Nach der Buchung sind Ihre Plätze 2 Stunden reserviert. Bestätigen Sie per WhatsApp, um sie zu behalten. Bezahlt wird im Bus oder in unserem Büro.",
  "wizard.review.submit": "Buchen und Plätze reservieren",
  "wizard.review.total": "Gesamt",
  "wizard.review.payOnBoard": "Zahlung im Bus oder im Büro",
  "wizard.confirm.title": "Ihre Plätze sind reserviert",
  "wizard.confirm.saveHint":
    "Bewahren Sie diesen Code auf: Sie brauchen ihn mit Ihrer Telefonnummer, um den Status zu prüfen.",
  "wizard.confirm.holdUntil": "Reserviert bis",
  "wizard.confirm.seats": "Platz",
  "wizard.confirm.whatsappCta": "Per WhatsApp bestätigen",
  "wizard.confirm.whatsappHint":
    "Senden Sie uns die vorbereitete Nachricht per WhatsApp. Wir bestätigen die Buchung und schicken Ihnen das Ticket.",
  "wizard.confirm.next1":
    "Tippen Sie auf „Per WhatsApp bestätigen“ und senden Sie die vorbereitete Nachricht.",
  "wizard.confirm.next2":
    "Wir bestätigen Ihre Buchung per WhatsApp. Ohne rechtzeitige Bestätigung werden die Plätze automatisch freigegeben.",
  "wizard.confirm.next3":
    "Bezahlen Sie im Bus oder in unserem Büro. Den Status prüfen Sie jederzeit mit Buchungscode und Telefonnummer.",
  "whatsapp.greeting": "Hallo Beko Travel, ich möchte meine Buchung {ref} bestätigen.",
  "whatsapp.trip": "Fahrt",
  "whatsapp.date": "Datum",
  "whatsapp.passengers": "Fahrgäste",
  "whatsapp.name": "Name",
  "whatsapp.phone": "Telefon",
  "status.sub": "Geben Sie Ihren Buchungscode und die Telefonnummer der Buchung ein.",
  "status.notFound":
    "Wir haben keine Buchung mit diesem Code und dieser Telefonnummer gefunden. Bitte beides prüfen und erneut versuchen.",
  "status.pendingTitle": "Wartet auf Ihre Bestätigung",
  "status.pendingDesc":
    "Ihre Plätze sind reserviert. Bestätigen Sie per WhatsApp vor Ablauf der Reservierung, sonst werden die Plätze freigegeben.",
  "status.cancelledDesc": "Diese Buchung wurde storniert.",
  "status.expiredTitle": "Reservierung abgelaufen",
  "status.expiredDesc":
    "Die Buchung wurde nicht rechtzeitig bestätigt und die Plätze wurden freigegeben. Sie können erneut buchen.",
  "status.completedTitle": "Fahrt abgeschlossen",
  "status.completedDesc": "Danke, dass Sie mit Beko Travel gereist sind.",
  "status.no_showTitle": "Nicht erschienen",
  "status.no_showDesc":
    "Diese Buchung wurde als nicht erschienen markiert. Kontaktieren Sie uns bei einem Fehler.",
  "status.ticket": "Ticket",
  "status.downloadTicket": "Ticket herunterladen (PDF)",
  "status.ticketAfterPayment":
    "Das Ticket mit der Steuerrechnung erhalten Sie nach der Zahlung im Bus oder im Büro.",
  "status.bookAgain": "Erneut buchen",
  "bookingErrors.NOT_ENOUGH_SEATS":
    "An diesem Datum sind nicht genug Plätze frei. Bitte ein anderes Datum wählen.",
  "bookingErrors.TOO_MANY_ACTIVE_HOLDS":
    "Für diese Nummer gibt es bereits unbestätigte Buchungen. Bitte per WhatsApp bestätigen oder uns kontaktieren.",
  "bookingErrors.JOURNEY_NOT_BOOKABLE":
    "Diese Abfahrt nimmt keine Buchungen mehr an. Bitte ein anderes Datum wählen.",
  "bookingErrors.SEAT_ALREADY_RESERVED":
    "Diese Plätze wurden gerade vergeben. Bitte erneut versuchen.",
  "bookingErrors.TOO_MANY_REQUESTS":
    "Zu viele Versuche. Bitte gleich erneut versuchen oder per WhatsApp schreiben.",
  "bookingErrors.NETWORK_ERROR":
    "Der Buchungsdienst ist gerade nicht erreichbar. Bitte gleich erneut versuchen.",
  "bookingErrors.generic":
    "Etwas ist schiefgelaufen. Bitte erneut versuchen oder per WhatsApp schreiben.",
  "staff.login": "Mitarbeiter-Login",
  "wizard.passengers.nameHint":
    "Schreibe Vor- und Nachnamen jedes Fahrgasts genau so, wie sie im Reisepass stehen.",
  "wizard.passengers.minorNoteTitle": "Reise mit Minderjährigen",
  "wizard.passengers.minorNote":
    "Ein Kind unter 18 Jahren muss von beiden Eltern begleitet werden oder eine Reisevollmacht für Minderjährige (notariell beglaubigte Zustimmung des nicht mitreisenden Elternteils bzw. der Eltern) sowie einen eigenen gültigen Reisepass mitführen.",
  "wizard.date.monthly": "Monatsübersicht anzeigen",
  "wizard.date.none": "—",
  "wizard.date.prevMonth": "Vorheriger Monat",
  "wizard.date.nextMonth": "Nächster Monat",
  "wizard.date.noDeparture": "An diesem Tag keine Abfahrt.",
  "wizard.date.nextAvailable": "Nächste Abfahrt",
};
