package com.bekotravel.busreservation.analytics.service;

import com.bekotravel.busreservation.analytics.config.AnalyticsProperties;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.DigestInputStream;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Clock;
import java.sql.Timestamp;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.List;
import java.util.zip.GZIPInputStream;

/**
 * Loads the DB-IP "IP to Country Lite" CSV ({@code start,end,country} per line, monthly from
 * https://db-ip.com/db/download/ip-to-country-lite, CC BY 4.0) into {@code ip_country_ranges} when
 * {@code app.analytics.geoip-csv} is set. A file is imported once (by SHA-256); a new monthly file replaces
 * the table. Runs in the background so start-up is not delayed.
 */
@Slf4j
@Component
public class GeoIpImporter implements ApplicationRunner {

    private static final int BATCH = 5_000;

    private final AnalyticsProperties properties;
    private final JdbcTemplate jdbc;
    private final TransactionTemplate tx;
    private final GeoIpService geoIpService;
    private final Clock clock;

    public GeoIpImporter(AnalyticsProperties properties, JdbcTemplate jdbc, TransactionTemplate tx,
                         GeoIpService geoIpService, Clock clock) {
        this.properties = properties;
        this.jdbc = jdbc;
        this.tx = tx;
        this.geoIpService = geoIpService;
        this.clock = clock;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (properties.geoipCsv().isEmpty()) {
            return;
        }
        Path file = Path.of(properties.geoipCsv());
        if (!Files.isReadable(file)) {
            log.warn("GeoIP: {} is not readable; countries will come only from the proxy header", file);
            return;
        }
        Thread worker = new Thread(() -> importIfNew(file), "geoip-import");
        worker.setDaemon(true);
        worker.start();
    }

    /** Imports the file unless this exact file was imported before. @return rows imported, or -1 if skipped */
    public int importIfNew(Path file) {
        try {
            String sha = sha256(file);
            Integer seen = jdbc.queryForObject("SELECT COUNT(*) FROM geoip_imports WHERE file_sha256 = ?",
                    Integer.class, sha);
            if (seen != null && seen > 0) {
                log.info("GeoIP: {} already imported", file.getFileName());
                return -1;
            }
            int rows = tx.execute(status -> load(file, sha));
            geoIpService.clearCache();
            log.info("GeoIP: imported {} IP ranges from {}", rows, file.getFileName());
            return rows;
        } catch (RuntimeException | IOException e) {
            log.error("GeoIP: import of {} failed: {}", file, e.getMessage());
            return 0;
        }
    }

    private int load(Path file, String sha) {
        jdbc.update("TRUNCATE ip_country_ranges");
        int total = 0;
        List<Object[]> batch = new ArrayList<>(BATCH);
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(open(file), StandardCharsets.UTF_8))) {
            String line;
            while ((line = reader.readLine()) != null) {
                String[] parts = line.replace("\"", "").split(",");
                if (parts.length < 3 || !parts[2].trim().matches("[A-Za-z]{2}")
                        || ClientInfo.parse(parts[0].trim()) == null || ClientInfo.parse(parts[1].trim()) == null) {
                    continue; // header or malformed line
                }
                batch.add(new Object[]{parts[0].trim(), parts[1].trim(), parts[2].trim().toUpperCase()});
                if (batch.size() == BATCH) {
                    total += flush(batch);
                }
            }
            total += flush(batch);
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
        jdbc.update("INSERT INTO geoip_imports (file_sha256, file_name, row_count, imported_at) VALUES (?, ?, ?, ?)",
                sha, file.getFileName().toString(), total, Timestamp.from(clock.instant()));
        return total;
    }

    private int flush(List<Object[]> batch) {
        if (batch.isEmpty()) {
            return 0;
        }
        jdbc.batchUpdate("""
                INSERT INTO ip_country_ranges (ip_from, ip_to, country)
                VALUES (CAST(? AS inet), CAST(? AS inet), ?) ON CONFLICT (ip_from) DO NOTHING
                """, batch);
        int n = batch.size();
        batch.clear();
        return n;
    }

    private static InputStream open(Path file) throws IOException {
        InputStream in = Files.newInputStream(file);
        return file.getFileName().toString().endsWith(".gz") ? new GZIPInputStream(in) : in;
    }

    private static String sha256(Path file) throws IOException {
        try (DigestInputStream in = new DigestInputStream(Files.newInputStream(file),
                MessageDigest.getInstance("SHA-256"))) {
            in.transferTo(java.io.OutputStream.nullOutputStream());
            return HexFormat.of().formatHex(in.getMessageDigest().digest());
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
