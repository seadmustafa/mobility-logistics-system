import type { Lang } from "@/lib/i18n";
import { BOOKABLE_DESTINATIONS, type BookableDestination } from "@/lib/booking-data";

// Postcards of the "Choose your destination" carousel: one per stop abroad, in route order, so the
// carousel only ever shows places the coaches really serve. Fares come from booking-data (same as the
// backend's route_stops.fare). Photos: Wikimedia Commons (credited on the card, linked to the file page,
// where author and licence are listed) and Unsplash.

type Localized = Record<Lang, string>;

export interface DestinationPostcard extends BookableDestination {
  /** ISO code of the flag on the card (Genève is on the France line but in Switzerland). */
  flag: "it" | "fr" | "ch";
  title: Localized;
  tagline: Localized;
  imageUrl: string;
  /** Where the photo comes from: shown on the card, links to the author and licence. */
  credit: { label: string; href: string };
  /** Hue of the atmospheric glow behind the carousel when this card is active. */
  glow: string;
}

const same = (name: string): Localized => ({ sq: name, en: name, it: name, de: name });

function commons(file: string): Pick<DestinationPostcard, "imageUrl" | "credit"> {
  const name = encodeURIComponent(file.replace(/ /g, "_"));
  return {
    imageUrl: `https://commons.wikimedia.org/wiki/Special:FilePath/${name}?width=640`,
    credit: {
      label: "Wikimedia Commons",
      href: `https://commons.wikimedia.org/wiki/File:${name}`,
    },
  };
}

function unsplash(id: string): Pick<DestinationPostcard, "imageUrl" | "credit"> {
  return {
    imageUrl: `https://images.unsplash.com/${id}?w=600&h=800&fit=crop&q=80`,
    credit: { label: "Unsplash", href: "https://unsplash.com" },
  };
}

type Copy = Omit<DestinationPostcard, keyof BookableDestination>;

const COPY: Record<string, Copy> = {
  TRS: {
    flag: "it",
    title: same("Trieste"),
    tagline: {
      sq: "Porta e Adriatikut",
      en: "Gateway to the Adriatic",
      it: "La porta dell'Adriatico",
      de: "Tor zur Adria",
    },
    ...commons("Trieste - Piazza Unità d'Italia al tramonto.JPG"),
    glow: "18,82,165",
  },
  UDI: {
    flag: "it",
    title: same("Udine"),
    tagline: {
      sq: "Zemra e Friulit",
      en: "The heart of Friuli",
      it: "Il cuore del Friuli",
      de: "Das Herz Friauls",
    },
    ...commons("Piazza Liberta Udine.jpg"),
    glow: "162,92,16",
  },
  POR: {
    flag: "it",
    title: same("Pordenone"),
    tagline: {
      sq: "Qyteti i arkadave të pikturuara",
      en: "City of painted arcades",
      it: "La città dei portici dipinti",
      de: "Stadt der bemalten Arkaden",
    },
    ...commons("Pordenone-Corso Vittorio Emanuele.jpg"),
    glow: "186,46,36",
  },
  PTG: {
    flag: "it",
    title: same("Portogruaro"),
    tagline: {
      sq: "Mullinjtë mbi lumin Lemene",
      en: "Mills on the river Lemene",
      it: "I mulini sul Lemene",
      de: "Mühlen am Lemene",
    },
    ...commons("Portogruaro, campanile.JPG"),
    glow: "16,105,68",
  },
  TRV: {
    flag: "it",
    title: same("Treviso"),
    tagline: {
      sq: "Qyteti i ujërave",
      en: "City of waters",
      it: "La città d'acque",
      de: "Stadt der Wasser",
    },
    ...commons("Il canale dei Buranelli.jpg"),
    glow: "6,78,136",
  },
  VEN: {
    flag: "it",
    title: { sq: "Venecia", en: "Venice", it: "Venezia", de: "Venedig" },
    tagline: {
      sq: "Qyteti i kanaleve",
      en: "City of canals",
      it: "La città dei canali",
      de: "Stadt der Kanäle",
    },
    ...unsplash("photo-1523906834658-6e24ef2386f9"),
    glow: "18,82,165",
  },
  PAD: {
    flag: "it",
    title: { sq: "Padova", en: "Padua", it: "Padova", de: "Padua" },
    tagline: {
      sq: "Qyteti i Shën Antonit",
      en: "City of Saint Anthony",
      it: "La città del Santo",
      de: "Stadt des heiligen Antonius",
    },
    ...commons("Prato della Valle in Padua.JPG"),
    glow: "16,105,68",
  },
  VIC: {
    flag: "it",
    title: { sq: "Vicenza", en: "Vicenza", it: "Vicenza", de: "Vicenza" },
    tagline: {
      sq: "Qyteti i Palladios",
      en: "Palladio's city",
      it: "La città del Palladio",
      de: "Die Stadt Palladios",
    },
    ...commons("Basilica Palladiana (Vicenza) - facade on Piazza dei signori.jpg"),
    glow: "162,92,16",
  },
  VRN: {
    flag: "it",
    title: same("Verona"),
    tagline: {
      sq: "Qyteti i Romeos dhe Zhulietës",
      en: "City of Romeo and Juliet",
      it: "La città di Romeo e Giulietta",
      de: "Stadt von Romeo und Julia",
    },
    ...commons("Italy - Verona - Arena.jpg"),
    glow: "186,46,36",
  },
  BRE: {
    flag: "it",
    title: same("Brescia"),
    tagline: {
      sq: "Luanesha e Italisë",
      en: "The Lioness of Italy",
      it: "La Leonessa d'Italia",
      de: "Die Löwin Italiens",
    },
    ...commons("Palazzo della Loggia e piazza Brescia.jpg"),
    glow: "62,28,112",
  },
  DAL: {
    flag: "it",
    title: same("Dalmine"),
    tagline: {
      sq: "Porta e Bergamos",
      en: "Gateway to Bergamo",
      it: "Alle porte di Bergamo",
      de: "Vor den Toren Bergamos",
    },
    ...commons("Piazza caduti 6 luglio 1944.jpg"),
    glow: "50,50,115",
  },
  BER: {
    flag: "it",
    title: same("Bergamo"),
    tagline: {
      sq: "Qyteti i Sipërm mbi kodër",
      en: "The Upper Town on the hill",
      it: "La Città Alta sul colle",
      de: "Die Oberstadt auf dem Hügel",
    },
    ...commons("Bergamo, città alta.jpg"),
    glow: "162,90,6",
  },
  MIL: {
    flag: "it",
    title: { sq: "Milano", en: "Milan", it: "Milano", de: "Mailand" },
    tagline: {
      sq: "Qyteti i modës dhe dizajnit",
      en: "City of fashion and design",
      it: "La città della moda e del design",
      de: "Stadt der Mode und des Designs",
    },
    ...unsplash("photo-1513581166391-887a96ddeafd"),
    glow: "50,50,115",
  },
  VAR: {
    flag: "it",
    title: same("Varese"),
    tagline: {
      sq: "Qyteti-kopsht i liqeneve",
      en: "Garden city of the lakes",
      it: "La città giardino dei laghi",
      de: "Gartenstadt der Seen",
    },
    ...commons("Sacro Monte di Varese - Chapel I - front.jpg"),
    glow: "16,105,68",
  },
  ALE: {
    flag: "it",
    title: same("Alessandria"),
    tagline: {
      sq: "Mes Piemontit dhe Ligurisë",
      en: "Between Piedmont and Liguria",
      it: "Tra Piemonte e Liguria",
      de: "Zwischen Piemont und Ligurien",
    },
    ...commons("Piazza della Libertà (Alessandria).jpg"),
    glow: "62,28,112",
  },
  AST: {
    flag: "it",
    title: same("Asti"),
    tagline: {
      sq: "Toka e verërave",
      en: "Land of fine wines",
      it: "Terra di grandi vini",
      de: "Land der edlen Weine",
    },
    ...commons("Asti Piazza di San Secondo 1.jpg"),
    glow: "128,20,52",
  },
  TRN: {
    flag: "it",
    title: { sq: "Torino", en: "Turin", it: "Torino", de: "Turin" },
    tagline: {
      sq: "Kryeqyteti mbretëror i Italisë",
      en: "Italy's royal capital",
      it: "La capitale sabauda",
      de: "Italiens königliche Hauptstadt",
    },
    ...unsplash("photo-1573843981267-be1999ff37cd"),
    glow: "62,28,112",
  },
  GEN: {
    flag: "it",
    title: { sq: "Gjenova", en: "Genoa", it: "Genova", de: "Genua" },
    tagline: { sq: "La Superba", en: "La Superba", it: "La Superba", de: "La Superba" },
    ...commons("Antica Lanterna di genova vista dal mare.jpg"),
    glow: "16,105,68",
  },
  SAV: {
    flag: "it",
    title: same("Savona"),
    tagline: {
      sq: "Porti i Rivierës",
      en: "Harbour of the Riviera",
      it: "Il porto della Riviera",
      de: "Hafen der Riviera",
    },
    ...commons("Torre Leon Pancaldo (Torretta).jpg"),
    glow: "0,120,184",
  },
  SRM: {
    flag: "it",
    title: same("Sanremo"),
    tagline: {
      sq: "Qyteti i luleve",
      en: "City of flowers",
      it: "La città dei fiori",
      de: "Stadt der Blumen",
    },
    ...commons("Sanremo-panorama città e porto dal santuario madonna della costa1.jpg"),
    glow: "0,120,184",
  },
  VTM: {
    flag: "it",
    title: same("Ventimiglia"),
    tagline: {
      sq: "Aty ku Riviera takon Francën",
      en: "Where the Riviera meets France",
      it: "Dove la Riviera incontra la Francia",
      de: "Wo die Riviera Frankreich trifft",
    },
    ...commons("Ventimiglia panorama 01.JPG"),
    glow: "0,68,128",
  },
  ANM: {
    flag: "fr",
    title: same("Annemasse"),
    tagline: {
      sq: "Në këmbët e Alpeve",
      en: "At the foot of the Alps",
      it: "Ai piedi delle Alpi",
      de: "Am Fuß der Alpen",
    },
    ...commons("Hôtel de Ville, Annemasse.jpg"),
    glow: "36,36,86",
  },
  GNV: {
    flag: "ch",
    title: { sq: "Gjeneva", en: "Geneva", it: "Ginevra", de: "Genf" },
    tagline: {
      sq: "Shatërvani mbi liqenin Leman",
      en: "The fountain on Lake Geneva",
      it: "Il getto d'acqua sul Lemano",
      de: "Die Fontäne am Genfersee",
    },
    ...commons("Jet d'eau, Genève, Lac Léman.jpg"),
    glow: "0,120,184",
  },
  BOU: {
    flag: "fr",
    title: same("Bourg-en-Bresse"),
    tagline: {
      sq: "Manastiri mbretëror i Brout",
      en: "The royal monastery of Brou",
      it: "Il monastero reale di Brou",
      de: "Das königliche Kloster Brou",
    },
    ...commons(
      "Bourg-en-Bresse Monastère Royal de Brou Église Saint-Nicolas-de-Tolentin Extérieur Facade Fronton.jpg",
    ),
    glow: "162,90,6",
  },
  LYO: {
    flag: "fr",
    title: { sq: "Lion", en: "Lyon", it: "Lione", de: "Lyon" },
    tagline: {
      sq: "Kryeqyteti gastronomik i Francës",
      en: "Capital of French gastronomy",
      it: "Capitale della gastronomia francese",
      de: "Hauptstadt der französischen Küche",
    },
    ...unsplash("photo-1547981609-4b6bfe67ca0b"),
    glow: "162,90,6",
  },
  STE: {
    flag: "fr",
    title: { sq: "Saint-Étienne", en: "Saint-Étienne", it: "Saint-Étienne", de: "Saint-Étienne" },
    tagline: {
      sq: "Qyteti i dizajnit",
      en: "City of design",
      it: "La città del design",
      de: "Stadt des Designs",
    },
    ...commons("Saint Étienne-Kiosque à Musique-20110115.jpg"),
    glow: "128,20,52",
  },
  ROA: {
    flag: "fr",
    title: same("Roanne"),
    tagline: {
      sq: "Mbi lumin Loire",
      en: "On the banks of the Loire",
      it: "Sulle rive della Loira",
      de: "Am Ufer der Loire",
    },
    ...commons("Hotel de ville Roanne.JPG"),
    glow: "6,78,136",
  },
};

/** Every stop abroad, in route order (Italy, then France), with its postcard and fare. */
export const DESTINATION_POSTCARDS: DestinationPostcard[] = BOOKABLE_DESTINATIONS.map((d) => {
  const copy = COPY[d.code];
  if (!copy) throw new Error(`No postcard for destination ${d.code}`);
  return { ...d, ...copy };
});
