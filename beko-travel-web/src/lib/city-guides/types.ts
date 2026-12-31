import type { Lang } from "@/lib/i18n";

/** One day in a city, as a local guide would plan it. */
export interface GuideDay {
  intro: string;
  morning: string;
  noon: string;
  afternoon: string;
  evening: string;
  /** What to eat and drink there. */
  taste: string;
  /** A practical tip from the guide. */
  tip: string;
}

export interface CityGuide {
  /** The destination code (booking-data), e.g. "TRS". */
  code: string;
  /** URL of the guide: /blog/<slug>. */
  slug: string;
  text: Record<Lang, GuideDay>;
}
