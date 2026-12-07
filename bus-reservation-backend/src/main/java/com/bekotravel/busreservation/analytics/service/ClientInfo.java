package com.bekotravel.busreservation.analytics.service;

import java.net.InetAddress;
import java.net.UnknownHostException;
import java.util.Locale;
import java.util.regex.Pattern;

/** Helpers to classify a website request without keeping personal data. */
public final class ClientInfo {

    private static final Pattern BOT = Pattern.compile(
            "bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|facebookexternalhit|whatsapp|"
                    + "telegram|curl|wget|python|java/|okhttp|httpclient|monitor|uptime", Pattern.CASE_INSENSITIVE);

    private ClientInfo() {
    }

    /** Crawlers, link previews and scripts are not visitors. A missing user agent is treated as a bot. */
    public static boolean isBot(String userAgent) {
        return userAgent == null || userAgent.isBlank() || BOT.matcher(userAgent).find();
    }

    public static String device(String userAgent) {
        String ua = userAgent == null ? "" : userAgent.toLowerCase(Locale.ROOT);
        if (ua.contains("ipad") || ua.contains("tablet") || (ua.contains("android") && !ua.contains("mobile"))) {
            return "TABLET";
        }
        return ua.contains("mobi") || ua.contains("iphone") ? "MOBILE" : "DESKTOP";
    }

    /** Parses a literal IP address (never does a DNS lookup); null if it is not one. */
    public static InetAddress parse(String ip) {
        if (ip == null || ip.isBlank() || !ip.matches("[0-9a-fA-F:.%]+")) {
            return null;
        }
        try {
            return InetAddress.getByName(ip.contains("%") ? ip.substring(0, ip.indexOf('%')) : ip);
        } catch (UnknownHostException e) {
            return null;
        }
    }

    /** IPv4: last octet zeroed (a.b.c.0). IPv6: only the first 48 bits kept. */
    public static String anonymize(InetAddress address) {
        if (address == null) {
            return null;
        }
        byte[] b = address.getAddress();
        int keep = b.length == 4 ? 3 : 6;
        for (int i = keep; i < b.length; i++) {
            b[i] = 0;
        }
        try {
            String text = InetAddress.getByAddress(b).getHostAddress();
            return b.length == 4 ? text : compressIpv6(text);
        } catch (UnknownHostException e) {
            return null;
        }
    }

    /** Private, loopback and link-local addresses have no country. */
    public static boolean isPublic(InetAddress address) {
        return address != null && !address.isLoopbackAddress() && !address.isSiteLocalAddress()
                && !address.isLinkLocalAddress() && !address.isAnyLocalAddress()
                && !(address.getAddress().length == 16 && (address.getAddress()[0] & 0xfe) == 0xfc);
    }

    /** "2a02:1234:5678:0:0:0:0:0" → "2a02:1234:5678::". */
    private static String compressIpv6(String text) {
        return text.replaceFirst("(^|:)(0(:|$)){2,}", "::").replace(":::", "::");
    }
}
