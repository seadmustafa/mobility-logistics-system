import { DESTINATION_POSTCARDS, type DestinationPostcard } from "@/lib/destinations";
import { FRANCE } from "./france";
import { ITALY_NORTH_EAST } from "./italy-north-east";
import { ITALY_NORTH_WEST } from "./italy-north-west";
import { LIGURIA } from "./liguria";
import type { CityGuide } from "./types";

export type { CityGuide } from "./types";

const BY_CODE = new Map(
  [...ITALY_NORTH_EAST, ...ITALY_NORTH_WEST, ...LIGURIA, ...FRANCE].map((g) => [g.code, g]),
);

/** A city guide with its postcard (name, photo, tagline, fare). */
export type GuidePage = CityGuide & { city: DestinationPostcard };

/**
 * "A day in …": one guide for every stop abroad, in route order, so the blog covers exactly the cities on
 * the postcards. A stop without a guide is a build error, not a missing page.
 */
export const CITY_GUIDES: GuidePage[] = DESTINATION_POSTCARDS.map((city) => {
  const guide = BY_CODE.get(city.code);
  if (!guide) throw new Error(`No city guide for destination ${city.code}`);
  return { ...guide, city };
});

export function guideBySlug(slug: string): GuidePage | undefined {
  return CITY_GUIDES.find((g) => g.slug === slug);
}

export function guideByCode(code: string): GuidePage | undefined {
  return CITY_GUIDES.find((g) => g.code === code);
}
