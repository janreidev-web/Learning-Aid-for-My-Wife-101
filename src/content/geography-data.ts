import type { BilingualText } from "./schemas";

export interface CountryFact {
  id: string; // Matches Natural Earth ISO numeric ID (e.g. "608" for Philippines)
  name: string;
  nameFil: string;
  continent: string;
  capital: string;
  lat: number;
  lon: number;
  population: string;
  climate: string;
  languages: string;
  flagEmoji: string;
  highlights: BilingualText;
  culturalFact: BilingualText;
}

export interface VolcanoSite {
  id: string;
  name: string;
  country: string;
  lat: number;
  lon: number;
  elevationM: number;
  type: string;
  description: BilingualText;
}

export interface OceanRegion {
  id: string;
  name: string;
  nameFil: string;
  lat: number;
  lon: number;
  fact: BilingualText;
}

export const COUNTRIES_DATA: CountryFact[] = [
  {
    id: "608",
    name: "Philippines",
    nameFil: "Pilipinas",
    continent: "Asia (Southeast Asia)",
    capital: "Manila",
    lat: 12.88,
    lon: 121.77,
    population: "~115 Million",
    climate: "Tropical Maritime",
    languages: "Filipino, English & 170+ regional languages",
    flagEmoji: "🇵🇭",
    highlights: {
      en: "An archipelago of 7,641 islands known for coral reefs, rice terraces, tarsiers, and symmetrical Mount Mayon!",
      fil: "Isang kapuluang may 7,641 isla na tanyag sa magagandang dagat, hagdan-hagdang palayan, tarsier, at Bulkang Mayon!",
    },
    culturalFact: {
      en: "Bayanihan means community spirit—neighbors helping each other lift and move together.",
      fil: "Ang Bayanihan ay ang magandang diwa ng pagtutulungan ng mga magkakapitbahay.",
    },
  },
  {
    id: "392",
    name: "Japan",
    nameFil: "Hapon",
    continent: "Asia",
    capital: "Tokyo",
    lat: 36.2,
    lon: 138.25,
    population: "~124 Million",
    climate: "Temperate (Four Seasons)",
    languages: "Japanese",
    flagEmoji: "🇯🇵",
    highlights: {
      en: "An island nation along the Pacific Ring of Fire famous for Mount Fuji, bullet trains, and cherry blossoms.",
      fil: "Bansang pulo sa Pacific Ring of Fire na tanyag sa Bundok Fuji at sakura.",
    },
    culturalFact: {
      en: "Origami transforms a flat square sheet of paper into cranes, frogs, and stars through careful folding!",
      fil: "Ang Origami ay sining ng pagtiklop ng papel upang makabuo ng iba't ibang hugis.",
    },
  },
  {
    id: "076",
    name: "Brazil",
    nameFil: "Brasil",
    continent: "South America",
    capital: "Brasília",
    lat: -14.23,
    lon: -51.92,
    population: "~215 Million",
    climate: "Tropical & Rainforest",
    languages: "Portuguese",
    flagEmoji: "🇧🇷",
    highlights: {
      en: "Home to most of the Amazon Rainforest—Earth's largest tropical rainforest—and vibrant biodiversity!",
      fil: "Matatagpuan dito ang malaking bahagi ng Amazon Rainforest na puno ng buhay-ilang.",
    },
    culturalFact: {
      en: "Football (soccer) is beloved in almost every neighborhood park and beach across Brazil.",
      fil: "Paboritong laro sa halos bawat lugar sa Brasil ang football.",
    },
  },
  {
    id: "818",
    name: "Egypt",
    nameFil: "Ehipto",
    continent: "Africa",
    capital: "Cairo",
    lat: 26.82,
    lon: 30.8,
    population: "~111 Million",
    climate: "Arid Desert",
    languages: "Arabic",
    flagEmoji: "🇪🇬",
    highlights: {
      en: "Land of the ancient Pyramids of Giza and the Nile River, one of the longest rivers in the world.",
      fil: "Bansa ng sinaunang Piramide ng Giza at Ilog Nilo.",
    },
    culturalFact: {
      en: "Ancient Egyptians invented hieroglyphic picture writing over 5,000 years ago!",
      fil: "Ang mga sinaunang Ehiptohanon ang nag-imbento ng hieroglyphics mahigit 5,000 taon na ang nakararaan!",
    },
  },
  {
    id: "036",
    name: "Australia",
    nameFil: "Australya",
    continent: "Oceania",
    capital: "Canberra",
    lat: -25.27,
    lon: 133.77,
    population: "~26 Million",
    climate: "Arid Interior & Temperate Coast",
    languages: "English",
    flagEmoji: "🇦🇺",
    highlights: {
      en: "Both a country and a continent! Famous for marsupials like kangaroos and the Great Barrier Reef.",
      fil: "Parehong bansa at kontinente! Tanyag sa kangaroo at Great Barrier Reef.",
    },
    culturalFact: {
      en: "Indigenous Australians have cared for this land for over 65,000 years with rich storytelling art.",
      fil: "Ang mga katutubong Australyano ay may sining at kuwentong mahigit 65,000 taon na.",
    },
  },
  {
    id: "840",
    name: "United States",
    nameFil: "Estados Unidos",
    continent: "North America",
    capital: "Washington, D.C.",
    lat: 39.8,
    lon: -98.58,
    population: "~335 Million",
    climate: "Diverse (Arctic to Tropical)",
    languages: "English, Spanish",
    flagEmoji: "🇺🇸",
    highlights: {
      en: "Stretches across North America with the Grand Canyon, Rocky Mountains, and Hawaii's shield volcanoes.",
      fil: "Malawak na bansa na may Grand Canyon, Rocky Mountains, at mga bulkan ng Hawaii.",
    },
    culturalFact: {
      en: "NASA's space centers launched astronauts to walk on the Moon in 1969!",
      fil: "Dito nagmula ang mga astronaut ng NASA na unang nakatapak sa Buwan noong 1969!",
    },
  },
  {
    id: "356",
    name: "India",
    nameFil: "Indya",
    continent: "Asia",
    capital: "New Delhi",
    lat: 20.59,
    lon: 78.96,
    population: "~1.43 Billion",
    climate: "Tropical Monsoon",
    languages: "Hindi, English & 21 official languages",
    flagEmoji: "🇮🇳",
    highlights: {
      en: "Bordered by the mighty Himalayan Mountains in the north and Indian Ocean in the south.",
      fil: "Napapalibutan ng matataas na bundok ng Himalayas sa hilaga.",
    },
    culturalFact: {
      en: "Mathematicians in ancient India helped formalize the zero (0) digit we use every day!",
      fil: "Sa sinaunang Indya nabuo ang paggamit ng numerong zero (0)!",
    },
  },
  {
    id: "250",
    name: "France",
    nameFil: "Pransya",
    continent: "Europe",
    capital: "Paris",
    lat: 46.22,
    lon: 2.21,
    population: "~68 Million",
    climate: "Temperate",
    languages: "French",
    flagEmoji: "🇫🇷",
    highlights: {
      en: "Located in Western Europe, celebrated for science museums, the Eiffel Tower, and the Alps.",
      fil: "Matatagpuan sa Kanlurang Europa, kilala sa Eiffel Tower at mga museo ng agham.",
    },
    culturalFact: {
      en: "Louis Pasteur and Marie Curie conducted groundbreaking science discoveries here!",
      fil: "Dito nag-aral at nakatuklas ng mahahalagang kaalaman sina Pasteur at Marie Curie!",
    },
  },
  {
    id: "404",
    name: "Kenya",
    nameFil: "Kenya",
    continent: "Africa",
    capital: "Nairobi",
    lat: -0.02,
    lon: 37.9,
    population: "~55 Million",
    climate: "Equatorial & Savannah",
    languages: "Swahili, English",
    flagEmoji: "🇰🇪",
    highlights: {
      en: "Crossed by the Equator and known for wildlife savannahs where lions, elephants, and giraffes roam.",
      fil: "Tinatawid ng Ekwador at tahanan ng mga leon, elepante, at giraffe.",
    },
    culturalFact: {
      en: "Swahili word 'Hakuna Matata' literally means 'No worries'!",
      fil: "Ang salitang Swahili na 'Hakuna Matata' ay nangangahulugang 'Walang pag-aalala'!",
    },
  },
];

export const VOLCANO_SITES: VolcanoSite[] = [
  {
    id: "mayon",
    name: "Mount Mayon",
    country: "Philippines 🇵🇭",
    lat: 13.257,
    lon: 123.685,
    elevationM: 2462,
    type: "Stratovolcano (Perfect Cone)",
    description: {
      en: "Located in Albay, Bicol—famous around the world for its nearly symmetrical cone formed by layers of cooled lava and ash.",
      fil: "Matatagpuan sa Albay, Bicol—sikat sa buong mundo dahil sa halos perpektong hugis apa nito.",
    },
  },
  {
    id: "taal",
    name: "Taal Volcano",
    country: "Philippines 🇵🇭",
    lat: 14.002,
    lon: 120.993,
    elevationM: 311,
    type: "Complex Caldera Volcano",
    description: {
      en: "One of the smallest active volcanoes on Earth, uniquely sitting on an island inside Taal Lake in Batangas!",
      fil: "Isa sa pinakamaliit ngunit aktibong bulkan sa daigdig na nasa gitna ng Lawa ng Taal sa Batangas!",
    },
  },
  {
    id: "fuji",
    name: "Mount Fuji",
    country: "Japan 🇯🇵",
    lat: 35.361,
    lon: 138.727,
    elevationM: 3776,
    type: "Stratovolcano",
    description: {
      en: "Japan's tallest snow-capped mountain and a sacred cultural icon along the Pacific Ring of Fire.",
      fil: "Pinakamataas na bundok sa Hapon na bahagi rin ng Pacific Ring of Fire.",
    },
  },
  {
    id: "vesuvius",
    name: "Mount Vesuvius",
    country: "Italy 🇮🇹",
    lat: 40.821,
    lon: 14.426,
    elevationM: 1281,
    type: "Stratovolcano",
    description: {
      en: "Overlooks the Bay of Naples and famously preserved the ancient Roman city of Pompeii in 79 AD.",
      fil: "Kilalang bulkan sa Italya na naglibing sa sinaunang lungsod ng Pompeii.",
    },
  },
];

export const OCEAN_REGIONS: OceanRegion[] = [
  {
    id: "pacific",
    name: "Pacific Ocean",
    nameFil: "Karagatang Pasipiko",
    lat: 5,
    lon: 160,
    fact: {
      en: "Earth's largest and deepest ocean—bordering the eastern islands of the Philippines and home to the Mariana Trench!",
      fil: "Pinakamalaki at pinakamalalim na karagatan sa mundo sa silangan ng Pilipinas!",
    },
  },
  {
    id: "atlantic",
    name: "Atlantic Ocean",
    nameFil: "Karagatang Atlantiko",
    lat: 20,
    lon: -40,
    fact: {
      en: "Separates the Americas from Europe and Africa, with a giant underwater Mid-Atlantic mountain ridge.",
      fil: "Naghihiwalay sa Amerika mula sa Europa at Aprika.",
    },
  },
  {
    id: "indian",
    name: "Indian Ocean",
    nameFil: "Karagatang Indiyano",
    lat: -15,
    lon: 75,
    fact: {
      en: "The warmest ocean on Earth, driving seasonal monsoon winds across Asia and Africa.",
      fil: "Pinakamainit na karagatan sa mundo na nagdudulot ng hanging habagat.",
    },
  },
  {
    id: "arctic",
    name: "Arctic Ocean",
    nameFil: "Karagatang Artiko",
    lat: 80,
    lon: 0,
    fact: {
      en: "The smallest and shallowest icy ocean surrounding the North Pole.",
      fil: "Pinakamaliit at mayelong karagatan sa paligid ng Hilagang Polo.",
    },
  },
];

export interface GeoChallenge {
  id: string;
  targetType: "country" | "ocean" | "volcano";
  targetId: string;
  prompt: BilingualText;
  hint: BilingualText;
}

export const GEO_CHALLENGES: GeoChallenge[] = [
  {
    id: "find-ph",
    targetType: "country",
    targetId: "608",
    prompt: {
      en: "Find and point to the PHILIPPINES—our island nation in Southeast Asia!",
      fil: "Hanapin at ituro ang PILIPINAS sa Timog-Silangang Asya!",
    },
    hint: {
      en: "Look along the western edge of the Pacific Ocean just south of Taiwan and east of Vietnam.",
      fil: "Tingnan ang kanlurang bahagi ng Karagatang Pasipiko sa silangan ng Vietnam.",
    },
  },
  {
    id: "find-mayon",
    targetType: "volcano",
    targetId: "mayon",
    prompt: {
      en: "Tap the glowing pin for MOUNT MAYON Volcano and test an eruption!",
      fil: "Pindutin ang pin ng BULKANG MAYON at subukan ang eruption!",
    },
    hint: {
      en: "Zoom into the Philippines—Mount Mayon is on Luzon island in Albay!",
      fil: "Palapitin ang globo sa Pilipinas—nasa Luzon ang Bulkang Mayon!",
    },
  },
  {
    id: "find-brazil",
    targetType: "country",
    targetId: "076",
    prompt: {
      en: "Rotate the globe and find BRAZIL, home of the Amazon Rainforest!",
      fil: "Ikutin ang globo at hanapin ang BRASIL kung saan naroon ang Amazon!",
    },
    hint: {
      en: "Rotate west toward South America—it's the largest country on the eastern side!",
      fil: "Ikutin sa Timog Amerika—ito ang pinakamalaking bansa sa silangang bahagi!",
    },
  },
  {
    id: "find-egypt",
    targetType: "country",
    targetId: "818",
    prompt: {
      en: "Locate EGYPT, land of the ancient Pyramids and Nile River!",
      fil: "Hanapin ang EHIPTO, lupain ng mga Piramide at Ilog Nilo!",
    },
    hint: {
      en: "Look in the northeastern corner of Africa near the Mediterranean and Red Seas.",
      fil: "Tingnan ang hilagang-silangan ng Aprika.",
    },
  },
  {
    id: "find-pacific",
    targetType: "ocean",
    targetId: "pacific",
    prompt: {
      en: "Point anywhere in the PACIFIC OCEAN, Earth's largest ocean!",
      fil: "Ituro ang KARAGATANG PASIPIKO, ang pinakamalaking karagatan!",
    },
    hint: {
      en: "Look at the vast blue water east of the Philippines and Japan!",
      fil: "Tingnan ang malawak na asul na tubig sa silangan ng Pilipinas at Hapon!",
    },
  },
];
