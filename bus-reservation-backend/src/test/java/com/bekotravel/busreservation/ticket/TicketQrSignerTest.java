package com.bekotravel.busreservation.ticket;

import com.bekotravel.busreservation.support.TestProperties;
import com.bekotravel.busreservation.ticket.service.TicketQrSigner;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class TicketQrSignerTest {

    private final TicketQrSigner signer = new TicketQrSigner(TestProperties.defaults());

    @Test
    void signedPayloadRoundTrips() {
        String payload = signer.sign("TKT-20261001-000001");
        assertThat(payload).startsWith("TKT-20261001-000001.");
        assertThat(signer.verify(payload)).contains("TKT-20261001-000001");
    }

    @Test
    void tamperedPayloadsAreRejected() {
        String payload = signer.sign("TKT-20261001-000001");
        String otherTicket = payload.replace("000001", "000002");
        assertThat(signer.verify(otherTicket)).isEmpty();
        assertThat(signer.verify("TKT-20261001-000001")).isEmpty();
        assertThat(signer.verify("TKT-20261001-000001.!!!")).isEmpty();
        assertThat(signer.verify(".abc")).isEmpty();
    }

    @Test
    void theBoardingCodeIsALinkToTheCheckInPageThatStillVerifies() {
        String url = signer.checkInUrl("TKT-20261001-000001");
        assertThat(url).startsWith("http://localhost:3000/admin/check-in?qr=TKT-20261001-000001.");
        assertThat(signer.verify(url)).contains("TKT-20261001-000001");
        assertThat(signer.verify(url + "&utm=x#top")).contains("TKT-20261001-000001");
        assertThat(signer.verify(url.replace("000001.", "000002."))).isEmpty();
    }

    @Test
    void theConfiguredWebsiteWinsOverTheCorsOrigin() {
        TicketQrSigner production = new TicketQrSigner(TestProperties.defaults(), "https://bekotravel.al/");
        assertThat(production.checkInUrl("TKT-1")).startsWith("https://bekotravel.al/admin/check-in?qr=TKT-1.");
    }
}
