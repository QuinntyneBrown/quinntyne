import {
  DateFilterBucket,
  matchesTorontoDateBucket,
  SchedulableEvent,
} from "./torontoDate";
import { ArtworkId } from "./artwork";

export type EventCategory =
  | "All"
  | "Concerts & Music"
  | "Exhibitions & Museums"
  | "Film & Festivals"
  | "Theatre & Comedy"
  | "Outdoor & Seasonal";

export type PriceFilterBucket =
  | "all"
  | "free"
  | "under-35"
  | "35-75"
  | "75-plus";

export interface TorontoEvent extends SchedulableEvent {
  id: string;
  title: string;
  organizer: string;
  venue: string;
  address: string;
  neighbourhood: string;
  category: Exclude<EventCategory, "All">;
  dateDisplay: string;
  timeDisplay: string;
  priceDisplay: string;
  isFree: boolean;
  priceMinCad: number | null;
  priceMaxCad: number | null;
  bookingUrl: string;
  bookingLabel: string;
  verifiedDate: string;
  featured?: boolean;
  summary: string;
  description: string;
  highlights: string[];
  tags: string[];
  artworkId: ArtworkId;
  artworkAlt: string;
}

export interface SiteConfig {
  brandName: string;
  brandSub: string;
  cityLabel: string;
  heroTitle: string;
  heroLead: string;
  contactEmail: string;
}

export interface FilterState {
  query: string;
  category: EventCategory;
  dateBucket: DateFilterBucket;
  priceBucket: PriceFilterBucket;
}

export const CATEGORIES: EventCategory[] = [
  "All",
  "Concerts & Music",
  "Exhibitions & Museums",
  "Film & Festivals",
  "Theatre & Comedy",
  "Outdoor & Seasonal",
];

export const DATE_BUCKETS: { id: DateFilterBucket; label: string }[] = [
  { id: "all", label: "All dates" },
  { id: "today", label: "Today" },
  { id: "this-week", label: "This week" },
  { id: "this-weekend", label: "This weekend" },
  { id: "this-month", label: "This month" },
  { id: "upcoming", label: "Upcoming" },
];

export const PRICE_BUCKETS: { id: PriceFilterBucket; label: string }[] = [
  { id: "all", label: "All prices" },
  { id: "free", label: "Free" },
  { id: "under-35", label: "Under $35 CAD" },
  { id: "35-75", label: "$35–$75 CAD" },
  { id: "75-plus", label: "$75+ CAD" },
];

export const defaultConfig: SiteConfig = {
  brandName: "Toronto Events",
  brandSub: "Quinntyne · City Guide",
  cityLabel: "Toronto, Ontario",
  heroTitle: "What's on across Toronto.",
  heroLead:
    "Find a concert, a new exhibition or a night on the waterfront. Times are local to Toronto. Book directly with the organizer.",
  contactEmail: "events@example.org",
};

export const defaultEvents: TorontoEvent[] = [
  {
    id: "dj-skate-nights",
    title: "DJ Skate Nights",
    organizer: "Harbourfront Centre",
    venue: "Jumpstart Community Rink",
    address: "235 Queens Quay W, Toronto, ON",
    neighbourhood: "Waterfront",
    category: "Outdoor & Seasonal",
    startDate: "2027-01-02",
    endDate: "2027-02-13",
    occurrenceDates: [
      "2027-01-02",
      "2027-01-09",
      "2027-01-16",
      "2027-01-23",
      "2027-01-30",
      "2027-02-06",
      "2027-02-13",
    ],
    dateDisplay: "Saturdays, Jan 2 – Feb 13, 2027",
    timeDisplay: "8:00 PM – 10:00 PM EST",
    priceDisplay: "Free (free Saturday skate rentals)",
    isFree: true,
    priceMinCad: 0,
    priceMaxCad: 0,
    bookingUrl: "https://harbourfrontcentre.com/series/dj-skate-nights/",
    bookingLabel: "Harbourfront Centre event page",
    verifiedDate: "2026-12-29",
    featured: true,
    summary:
      "Saturday-night open-air lakeside skating party soundtracked by local and guest DJs spinning house, disco, R&B, soca, and Afrobeats.",
    description:
      "Harbourfront Centre transforms the Jumpstart Community Rink into an open-air winter dancefloor every Saturday evening. Admission is free, no advance tickets are required, and Saturday skate rentals are complimentary while supplies last.",
    highlights: [
      "Free outdoor admission with no ticket required",
      "Complimentary Saturday evening skate rentals on-site",
      "Curated weekly DJ lineups right on Lake Ontario",
    ],
    tags: ["waterfront", "skating", "dj", "winter", "free", "harbourfront"],
    artworkId: "dj-skate-nights",
    artworkAlt:
      "Geometric winter poster showing equalizer bars, glowing turntable rings, and ice tracks at Toronto's waterfront",
  },
  {
    id: "ago-first-wednesday-free",
    title: "First Wednesday Night Free",
    organizer: "Art Gallery of Ontario (AGO)",
    venue: "Art Gallery of Ontario",
    address: "317 Dundas St W, Toronto, ON",
    neighbourhood: "Grange Park",
    category: "Exhibitions & Museums",
    startDate: "2027-01-06",
    endDate: "2027-03-03",
    occurrenceDates: ["2027-01-06", "2027-02-03", "2027-03-03"],
    dateDisplay: "First Wednesday monthly (Jan 6, Feb 3, Mar 3, 2027)",
    timeDisplay: "6:00 PM – 9:00 PM EST",
    priceDisplay: "Free ($0 advance online ticket)",
    isFree: true,
    priceMinCad: 0,
    priceMaxCad: 0,
    bookingUrl: "https://ago.ca/visit/free-wednesday-nights",
    bookingLabel: "Reserve $0 ticket on AGO.ca",
    verifiedDate: "2026-12-29",
    summary:
      "Monthly free evening general admission across the AGO's permanent galleries, Canadian art collection, and Frank Gehry architecture.",
    description:
      "On the first Wednesday evening of each month, the Art Gallery of Ontario opens its collection galleries free of charge from 6:00 PM to 9:00 PM EST. Timed $0 general admission tickets release online on the Monday morning prior at 10:00 AM EST.",
    highlights: [
      "Free general admission from 6:00 PM to 9:00 PM EST",
      "Advance $0 online tickets released the preceding Monday at 10:00 AM",
      "Access to the Canadian, Indigenous, European, and Modern galleries",
    ],
    tags: ["ago", "museum", "art", "free", "grange park", "wednesday"],
    artworkId: "ago-free-wednesday",
    artworkAlt:
      "Editorial gallery poster with three framed canvases and sweeping architectural curves representing the AGO",
  },
  {
    id: "classic-albums-steely-dan",
    title: "Classic Albums Live: Steely Dan – Greatest Hits",
    organizer: "Massey Hall",
    venue: "Massey Hall",
    address: "178 Victoria St, Toronto, ON",
    neighbourhood: "Downtown",
    category: "Concerts & Music",
    startDate: "2027-01-22",
    endDate: "2027-01-22",
    occurrenceDates: ["2027-01-22"],
    dateDisplay: "Fri, Jan 22, 2027",
    timeDisplay: "8:00 PM EST",
    priceDisplay: "Ticketed (Massey Hall box office, CAD)",
    isFree: false,
    priceMinCad: null,
    priceMaxCad: null,
    bookingUrl: "https://masseyhall.mhrth.com/tickets/",
    bookingLabel: "Massey Hall official box office",
    verifiedDate: "2026-12-29",
    summary:
      "Studio-calibre musicians perform Steely Dan's iconic jazz-rock catalogue note for note, cut for cut inside historic Massey Hall.",
    description:
      "Following Classic Albums Live's acclaimed recital approach—no costumes, no impersonations, pure musical fidelity—an ensemble of top players recreates Steely Dan's greatest studio recordings under the newly restored acoustics of Massey Hall.",
    highlights: [
      "Performed note for note by studio-level touring musicians",
      "Single-night Toronto engagement in historic Massey Hall",
      "Direct seating selection through the official MHRTH box office",
    ],
    tags: ["massey hall", "concert", "rock", "jazz", "live music", "downtown"],
    artworkId: "massey-steely-dan",
    artworkAlt:
      "Warm architectural arch and vinyl record motif celebrating live concert acoustics at Massey Hall",
  },
  {
    id: "rom-this-land-group-of-seven",
    title: "This Land: The Group of Seven and Their Contemporaries",
    organizer: "Royal Ontario Museum (ROM)",
    venue: "Royal Ontario Museum",
    address: "100 Queen's Park, Toronto, ON",
    neighbourhood: "Bloor-Yorkville",
    category: "Exhibitions & Museums",
    startDate: "2027-01-24",
    endDate: "2028-09-04",
    dateDisplay: "Jan 24, 2027 – Sep 4, 2028",
    timeDisplay: "Regular museum hours (EST / EDT)",
    priceDisplay: "~$35–$44 CAD (general admission + $9 surcharge)",
    isFree: false,
    priceMinCad: 35,
    priceMaxCad: 44,
    bookingUrl: "https://www.rom.on.ca/whats-on/exhibitions/land-group-seven-and-their-contemporaries",
    bookingLabel: "Official ROM exhibition page",
    verifiedDate: "2026-12-29",
    featured: true,
    summary:
      "Landmark exhibition of over 80 paintings and sketches from the McMichael Canadian Art Collection, featuring Tom Thomson and Emily Carr.",
    description:
      "Presented in partnership with the McMichael Canadian Art Collection during its Kleinburg redevelopment, This Land brings more than 80 treasured works by the Group of Seven, Tom Thomson, Emily Carr, and contemporaries to downtown Toronto.",
    highlights: [
      "80+ original canvases and sketches including Lawren Harris and Tom Thomson",
      "Geographically arranged journey across Canadian forests, lakes, and peaks",
      "Hosted centrally at the ROM on Queen's Park",
    ],
    tags: [
      "rom",
      "group of seven",
      "canadian art",
      "painting",
      "exhibition",
      "bloor-yorkville",
    ],
    artworkId: "rom-this-land",
    artworkAlt:
      "Northern pine silhouette, layered Canadian shield peaks, and crystalline facet inspired by the ROM exhibition",
  },
  {
    id: "tso-star-wars-new-hope",
    title: "Star Wars: A New Hope in Concert",
    organizer: "Toronto Symphony Orchestra (TSO)",
    venue: "Roy Thomson Hall",
    address: "60 Simcoe St, Toronto, ON",
    neighbourhood: "Entertainment District",
    category: "Concerts & Music",
    startDate: "2027-01-28",
    endDate: "2027-01-31",
    occurrenceDates: [
      "2027-01-28",
      "2027-01-29",
      "2027-01-30",
      "2027-01-31",
    ],
    dateDisplay: "Jan 28 – 31, 2027",
    timeDisplay: "7:30 PM EST (select matinees)",
    priceDisplay: "$57–$167 CAD (box office)",
    isFree: false,
    priceMinCad: 57,
    priceMaxCad: 167,
    bookingUrl:
      "https://my.tso.ca/4127/4158",
    bookingLabel: "Book on official TSO site",
    verifiedDate: "2026-12-29",
    featured: true,
    summary:
      "Full-length screening of the 1977 classic with John Williams's Oscar-winning score performed live-to-picture by the Toronto Symphony Orchestra.",
    description:
      "Conductor Sarah Hicks leads the Toronto Symphony Orchestra through every brass fanfare and sweeping motif of John Williams's score while Star Wars: Episode IV – A New Hope projects in high definition above the Roy Thomson Hall stage.",
    highlights: [
      "Complete 1977 film synchronized with live symphony orchestra",
      "Conducted by Sarah Hicks at Roy Thomson Hall",
      "Four-performance Toronto run with primary CAD seating tiers",
    ],
    tags: [
      "tso",
      "symphony",
      "orchestra",
      "star wars",
      "film concert",
      "roy thomson hall",
    ],
    artworkId: "tso-star-wars",
    artworkAlt:
      "Starfield, brass acoustic rings, and sweeping concert stage arcs representing Roy Thomson Hall",
  },
  {
    id: "kuumba-2027",
    title: "KUUMBA 2027",
    organizer: "Harbourfront Centre",
    venue: "Harbourfront Centre",
    address: "235 Queens Quay W, Toronto, ON",
    neighbourhood: "Waterfront",
    category: "Film & Festivals",
    startDate: "2027-02-01",
    endDate: "2027-02-28",
    dateDisplay: "Feb 1 – 28, 2027",
    timeDisplay: "Daily & evening programs (EST)",
    priceDisplay: "Free exhibitions & workshops; ticketed headline concerts",
    isFree: true,
    priceMinCad: 0,
    priceMaxCad: null,
    bookingUrl: "https://harbourfrontcentre.com/winter/",
    bookingLabel: "Harbourfront Centre KUUMBA hub",
    verifiedDate: "2026-12-29",
    summary:
      "Toronto's largest and longest-running Black Futures Month festival spanning live music, dance, theatre, film screenings, and visual art.",
    description:
      "Throughout February, Harbourfront Centre hosts KUUMBA—celebrating Afro-Canadian and global Black creativity across free visual exhibitions, National Film Board screenings, Power Plant collaborations, family workshops, and ticketed concerts.",
    highlights: [
      "Month-long multidisciplinary cultural festival on the waterfront",
      "Free galleries, community workshops, and curated film programs",
      "Headline live music and dance performances across campus venues",
    ],
    tags: [
      "kuumba",
      "festival",
      "waterfront",
      "free",
      "film",
      "music",
      "dance",
    ],
    artworkId: "harbourfront-kuumba",
    artworkAlt:
      "Bold vermilion, ochre, and forest geometric festival composition celebrating KUUMBA at Harbourfront Centre",
  },
  {
    id: "tiff-canadas-top-ten-2027",
    title: "Canada's Top Ten 2027",
    organizer: "Toronto International Film Festival (TIFF)",
    venue: "TIFF Lightbox",
    address: "350 King St W, Toronto, ON",
    neighbourhood: "Entertainment District",
    category: "Film & Festivals",
    startDate: "2027-02-04",
    endDate: "2027-02-07",
    occurrenceDates: ["2027-02-04", "2027-02-05", "2027-02-06", "2027-02-07"],
    dateDisplay: "Feb 4 – 7, 2027",
    timeDisplay: "Afternoon & evening screenings (EST)",
    priceDisplay: "Ticketed (TIFF Lightbox box office, CAD)",
    isFree: false,
    priceMinCad: null,
    priceMaxCad: null,
    bookingUrl: "https://tiff.net/calendar",
    bookingLabel: "TIFF Lightbox official calendar",
    verifiedDate: "2026-12-29",
    summary:
      "TIFF's annual four-day showcase of the year's 10 standout Canadian feature films and 10 short films, complete with filmmaker Q&As.",
    description:
      "Selected by Canadian filmmakers, programmers, and critics nationwide, Canada's Top Ten returns to TIFF Lightbox on King Street West for four days of public screenings, conversations, and an industry forum.",
    highlights: [
      "10 acclaimed Canadian feature films and 10 short films",
      "In-person filmmaker talks and Q&A sessions at TIFF Lightbox",
      "Direct screening schedule and tickets via tiff.net",
    ],
    tags: ["tiff", "cinema", "film", "canadian", "king west", "festival"],
    artworkId: "tiff-top-ten",
    artworkAlt:
      "Cinema projector beam illuminating a framed filmstrip and play icon for TIFF Lightbox",
  },
  {
    id: "yamato-drummers-of-japan",
    title: "Yamato: The Drummers of Japan",
    organizer: "Massey Hall",
    venue: "Massey Hall",
    address: "178 Victoria St, Toronto, ON",
    neighbourhood: "Downtown",
    category: "Concerts & Music",
    startDate: "2027-02-05",
    endDate: "2027-02-05",
    occurrenceDates: ["2027-02-05"],
    dateDisplay: "Fri, Feb 5, 2027",
    timeDisplay: "8:00 PM EST",
    priceDisplay: "Ticketed (Massey Hall box office, CAD)",
    isFree: false,
    priceMinCad: null,
    priceMaxCad: null,
    bookingUrl: "https://masseyhall.mhrth.com/tickets/yamato/",
    bookingLabel: "Massey Hall Yamato tickets",
    verifiedDate: "2026-12-29",
    summary:
      "High-energy Japanese taiko drumming ensemble bringing their electrifying percussion showcase Tamayura: Echoes of the Soul to Massey Hall.",
    description:
      "Founded in Nara, Japan, Yamato pairs immense handcrafted wadaiko drums with theatrical precision and kinetic choreography for an unforgettable one-night percussion concert in downtown Toronto.",
    highlights: [
      "Touring production: Tamayura: Echoes of the Soul",
      "Dozens of handcrafted Japanese taiko drums live on stage",
      "One-night engagement at Massey Hall",
    ],
    tags: ["taiko", "drums", "percussion", "massey hall", "concert", "japan"],
    artworkId: "massey-yamato",
    artworkAlt:
      "Concentric crimson and gold taiko drum resonance waves with crossed drumsticks",
  },
  {
    id: "second-city-93rd-revue",
    title: "93rd Mainstage Revue",
    organizer: "The Second City Toronto",
    venue: "The Second City Toronto",
    address: "One York St, Toronto, ON",
    neighbourhood: "Harbourfront",
    category: "Theatre & Comedy",
    startDate: "2027-01-01",
    endDate: "2027-02-28",
    dateDisplay: "Jan – Feb 2027 (nightly shows)",
    timeDisplay: "Evening performances (EST)",
    priceDisplay: "From $39 CAD",
    isFree: false,
    priceMinCad: 39,
    priceMaxCad: 75,
    bookingUrl: "https://www.secondcity.com/shows/toronto/mainstage-comedy-93rd-revue-tor",
    bookingLabel: "The Second City Toronto box office",
    verifiedDate: "2026-12-29",
    summary:
      "Brand-new satirical sketch comedy, original songs, and sharp audience-driven improv from Toronto's flagship comedy ensemble.",
    description:
      "Staged at The Second City's One York Street cabaret theatre in Toronto's South Core, the 93rd Mainstage Revue blends razor-sharp topical sketches with live unscripted scenes shaped by the room.",
    highlights: [
      "Original sketch comedy, musical numbers, and live improv",
      "Nightly cabaret-style seating steps from Union Station",
      "Primary tickets starting from $39 CAD",
    ],
    tags: ["comedy", "improv", "sketch", "second city", "theatre", "harbourfront"],
    artworkId: "second-city-93",
    artworkAlt:
      "Cabaret stage curtains, spotlight beam, and vintage stand microphone in warm theatre gold",
  },
  {
    id: "ago-future-geographies",
    title: "Future Geographies: Art in the Century of Climate Change",
    organizer: "Art Gallery of Ontario (AGO)",
    venue: "Art Gallery of Ontario",
    address: "317 Dundas St W, Toronto, ON",
    neighbourhood: "Grange Park",
    category: "Exhibitions & Museums",
    startDate: "2027-03-03",
    endDate: "2027-09-06",
    dateDisplay: "Mar 3 – Sep 6, 2027",
    timeDisplay: "Regular gallery hours (EST / EDT)",
    priceDisplay: "$30 CAD adult (Free for Ontario residents under 25)",
    isFree: false,
    priceMinCad: 30,
    priceMaxCad: 30,
    bookingUrl:
      "https://ago.ca/exhibitions/future-geographies-art-century-climate-change",
    bookingLabel: "Official AGO exhibition tickets",
    verifiedDate: "2026-12-29",
    summary:
      "Major contemporary exhibition assembling 35+ installations, sculptures, and films examining ecology, landscape, and climate resilience.",
    description:
      "Featuring Canadian, Indigenous, and international contemporary artists—including Teresita Fernández, Cannupa Hanska Luger, Jean Shin, and a new Jeffrey Gibson commission—Future Geographies maps humanity's evolving relationship with the planet.",
    highlights: [
      "More than 35 contemporary installations, videos, and living sculptures",
      "$30 CAD general admission; free for Ontario residents aged 25 and under",
      "Six-month spring and summer run at the AGO",
    ],
    tags: [
      "ago",
      "contemporary art",
      "climate",
      "exhibition",
      "museum",
      "under 35",
    ],
    artworkId: "ago-future-geographies",
    artworkAlt:
      "Flowing topographical contour lines in forest green, slate blue, ochre, and vermilion",
  },
  {
    id: "national-ballet-dr-coppelius",
    title: "Dr. Coppélius",
    organizer: "The National Ballet of Canada",
    venue: "Four Seasons Centre for the Performing Arts",
    address: "145 Queen St W, Toronto, ON",
    neighbourhood: "Downtown",
    category: "Theatre & Comedy",
    startDate: "2027-03-13",
    endDate: "2027-03-21",
    occurrenceDates: [
      "2027-03-13",
      "2027-03-14",
      "2027-03-17",
      "2027-03-18",
      "2027-03-19",
      "2027-03-20",
      "2027-03-21",
    ],
    dateDisplay: "Mar 13 – 21, 2027",
    timeDisplay: "Evening & matinee performances (EDT)",
    priceDisplay: "$56–$288 CAD (all-in primary box office)",
    isFree: false,
    priceMinCad: 56,
    priceMaxCad: 288,
    bookingUrl:
      "https://national.ballet.ca/productions/dr-coppelius/",
    bookingLabel: "National Ballet of Canada tickets",
    verifiedDate: "2026-12-29",
    featured: true,
    summary:
      "World-premiere full-length story ballet choreographed by Val Caniparoli—an inventive reimagining of Coppélia commissioned by Hope Muir.",
    description:
      "With live orchestral accompaniment to Léo Delibes and Ernest Guiraud's vibrant score and theatrical set design by Camellia Koo, The National Ballet of Canada premieres Dr. Coppélius on the Four Seasons Centre stage.",
    highlights: [
      "World premiere full-length story ballet commissioned by Hope Muir",
      "Choreography by Val Caniparoli with live National Ballet Orchestra",
      "All-in primary CAD pricing at the Four Seasons Centre",
    ],
    tags: ["ballet", "dance", "theatre", "four seasons centre", "premiere"],
    artworkId: "nbc-coppelius",
    artworkAlt:
      "Sweeping satin stage ribbons and proscenium arch motif for The National Ballet of Canada",
  },
  {
    id: "rom-raptors-dinosaurs",
    title: "Raptors: Fierce & Feathered Dinosaurs",
    organizer: "Royal Ontario Museum (ROM)",
    venue: "Royal Ontario Museum",
    address: "100 Queen's Park, Toronto, ON",
    neighbourhood: "Bloor-Yorkville",
    category: "Exhibitions & Museums",
    startDate: "2026-12-19",
    endDate: "2027-09-06",
    dateDisplay: "Ongoing through Sep 6, 2027",
    timeDisplay: "Regular museum hours (EST / EDT)",
    priceDisplay: "~$39–$48 CAD (general admission + $13 surcharge)",
    isFree: false,
    priceMinCad: 39,
    priceMaxCad: 48,
    bookingUrl: "https://www.rom.on.ca/whats-on/exhibitions/raptors-fierce-feathered-dinosaurs",
    bookingLabel: "ROM official exhibitions page",
    verifiedDate: "2026-12-29",
    summary:
      "ROM-original natural history exhibition separating Hollywood myth from paleontological discovery across feathered dromaeosaurid fossils.",
    description:
      "Curated by ROM Chief Curator of Natural History Dr. David C. Evans, Raptors showcases real fossils, dramatic casts of Velociraptor, Deinonychus, and Utahraptor, hands-on stations, and an immersive Hell Creek forest environment.",
    highlights: [
      "Open now through September 6, 2027 at the Royal Ontario Museum",
      "Real fossil specimens and interactive Hell Creek ecosystem",
      "Curated in-house by ROM paleontologist Dr. David C. Evans",
    ],
    tags: [
      "rom",
      "dinosaurs",
      "raptors",
      "science",
      "family",
      "museum",
      "ongoing",
    ],
    artworkId: "rom-raptors",
    artworkAlt:
      "Warm ochre fossil strata and stylized feathered dinosaur crest representing the ROM exhibition",
  },
];

export function isSafeExternalBookingUrl(raw: string): boolean {
  if (!raw || typeof raw !== "string") return false;
  try {
    const parsed = new URL(raw);
    return (
      parsed.protocol === "https:" &&
      parsed.hostname.length > 0 &&
      !parsed.username &&
      !parsed.password
    );
  } catch {
    return false;
  }
}

export function matchesPriceBucket(
  event: TorontoEvent,
  bucket: PriceFilterBucket,
): boolean {
  if (bucket === "all") return true;
  if (bucket === "free") return event.isFree;
  if (bucket === "under-35") {
    return event.priceMinCad !== null && event.priceMinCad < 35;
  }
  if (bucket === "35-75") {
    if (event.priceMinCad === null) return false;
    const max = event.priceMaxCad ?? event.priceMinCad;
    return event.priceMinCad <= 75 && max >= 35;
  }
  if (bucket === "75-plus") {
    if (event.priceMinCad === null) return false;
    const max = event.priceMaxCad ?? event.priceMinCad;
    return max >= 75;
  }
  return true;
}

export function matchesKeyword(event: TorontoEvent, query: string): boolean {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return true;
  const haystack = [
    event.title,
    event.organizer,
    event.venue,
    event.address,
    event.neighbourhood,
    event.category,
    event.priceDisplay,
    event.dateDisplay,
    event.summary,
    ...event.tags,
  ]
    .join(" ")
    .toLowerCase();
  return trimmed.split(/\s+/).every((term) => haystack.includes(term));
}

export function filterEvents(
  events: TorontoEvent[],
  filters: FilterState,
  todayIso: string,
): TorontoEvent[] {
  return events.filter((event) => {
    if (filters.category !== "All" && event.category !== filters.category) {
      return false;
    }
    if (!matchesTorontoDateBucket(event, filters.dateBucket, todayIso)) {
      return false;
    }
    if (!matchesPriceBucket(event, filters.priceBucket)) {
      return false;
    }
    if (!matchesKeyword(event, filters.query)) {
      return false;
    }
    return true;
  });
}
