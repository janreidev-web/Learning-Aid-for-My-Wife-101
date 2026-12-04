import type { BilingualText } from "./schemas";

export interface LifeStage {
  stage: string;
  stageFil: string;
  emoji: string;
  description: BilingualText;
}

export interface AnimalProfile {
  id:
    | "lion"
    | "bird"
    | "fish"
    | "butterfly"
    | "frog"
    | "cat"
    | "elephant"
    | "turtle";
  name: BilingualText;
  emoji: string;
  classification: BilingualText;
  habitat: BilingualText;
  habitatTheme: "savannah" | "sky" | "underwater" | "meadow" | "pond" | "home" | "ocean";
  diet: BilingualText;
  dietType: "Carnivore" | "Herbivore" | "Omnivore";
  characteristics: BilingualText;
  funFact: BilingualText;
  animationStyle: "prowl" | "fly" | "swim" | "flutter" | "hop" | "stretch" | "stomp" | "glide";
  lifeCycle?: LifeStage[];
  foodChain: string[];
}

export const ANIMAL_PROFILES: Record<string, AnimalProfile> = {
  lion: {
    id: "lion",
    name: { en: "Lion", fil: "Leon" },
    emoji: "🦁",
    classification: { en: "Mammal (Feline)", fil: "Mamalya (Pamilya ng Pusa)" },
    habitat: { en: "African Savannah Grasslands", fil: "Damuhan ng Savannah sa Aprika" },
    habitatTheme: "savannah",
    diet: { en: "Carnivore (Eats meat)", fil: "Karniboro (Kumakain ng karne)" },
    dietType: "Carnivore",
    characteristics: {
      en: "Strong muscles, sharp claws, golden fur, and a thick mane on adult males. Lives in family groups called prides.",
      fil: "May malakas na katawan, matatalim na kuko, at makapal na balahibo sa leeg ng lalaking leon.",
    },
    funFact: {
      en: "A lion's roar can be heard up to 8 kilometers away across the savannah!",
      fil: "Ang ungal ng leon ay naririnig hanggang 8 kilometro ang layo!",
    },
    animationStyle: "prowl",
    foodChain: ["☀️ Sun", "🌾 Savannah Grass", "🦓 Zebra", "🦁 Lion"],
  },
  bird: {
    id: "bird",
    name: { en: "Bird", fil: "Ibon" },
    emoji: "🐦",
    classification: { en: "Bird (Aves)", fil: "Ibon (May Balahibo at Pakpak)" },
    habitat: { en: "Forests, Trees & Open Skies", fil: "Kagubatan at Kalangitan" },
    habitatTheme: "sky",
    diet: { en: "Omnivore (Seeds, fruits, insects)", fil: "Omniboro (Buto, prutas, insekto)" },
    dietType: "Omnivore",
    characteristics: {
      en: "Lightweight hollow bones, aerodynamic wings, feathers, and a beak. Wing shapes create lift as air flows faster over the top!",
      fil: "Magaang buto na may hangin sa loob, balahibo, at pakpak na nagbibigay ng lift sa paglipad.",
    },
    funFact: {
      en: "The Philippine Eagle is one of the largest and rarest forest birds in the world!",
      fil: "Ang Agila ng Pilipinas ay isa sa pinakamalaking ibon sa buong mundo!",
    },
    animationStyle: "fly",
    foodChain: ["☀️ Sun", "🌳 Fruit Tree", "🐛 Caterpillar", "🐦 Bird"],
  },
  fish: {
    id: "fish",
    name: { en: "Fish", fil: "Isda" },
    emoji: "🐠",
    classification: { en: "Fish (Aquatic Vertebrate)", fil: "Isda (May Kaliskis at Hasang)" },
    habitat: { en: "Coral Reefs, Rivers & Oceans", fil: "Mga Korales, Ilog, at Karagatan" },
    habitatTheme: "underwater",
    diet: { en: "Omnivore (Algae, plankton, tiny shrimp)", fil: "Omniboro (Lumot at maliliit na lamang-dagat)" },
    dietType: "Omnivore",
    characteristics: {
      en: "Breathes underwater using gills, steers with streamlined fins, and stays protected by slippery scales.",
      fil: "Humihinga sa ilalim ng tubig gamit ang hasang at lumalangoy gamit ang palikpik.",
    },
    funFact: {
      en: "Many fish have a swim bladder—an internal air sac that helps them float at any depth without sinking!",
      fil: "May swim bladder ang mga isda na tumutulong upang hindi sila lumubog!",
    },
    animationStyle: "swim",
    foodChain: ["☀️ Sun", "🌿 Seaweed & Plankton", "🐠 Reef Fish", "🦈 Bigger Fish"],
  },
  butterfly: {
    id: "butterfly",
    name: { en: "Butterfly", fil: "Paru-paro" },
    emoji: "🦋",
    classification: { en: "Insect (Arthropod)", fil: "Insekto (May 6 na paa at pakpak)" },
    habitat: { en: "Sunny Flower Gardens & Meadows", fil: "Mga Hardin ng Bulaklak" },
    habitatTheme: "meadow",
    diet: { en: "Herbivore (Flower nectar)", fil: "Herbiboro (Nektar ng bulaklak)" },
    dietType: "Herbivore",
    characteristics: {
      en: "Four colorful scale-covered wings, six legs, antennae, and a curled sipping tube called a proboscis.",
      fil: "May makukulay na pakpak, anim na paa, at proboscis para sumipsip ng nektar.",
    },
    funFact: {
      en: "Butterflies actually taste sweet flowers using special sensors on their FEET!",
      fil: "Nalalasahan ng paru-paro ang bulaklak gamit ang kanilang mga PAA!",
    },
    animationStyle: "flutter",
    foodChain: ["☀️ Sun", "🌸 Nectar Flower", "🦋 Butterfly", "🐸 Frog"],
    lifeCycle: [
      {
        stage: "1. Egg",
        stageFil: "1. Itlog",
        emoji: "🥚",
        description: {
          en: "Tiny pearl-like egg laid safely on the underside of a fresh leaf.",
          fil: "Maliit na itlog na inilalagay sa ilalim ng dahon.",
        },
      },
      {
        stage: "2. Caterpillar (Larva)",
        stageFil: "2. Uod (Larva)",
        emoji: "🐛",
        description: {
          en: "Hungry caterpillar munches leaves non-stop to grow fast!",
          fil: "Matakaw na uod na kumakain ng dahon upang lumaki.",
        },
      },
      {
        stage: "3. Chrysalis (Pupa)",
        stageFil: "3. Bahay-uod (Pupa)",
        emoji: "🫘",
        description: {
          en: "Inside a protective shell, its body reorganizes through metamorphosis.",
          fil: "Sa loob ng pupa nagaganap ang pagbabago ng anyo.",
        },
      },
      {
        stage: "4. Adult Butterfly",
        stageFil: "4. Paru-paro",
        emoji: "🦋",
        description: {
          en: "Emerges with dazzling wings ready to pollinate flowers!",
          fil: "Lumabas na may magagandang pakpak upang maglipat ng pollen!",
        },
      },
    ],
  },
  frog: {
    id: "frog",
    name: { en: "Frog", fil: "Palaka" },
    emoji: "🐸",
    classification: { en: "Amphibian", fil: "Ampibyan (Tubig at Lupa)" },
    habitat: { en: "Freshwater Ponds & Wetlands", fil: "Mga Lawa, Sapa, at Basang Lupa" },
    habitatTheme: "pond",
    diet: { en: "Carnivore (Flies, mosquitoes, beetles)", fil: "Karniboro (Lamok, langaw, insekto)" },
    dietType: "Carnivore",
    characteristics: {
      en: "Moist breathable skin, webbed swimming feet, and springy hind legs for giant leaps.",
      fil: "May mamasa-masang balat, paang panglangoy, at malakas na hita sa pagtalon.",
    },
    funFact: {
      en: "Frogs don't drink water with their mouths—they absorb moisture straight through their skin!",
      fil: "Hindi umiinom sa bibig ang palaka—sinisipsip nila ang tubig sa kanilang balat!",
    },
    animationStyle: "hop",
    foodChain: ["☀️ Sun", "🌿 Pond Plants", "🦟 Mosquito", "🐸 Frog"],
    lifeCycle: [
      {
        stage: "1. Eggs",
        stageFil: "1. Mga Itlog",
        emoji: "🫧",
        description: {
          en: "Clusters of jelly-coated frogspawn float safely in calm pond water.",
          fil: "Kumpol ng malalambot na itlog sa tahimik na tubig.",
        },
      },
      {
        stage: "2. Tadpole",
        stageFil: "2. Butete",
        emoji: "🐟",
        description: {
          en: "Hatches with gills and a swimming tail just like a tiny fish!",
          fil: "May hasang at buntot na panglangoy tulad ng maliit na isda.",
        },
      },
      {
        stage: "3. Froglet",
        stageFil: "3. Batang Palaka",
        emoji: "🦎",
        description: {
          en: "Grows front and back legs while lungs develop and tail shrinks.",
          fil: "Tinutubuan ng mga paa habang lumiliit ang buntot.",
        },
      },
      {
        stage: "4. Adult Frog",
        stageFil: "4. Malaking Palaka",
        emoji: "🐸",
        description: {
          en: "Lives on both land and water, helping keep insect populations balanced!",
          fil: "Nabubuhay sa tubig at lupa at kumakain ng mga lamok!",
        },
      },
    ],
  },
  cat: {
    id: "cat",
    name: { en: "Cat", fil: "Pusa" },
    emoji: "🐱",
    classification: { en: "Mammal (Domesticated Feline)", fil: "Mamalya" },
    habitat: { en: "Homes, Farms & Neighborhoods", fil: "Tahanan at Pamayanan" },
    habitatTheme: "home",
    diet: { en: "Carnivore (Fish, meat)", fil: "Karniboro (Isda at karne)" },
    dietType: "Carnivore",
    characteristics: {
      en: "Flexible spine, sensitive whiskers for measuring tight spaces, and excellent night vision.",
      fil: "May malambot na gulugod, bigote na panukat ng espasyo, at malinaw na mata sa dilim.",
    },
    funFact: {
      en: "A cat's purr vibrates at healing frequencies between 25 and 150 Hertz!",
      fil: "Ang pag-ungol ng pusa ay nakakagaan din ng pakiramdam ng mga tao!",
    },
    animationStyle: "stretch",
    foodChain: ["☀️ Sun", "🌾 Grain", "🐭 Mouse", "🐱 Cat"],
  },
  elephant: {
    id: "elephant",
    name: { en: "Elephant", fil: "Elepante" },
    emoji: "🐘",
    classification: { en: "Mammal (Largest Land Animal)", fil: "Mamalya (Pinakamalaki sa Lupa)" },
    habitat: { en: "Grasslands & Tropical Forests", fil: "Damuhan at Kagubatan" },
    habitatTheme: "savannah",
    diet: { en: "Herbivore (Leaves, bark, fruits)", fil: "Herbiboro (Dahon at prutas)" },
    dietType: "Herbivore",
    characteristics: {
      en: "A muscular trunk with over 40,000 muscles for breathing, drinking, and hugging, plus big cooling ears!",
      fil: "May mahabang nguso na may 40,000 kalamnan at malalaking tainga na pampalamig.",
    },
    funFact: {
      en: "Elephants can recognize themselves in a mirror and remember friends for decades!",
      fil: "Nakikilala ng elepante ang sarili sa salamin at hindi nakakalimot ng mga kaibigan!",
    },
    animationStyle: "stomp",
    foodChain: ["☀️ Sun", "🌳 Acacia Tree", "🐘 Elephant"],
  },
  turtle: {
    id: "turtle",
    name: { en: "Sea Turtle", fil: "Pawikan (Pagong sa Dagat)" },
    emoji: "🐢",
    classification: { en: "Reptile", fil: "Reptilya (May Matigas na Bahay)" },
    habitat: { en: "Tropical Oceans & Sandy Beaches", fil: "Karagatan at Mabuhanging Dalampasigan" },
    habitatTheme: "ocean",
    diet: { en: "Omnivore (Seagrass, jellyfish, sponges)", fil: "Omniboro (Damong-dagat at dikya)" },
    dietType: "Omnivore",
    characteristics: {
      en: "Streamlined protective shell and paddle-like flippers built for gliding thousands of miles across oceans.",
      fil: "May matigas na talukab at mga palikpik para sa mahabang paglangoy sa karagatan.",
    },
    funFact: {
      en: "Female Pawikan sea turtles travel thousands of miles back to the exact beach where they hatched to lay eggs!",
      fil: "Ang mga Pawikan sa Pilipinas ay bumabalik sa mismong dalampasigan kung saan sila napisa!",
    },
    animationStyle: "glide",
    foodChain: ["☀️ Sun", "🌿 Seagrass", "🐢 Sea Turtle"],
  },
};

export const ANIMAL_IDS = Object.keys(ANIMAL_PROFILES) as Array<keyof typeof ANIMAL_PROFILES>;
