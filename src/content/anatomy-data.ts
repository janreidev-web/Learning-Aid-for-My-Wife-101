import type { BilingualText } from "./schemas";

export type BodySystemId =
  | "all"
  | "skeletal"
  | "muscular"
  | "circulatory"
  | "respiratory"
  | "digestive"
  | "nervous";

export interface BodySystemMeta {
  id: BodySystemId;
  name: BilingualText;
  color: string;
  summary: BilingualText;
}

export const BODY_SYSTEMS: BodySystemMeta[] = [
  {
    id: "all",
    name: { en: "All Layers", fil: "Lahat ng Sistema" },
    color: "#6366F1",
    summary: {
      en: "Point anywhere on your body or tap an organ to inspect how it works!",
      fil: "Ituro ang bahagi ng katawan o pindutin ang parte ng katawan upang makita ang tungkulin nito!",
    },
  },
  {
    id: "skeletal",
    name: { en: "Skeletal", fil: "Kalansay" },
    color: "#E2E8F0",
    summary: {
      en: "206 bones give your body structure, protect vital organs, and help you move.",
      fil: "Ang 206 na buto ay nagbibigay ng hugis at proteksyon sa mga organo.",
    },
  },
  {
    id: "muscular",
    name: { en: "Muscular", fil: "Kalamnan" },
    color: "#FB7185",
    summary: {
      en: "Over 600 muscles pull on bones like elastic bands so you can walk, smile, and lift!",
      fil: "Mahigit 600 kalamnan ang humihila sa mga buto upang tayo ay makagalaw.",
    },
  },
  {
    id: "circulatory",
    name: { en: "Circulatory", fil: "Sirkulasyon" },
    color: "#EF4444",
    summary: {
      en: "Your heart pumps blood through arteries and veins to deliver oxygen everywhere.",
      fil: "Ang puso ay nagbobomba ng dugo upang maghatid ng oxygen sa buong katawan.",
    },
  },
  {
    id: "respiratory",
    name: { en: "Respiratory", fil: "Paghinga" },
    color: "#38BDF8",
    summary: {
      en: "Nose, windpipe, and lungs pull in fresh oxygen and breathe out carbon dioxide.",
      fil: "Ang ilong at baga ang humihigop ng sariwang hangin at naglalabas ng carbon dioxide.",
    },
  },
  {
    id: "digestive",
    name: { en: "Digestive", fil: "Pagtunaw" },
    color: "#F59E0B",
    summary: {
      en: "Mouth, esophagus, stomach, and intestines turn food into fuel for energy and growth.",
      fil: "Ang bibig, tiyan, at bituka ang nagtutunaw ng pagkain para maging lakas.",
    },
  },
  {
    id: "nervous",
    name: { en: "Nervous", fil: "Nervous System" },
    color: "#A855F7",
    summary: {
      en: "Your brain, spinal cord, and nerves send lightning-fast signals all around your body.",
      fil: "Ang utak at mga ugat ay nagpapadala ng mabilis na mensahe sa buong katawan.",
    },
  },
];

export interface AnatomyOrganInfo {
  id:
  | "temple"
  | "nose"
  | "mouth"
  | "heart"
  | "lungs"
  | "stomach"
  | "elbow"
  | "hand"
  | "spine";
  name: BilingualText;
  system: BodySystemId;
  definition: BilingualText;
  functionSimple: BilingualText;
  functionDetailed: BilingualText;
  funFact: BilingualText;
  gestureHint: BilingualText;
  challengePrompt: BilingualText;
  color: string;
}

export const ANATOMY_ORGANS: AnatomyOrganInfo[] = [
  {
    id: "temple",
    name: { en: "Temple & Temporal Brain", fil: "Sintido at Utak (Temporal)" },
    system: "nervous",
    definition: {
      en: "The soft side area of your forehead protecting the temporal lobe of your brain.",
      fil: "Ang bahagi sa gilid ng noo na nagpoprotekta sa temporal lobe ng utak.",
    },
    functionSimple: {
      en: "Helps your brain understand sounds, speech, and remember happy memories!",
      fil: "Tumutulong sa utak na makarinig, makaunawa ng salita, at makaalala!",
    },
    functionDetailed: {
      en: "Located beneath the temple bone, the temporal lobe processes auditory signals from your ears, decodes language, and stores long-term memories.",
      fil: "Sa ilalim ng sintido matatagpuan ang temporal lobe na nagpoproseso ng tunog, wika, at pangmatagalang alaala.",
    },
    funFact: {
      en: "Your brain generates enough tiny electrical signals to power a dim LED light!",
      fil: "Ang utak mo ay lumilikha ng sapat na kuryente para makapagpailaw ng maliit na bombilya!",
    },
    gestureHint: {
      en: "Touch near your temple / side of forehead",
      fil: "Ituro ang iyong sintido sa gilid ng noo",
    },
    challengePrompt: {
      en: "Show me where the temporal region of your BRAIN helps you hear and remember!",
      fil: "Ituro kung saan tinutulungan ng UTAK sa sintido ang pandinig at alaala!",
    },
    color: "#A855F7",
  },
  {
    id: "nose",
    name: { en: "Nose & Nasal Cavity", fil: "Ilong (Sistema ng Paghinga)" },
    system: "respiratory",
    definition: {
      en: "The main air doorway of the respiratory system that warms, moistens, and filters air.",
      fil: "Pangunahing pasukan ng hangin na sumasala ng alikabok bago pumasok sa baga.",
    },
    functionSimple: {
      en: "Lets you smell yummy food and cleans dust out of the air before it reaches your lungs!",
      fil: "Nakakaamoy ng pagkain at nagsasala ng alikabok bago pumasok sa baga!",
    },
    functionDetailed: {
      en: "Tiny nasal hairs and mucus trap dust and germs while warming incoming oxygen on its way down the trachea into the lungs.",
      fil: "Ang maliliit na buhok sa ilong ay humaharang sa alikabok habang pinapainit ang hangin papuntang baga.",
    },
    funFact: {
      en: "Your nose can remember and recognize more than 50,000 different scents!",
      fil: "Kaya ng ilong mong makakilala ng mahigit 50,000 iba't ibang amoy!",
    },
    gestureHint: {
      en: "Point to the tip of your nose",
      fil: "Ituro ang dulo ng iyong ilong",
    },
    challengePrompt: {
      en: "Point to the organ that FILTERS dust and lets you smell flowers!",
      fil: "Ituro ang bahagi ng katawan na SUMASALA ng hangin at nakakaamoy!",
    },
    color: "#38BDF8",
  },
  {
    id: "heart",
    name: { en: "Heart (Circulatory Pump)", fil: "Puso (Sirkulasyon ng Dugo)" },
    system: "circulatory",
    definition: {
      en: "A tireless fist-sized muscular pump positioned slightly left of the center of your chest.",
      fil: "Malakas na kalamnan sa dibdib na sinlaki ng kamao na nagbobomba ng dugo.",
    },
    functionSimple: {
      en: "Beats non-stop day and night to push oxygen and nutrients through blood to every cell!",
      fil: "Tumitibok araw at gabi upang magpadala ng dugo at sustansya sa buong katawan!",
    },
    functionDetailed: {
      en: "Four chambers (two atria, two ventricles) coordinate rhythmic contractions: pumping oxygen-poor blood to the lungs and oxygen-rich blood to the body.",
      fil: "May apat na silid ang puso na sabay-sabay na nagdadala ng dugo sa baga at sa buong katawan.",
    },
    funFact: {
      en: "Your heart beats around 100,000 times every single day—even while you sleep!",
      fil: "Tumitibok ang puso mo ng halos 100,000 beses araw-araw kahit habang natutulog ka!",
    },
    gestureHint: {
      en: "Point to the center-left of your chest",
      fil: "Ituro ang kaliwang gitna ng iyong dibdib",
    },
    challengePrompt: {
      en: "Point to the muscle that PUMPS blood around your entire body!",
      fil: "Ituro ang organo na NAGBOBOMBA ng dugo sa buong katawan!",
    },
    color: "#EF4444",
  },
  {
    id: "lungs",
    name: { en: "Lungs (Breathing Pair)", fil: "Mga Baga (Paghinga)" },
    system: "respiratory",
    definition: {
      en: "Two spongy, elastic organs inside your ribcage that inflate and deflate as you breathe.",
      fil: "Dalawang malambot na organo sa loob ng tadyang na lumalaki kapag humihinga.",
    },
    functionSimple: {
      en: "Fill up like balloons with fresh oxygen and send waste air back out!",
      fil: "Napupuno ng sariwang hangin na parang lobo at naglalabas ng hangin palabas!",
    },
    functionDetailed: {
      en: "Millions of microscopic air sacs (alveoli) exchange oxygen into red blood cells and remove carbon dioxide waste from the bloodstream.",
      fil: "Milyon-milyong alveoli sa baga ang nagpapalitan ng oxygen at carbon dioxide sa dugo.",
    },
    funFact: {
      en: "Your left lung is slightly smaller than your right lung to leave cozy space for your heart!",
      fil: "Mas maliit nang kaunti ang kaliwang baga upang magbigay-puwang sa puso!",
    },
    gestureHint: {
      en: "Point to your upper right or left chest",
      fil: "Ituro ang itaas na gilid ng iyong dibdib",
    },
    challengePrompt: {
      en: "Point to the two spongy organs that INFLATE with air inside your ribs!",
      fil: "Ituro ang dalawang organo na napupuno ng HANGIN sa loob ng tadyang!",
    },
    color: "#0EA5E9",
  },
  {
    id: "stomach",
    name: { en: "Stomach & Digestive Tract", fil: "Tiyan (Sistema ng Pagtunaw)" },
    system: "digestive",
    definition: {
      en: "A J-shaped stretchy pouch below your ribs that mixes food with digestive juices.",
      fil: "Supot sa ilalim ng tadyang na naghahalo at tumutunaw sa kinakain natin.",
    },
    functionSimple: {
      en: "Churns your breakfast and lunch into tiny nutrients that power your play and learning!",
      fil: "Ginagawang enerhiya at sustansya ang pagkain upang lumakas ka!",
    },
    functionDetailed: {
      en: "Strong smooth muscles churn chewed food with gastric acid and enzymes into chyme before passing it into the small intestine for nutrient absorption.",
      fil: "Hinahalo ng kalamnan ng tiyan at digestive enzymes ang pagkain bago ito sipsipin ng maliit na bituka.",
    },
    funFact: {
      en: "Your stomach lining replaces itself with fresh cells every few days so acid doesn't hurt it!",
      fil: "Pinapalitan ng tiyan ang panloob na balat nito kada ilang araw bilang proteksyon!",
    },
    gestureHint: {
      en: "Point or touch your stomach / belly area",
      fil: "Ituro o hawakan ang tapat ng iyong tiyan",
    },
    challengePrompt: {
      en: "Point to where FOOD gets churned and broken down for energy!",
      fil: "Ituro kung saan TINUTUNAW ang pagkain upang maging enerhiya!",
    },
    color: "#F59E0B",
  },
  {
    id: "elbow",
    name: { en: "Elbow Hinge Joint & Bicep", fil: "Siko (Kasukasuan at Kalamnan)" },
    system: "muscular",
    definition: {
      en: "A hinge joint where three arm bones meet, powered by opposing bicep and tricep muscles.",
      fil: "Kasukasuang parang bisagra ng pinto kung saan nagtatagpo ang mga buto ng braso.",
    },
    functionSimple: {
      en: "Bends like a door hinge when your bicep tightens and straightens when your tricep pulls!",
      fil: "Yumuyuko kapag humihila ang bicep at umuunat kapag gumagana ang tricep!",
    },
    functionDetailed: {
      en: "Humerus, radius, and ulna bones form a synovial hinge joint. Flexing contracts the biceps brachii while relaxing the triceps brachii.",
      fil: "Ang butong humerus, radius, at ulna ay gumagalaw tulad ng bisagra sa pagtutulungan ng kalamnan.",
    },
    funFact: {
      en: "Muscles can only PULL—never push—so they always work in opposing pairs!",
      fil: "Ang mga kalamnan ay humihila lamang at hindi tumutulak kaya magkatuwang sila!",
    },
    gestureHint: {
      en: "Bend your elbow (< 95°) on camera!",
      fil: "Ibaluktot ang iyong siko sa harap ng kamera!",
    },
    challengePrompt: {
      en: "BEND YOUR ELBOW or point to your arm joint to show muscles pulling!",
      fil: "IBALUKTOT ANG SIKO upang ipakita ang paggalaw ng kasukasuan!",
    },
    color: "#FB7185",
  },
  {
    id: "hand",
    name: { en: "Hand Bones & Tendons", fil: "Mga Buto at Litid ng Kamay" },
    system: "skeletal",
    definition: {
      en: "27 intricate bones (carpals, metacarpals, phalanges) moved by forearm tendons.",
      fil: "27 maliliit na buto sa kamay na pinapagalaw ng mga litid tulad ng tali.",
    },
    functionSimple: {
      en: "Lets you pinch, write, wave, and play instruments with incredible precision!",
      fil: "Tumutulong sa pagsusulat, paghawak, at pagkaway nang maayos!",
    },
    functionDetailed: {
      en: "Each finger has three phalanges (thumb has two). Forearm muscles pull long flexor and extensor tendons through the wrist tunnel to curl and extend.",
      fil: "Bawat daliri ay may mga phalanges na hinihila ng mahahabang litid mula sa bisig.",
    },
    funFact: {
      en: "Over a quarter of all bones in your entire body are right inside your two hands!",
      fil: "Higit isang-kapat ng lahat ng buto sa katawan mo ay nasa dalawang kamay!",
    },
    gestureHint: {
      en: "Open and close your hand in front of the camera",
      fil: "Ibuka at isara ang iyong kamay sa kamera",
    },
    challengePrompt: {
      en: "OPEN AND CLOSE your hand to reveal your 27 hand bones and tendons!",
      fil: "IBUKA AT ISARA ang iyong kamay upang makita ang mga buto ng daliri!",
    },
    color: "#10B981",
  },
  {
    id: "spine",
    name: { en: "Spine & Spinal Cord", fil: "Gulugod at Spinal Cord" },
    system: "skeletal",
    definition: {
      en: "A flexible tower of 33 vertebrae shielding the body's main nerve highway.",
      fil: "Haligi ng 33 buto na sumusuporta sa katawan at nagpoprotekta sa spinal cord.",
    },
    functionSimple: {
      en: "Helps you stand tall, twist, and carry messages safely between brain and body!",
      fil: "Tumutulong upang makatayo nang tuwid at maghatid ng mensahe mula sa utak!",
    },
    functionDetailed: {
      en: "Stacked vertebral bones cushion shock with cartilage discs while surrounding the spinal cord—the central bundle of nerves linking brain to limbs.",
      fil: "Ang mga buto ng gulugod ay may cartilage na nagpoprotekta sa pangunahing daanan ng ugat.",
    },
    funFact: {
      en: "You are about 1 cm taller in the morning than at night because your spine discs compress slightly all day!",
      fil: "Mas matangkad ka ng halos 1 sentimetro sa umaga kaysa sa gabi!",
    },
    gestureHint: {
      en: "Point near your collarbone / neck centerline",
      fil: "Ituro ang gitna ng leeg o balikat",
    },
    challengePrompt: {
      en: "Point to the central NECK/SPINE highway connecting your brain to your body!",
      fil: "Ituro ang gitna ng LEEG/GULUGOD na nag-uugnay ng utak sa katawan!",
    },
    color: "#6366F1",
  },
];
