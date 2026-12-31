import { describe, expect, it } from "vitest";
import { BOOKABLE_DESTINATIONS } from "@/lib/booking-data";
import { CITY_GUIDES, guideBySlug } from "@/lib/city-guides";
import { LANGS } from "@/lib/i18n";

describe("city guides", () => {
  it("cover every stop abroad, in route order, with unique URL slugs", () => {
    expect(CITY_GUIDES.map((g) => g.code)).toEqual(BOOKABLE_DESTINATIONS.map((d) => d.code));
    const slugs = CITY_GUIDES.map((g) => g.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z-]+$/);
    expect(guideBySlug("venezia")?.city.title.en).toBe("Venice");
  });

  it("are written in every language, with every part of the day", () => {
    for (const g of CITY_GUIDES) {
      for (const { code } of LANGS) {
        const day = g.text[code];
        for (const part of [
          "intro",
          "morning",
          "noon",
          "afternoon",
          "evening",
          "taste",
          "tip",
        ] as const) {
          expect(day[part].trim().length, `${g.code}.${code}.${part}`).toBeGreaterThan(30);
        }
      }
    }
  });
});
