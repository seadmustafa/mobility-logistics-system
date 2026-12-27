package com.bekotravel.busreservation.common.pdf;

import com.bekotravel.busreservation.common.pdf.qr.QrCode;

import java.io.ByteArrayOutputStream;
import java.nio.charset.Charset;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * A small PDF 1.4 writer for documents made of text, lines, boxes, JPEG pictures and QR codes, with the built-in Helvetica
 * fonts (WinAnsiEncoding: covers Albanian, Italian, French and German letters and the euro sign). No external
 * library; coordinates are in points from the top-left corner of an A4 page (595 × 842).
 */
public final class PdfDocument {

    public static final float WIDTH = 595.28f;
    public static final float HEIGHT = 841.89f;
    private static final Charset WIN_ANSI = Charset.forName("windows-1252");

    private final List<StringBuilder> pages = new ArrayList<>();
    private final List<Jpeg> images = new ArrayList<>();
    private final String title;
    private StringBuilder page;

    public PdfDocument(String title) {
        this.title = title;
    }

    public PdfDocument newPage() {
        page = new StringBuilder();
        pages.add(page);
        return this;
    }

    // ------------------------------------------------------------------ drawing

    /** Text with its baseline at (x, y). */
    public PdfDocument text(float x, float y, String text, float size, boolean bold, Color color) {
        page.append("BT ").append(color.fill()).append(bold ? " /F2 " : " /F1 ").append(n(size)).append(" Tf ")
                .append(n(x)).append(' ').append(n(HEIGHT - y)).append(" Td ").append(literal(text))
                .append(" Tj ET\n");
        return this;
    }

    public PdfDocument textRight(float right, float y, String text, float size, boolean bold, Color color) {
        return text(right - width(text, size, bold), y, text, size, bold, color);
    }

    /**
     * Wraps text into lines no wider than {@code maxWidth}. @return the y of the next line after the block
     */
    public float paragraph(float x, float y, float maxWidth, String text, float size, boolean bold, Color color,
                           float leading) {
        for (String line : wrap(text, size, bold, maxWidth)) {
            text(x, y, line, size, bold, color);
            y += leading;
        }
        return y;
    }

    public PdfDocument line(float x1, float y1, float x2, float y2, float width, Color color) {
        page.append(color.stroke()).append(' ').append(n(width)).append(" w ").append(n(x1)).append(' ')
                .append(n(HEIGHT - y1)).append(" m ").append(n(x2)).append(' ').append(n(HEIGHT - y2))
                .append(" l S\n");
        return this;
    }

    public PdfDocument dashedLine(float x1, float y1, float x2, float y2, Color color) {
        page.append("[3 3] 0 d ");
        line(x1, y1, x2, y2, 0.8f, color);
        page.append("[] 0 d\n");
        return this;
    }

    public PdfDocument fillRect(float x, float y, float w, float h, Color color) {
        page.append(color.fill()).append(' ').append(n(x)).append(' ').append(n(HEIGHT - y - h)).append(' ')
                .append(n(w)).append(' ').append(n(h)).append(" re f\n");
        return this;
    }

    public PdfDocument strokeRect(float x, float y, float w, float h, float width, Color color) {
        page.append(color.stroke()).append(' ').append(n(width)).append(" w ").append(n(x)).append(' ')
                .append(n(HEIGHT - y - h)).append(' ').append(n(w)).append(' ').append(n(h)).append(" re S\n");
        return this;
    }

    /**
     * A JPEG picture (e.g. the logo) scaled into the box at (x, y), top-left, of size w × h. The same {@link Jpeg}
     * drawn several times is stored once.
     */
    public PdfDocument image(float x, float y, float w, float h, Jpeg jpeg) {
        int index = images.indexOf(jpeg);
        if (index < 0) {
            images.add(jpeg);
            index = images.size() - 1;
        }
        page.append("q ").append(n(w)).append(" 0 0 ").append(n(h)).append(' ').append(n(x)).append(' ')
                .append(n(HEIGHT - y - h)).append(" cm /Im").append(index).append(" Do Q\n");
        return this;
    }

    /** A QR code (error correction M, 4-module quiet zone) as a square of side {@code size} at (x, y). */
    public PdfDocument qr(float x, float y, float size, String content) {
        QrCode qr = QrCode.encodeText(content, QrCode.Ecc.MEDIUM);
        int quiet = 4;
        float module = size / (qr.size + 2 * quiet);
        fillRect(x, y, size, size, Color.WHITE);
        page.append(Color.BLACK.fill()).append('\n');
        for (int row = 0; row < qr.size; row++) {
            for (int col = 0; col < qr.size; col++) {
                if (qr.getModule(col, row)) {
                    float mx = x + (col + quiet) * module;
                    float my = y + (row + quiet) * module;
                    // slightly oversized modules avoid hairline gaps in some viewers
                    page.append(n(mx)).append(' ').append(n(HEIGHT - my - module)).append(' ')
                            .append(n(module + 0.05f)).append(' ').append(n(module + 0.05f)).append(" re\n");
                }
            }
        }
        page.append("f\n");
        return this;
    }

    // ------------------------------------------------------------------ measuring

    public static float width(String text, float size, boolean bold) {
        float units = 0;
        for (byte b : encode(text)) {
            units += FontMetrics.width(bold, b & 0xff);
        }
        return units * size / 1000f;
    }

    public static List<String> wrap(String text, float size, boolean bold, float maxWidth) {
        List<String> lines = new ArrayList<>();
        for (String paragraph : text.split("\n", -1)) {
            StringBuilder current = new StringBuilder();
            for (String word : paragraph.split(" ")) {
                String candidate = current.isEmpty() ? word : current + " " + word;
                if (width(candidate, size, bold) <= maxWidth || current.isEmpty()) {
                    current = new StringBuilder(candidate);
                } else {
                    lines.add(current.toString());
                    current = new StringBuilder(word);
                }
            }
            lines.add(current.toString());
        }
        return lines;
    }

    // ------------------------------------------------------------------ output

    public byte[] toBytes() {
        if (pages.isEmpty()) {
            newPage();
        }
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        List<Integer> offsets = new ArrayList<>();
        write(out, "%PDF-1.4\n%âãÏÓ\n");
        int pageCount = pages.size();
        // 1 catalog, 2 pages, 3 info, 4 font regular, 5 font bold, then per page: page object + content stream
        int firstPage = 6;
        int firstImage = firstPage + 2 * pageCount;
        StringBuilder xObjects = new StringBuilder();
        for (int i = 0; i < images.size(); i++) {
            xObjects.append("/Im").append(i).append(' ').append(firstImage + i).append(" 0 R ");
        }
        String resources = "<< /Font << /F1 4 0 R /F2 5 0 R >>"
                + (images.isEmpty() ? "" : " /XObject << " + xObjects.toString().trim() + " >>") + " >>";
        StringBuilder kids = new StringBuilder();
        for (int i = 0; i < pageCount; i++) {
            kids.append(firstPage + 2 * i).append(" 0 R ");
        }
        object(out, offsets, 1, "<< /Type /Catalog /Pages 2 0 R >>");
        object(out, offsets, 2, "<< /Type /Pages /Kids [" + kids.toString().trim() + "] /Count " + pageCount + " >>");
        String created = DateTimeFormatter.ofPattern("yyyyMMddHHmmss").withZone(ZoneOffset.UTC).format(Instant.now());
        object(out, offsets, 3, "<< /Title " + literal(title) + " /Producer (Beko Travel) /CreationDate (D:"
                + created + "Z) >>");
        object(out, offsets, 4, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
        object(out, offsets, 5,
                "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
        for (int i = 0; i < pageCount; i++) {
            int pageObj = firstPage + 2 * i;
            object(out, offsets, pageObj, "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + n(WIDTH) + " " + n(HEIGHT)
                    + "] /Resources " + resources + " /Contents " + (pageObj + 1) + " 0 R >>");
            byte[] content = pages.get(i).toString().getBytes(StandardCharsets.ISO_8859_1);
            offsets.add(out.size());
            write(out, (pageObj + 1) + " 0 obj\n<< /Length " + content.length + " >>\nstream\n");
            out.writeBytes(content);
            write(out, "\nendstream\nendobj\n");
        }
        for (int i = 0; i < images.size(); i++) {
            Jpeg jpeg = images.get(i);
            offsets.add(out.size());
            write(out, (firstImage + i) + " 0 obj\n<< /Type /XObject /Subtype /Image /Width " + jpeg.width()
                    + " /Height " + jpeg.height() + " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode"
                    + " /Length " + jpeg.data().length + " >>\nstream\n");
            out.writeBytes(jpeg.data());
            write(out, "\nendstream\nendobj\n");
        }
        int xref = out.size();
        int count = offsets.size() + 1;
        StringBuilder table = new StringBuilder("xref\n0 " + count + "\n0000000000 65535 f \n");
        for (int offset : offsets) {
            table.append(String.format(Locale.ROOT, "%010d 00000 n \n", offset));
        }
        table.append("trailer\n<< /Size ").append(count).append(" /Root 1 0 R /Info 3 0 R >>\nstartxref\n")
                .append(xref).append("\n%%EOF\n");
        write(out, table.toString());
        return out.toByteArray();
    }

    private static void object(ByteArrayOutputStream out, List<Integer> offsets, int number, String body) {
        offsets.add(out.size());
        write(out, number + " 0 obj\n" + body + "\nendobj\n");
    }

    private static void write(ByteArrayOutputStream out, String text) {
        out.writeBytes(text.getBytes(StandardCharsets.ISO_8859_1));
    }

    /** A PDF string literal; text is encoded as Windows-1252 (unknown characters become '?'). */
    private static String literal(String text) {
        StringBuilder sb = new StringBuilder("(");
        for (byte b : encode(text)) {
            int c = b & 0xff;
            if (c == '(' || c == ')' || c == '\\') {
                sb.append('\\').append((char) c);
            } else if (c < 32 || c > 126) {
                sb.append('\\').append(String.format(Locale.ROOT, "%03o", c));
            } else {
                sb.append((char) c);
            }
        }
        return sb.append(')').toString();
    }

    private static byte[] encode(String text) {
        String normalized = text == null ? "" : text.replace('→', '>').replace(' ', ' ');
        return normalized.getBytes(WIN_ANSI);
    }

    private static String n(float value) {
        String s = String.format(Locale.ROOT, "%.2f", value);
        return s.endsWith(".00") ? s.substring(0, s.length() - 3) : s;
    }

    /**
     * A baseline RGB JPEG embedded as is (DCTDecode): {@code width} and {@code height} in pixels must match the
     * file. Equal by identity, so keep one instance per picture.
     */
    public static final class Jpeg {
        private final byte[] data;
        private final int width;
        private final int height;

        public Jpeg(byte[] data, int width, int height) {
            this.data = data.clone();
            this.width = width;
            this.height = height;
        }

        /** Reads the size from the file (ImageIO); the picture must be an RGB JPEG. */
        public static Jpeg read(byte[] data) {
            try {
                java.awt.image.BufferedImage image = javax.imageio.ImageIO.read(new java.io.ByteArrayInputStream(data));
                if (image == null) {
                    throw new IllegalArgumentException("not a JPEG picture");
                }
                return new Jpeg(data, image.getWidth(), image.getHeight());
            } catch (java.io.IOException e) {
                throw new IllegalArgumentException("unreadable JPEG picture", e);
            }
        }

        byte[] data() {
            return data;
        }

        public int width() {
            return width;
        }

        public int height() {
            return height;
        }
    }

    /** RGB color, components 0..1. */
    public record Color(float r, float g, float b) {
        public static final Color BLACK = new Color(0, 0, 0);
        public static final Color WHITE = new Color(1, 1, 1);

        public static Color hex(String hex) {
            int v = Integer.parseInt(hex.replace("#", ""), 16);
            return new Color(((v >> 16) & 0xff) / 255f, ((v >> 8) & 0xff) / 255f, (v & 0xff) / 255f);
        }

        String fill() {
            return n(r) + " " + n(g) + " " + n(b) + " rg";
        }

        String stroke() {
            return n(r) + " " + n(g) + " " + n(b) + " RG";
        }
    }
}
