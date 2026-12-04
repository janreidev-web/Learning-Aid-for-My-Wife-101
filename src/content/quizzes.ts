import type { QuizQuestion } from "./schemas";

export const QUIZ_BANK: QuizQuestion[] = [
  // Anatomy
  {
    id: "q-anat-1",
    moduleId: "anatomy",
    competencyCode: "S4LT-IIa-b-1",
    gradeMin: 1,
    gradeMax: 6,
    difficulty: "easy",
    prompt: {
      en: "Which muscular organ pumps oxygen-rich blood through your entire body?",
      fil: "Aling organo ang nagbobomba ng dugo sa buong katawan?",
    },
    options: [
      { en: "Heart", fil: "Puso" },
      { en: "Stomach", fil: "Tiyan" },
      { en: "Nose", fil: "Ilong" },
      { en: "Elbow", fil: "Siko" },
    ],
    correctIndex: 0,
    hint: {
      en: "Place your hand slightly left of center on your chest and feel it beat!",
      fil: "Ilagay ang kamay sa kaliwang gitna ng dibdib at damhin ang tibok!",
    },
    explanation: {
      en: "Your heart is a strong muscle pump in the Circulatory System that sends blood everywhere.",
      fil: "Ang puso ay bahagi ng Circulatory System na nagbobomba ng dugo araw at gabi.",
    },
  },
  {
    id: "q-anat-2",
    moduleId: "anatomy",
    competencyCode: "S3LT-IIa-b-1",
    gradeMin: 1,
    gradeMax: 6,
    difficulty: "standard",
    prompt: {
      en: "Why are muscles in your upper arm paired (bicep and tricep) around the elbow joint?",
      fil: "Bakit magkatuwang ang dalawang kalamnan (bicep at tricep) sa siko?",
    },
    options: [
      { en: "Because muscles can only pull, not push", fil: "Dahil humihila lamang ang kalamnan at hindi tumutulak" },
      { en: "To store swallowed food", fil: "Upang mag-imbak ng pagkain" },
      { en: "To filter dust out of air", fil: "Upang sumala ng alikabok" },
      { en: "To pump water into fingers", fil: "Upang maglagay ng tubig sa daliri" },
    ],
    correctIndex: 0,
    hint: {
      en: "Think about what happens when you bend vs straighten your elbow!",
      fil: "Isipin kung ano ang humihila kapag binabaluktot at iniuunat ang braso!",
    },
    explanation: {
      en: "One muscle contracts (pulls) to bend the joint, and its partner pulls the opposite way to straighten it!",
      fil: "Isang kalamnan ang humihila upang yumuko at ang kapareha nito ang humihila upang umunat!",
    },
  },
  {
    id: "q-anat-3",
    moduleId: "anatomy",
    competencyCode: "S6LT-IIa-b-1",
    gradeMin: 3,
    gradeMax: 6,
    difficulty: "challenge",
    prompt: {
      en: "Which region of the brain tucked right behind your temple helps process sounds and memories?",
      fil: "Aling bahagi ng utak sa likod ng sintido ang tumutulong sa pandinig at alaala?",
    },
    options: [
      { en: "Temporal lobe", fil: "Temporal lobe" },
      { en: "Digestive lobe", fil: "Digestive lobe" },
      { en: "Ribcage", fil: "Tadyang" },
      { en: "Phalanges", fil: "Buto ng daliri" },
    ],
    correctIndex: 0,
    hint: {
      en: "Its name sounds just like the 'temple' side of your forehead!",
      fil: "Katunog ng pangalan nito ang salitang 'temple'!",
    },
    explanation: {
      en: "The temporal lobe lies beneath the temple bone and decodes speech, music, and memories.",
      fil: "Ang temporal lobe ay nasa ilalim ng sintido at nagpoproseso ng tunog at alaala.",
    },
  },

  // Math
  {
    id: "q-math-1",
    moduleId: "math",
    competencyCode: "M1NS-IIa-23",
    gradeMin: 1,
    gradeMax: 4,
    difficulty: "easy",
    prompt: {
      en: "If you have 5 virtual apples and add 3 more apples, how many apples do you have in total?",
      fil: "Kung mayroon kang 5 mansanas at dinagdagan ng 3 pa, ilan lahat?",
    },
    options: [
      { en: "7", fil: "7" },
      { en: "8", fil: "8" },
      { en: "9", fil: "9" },
      { en: "2", fil: "2" },
    ],
    correctIndex: 1,
    hint: {
      en: "Count up 3 steps starting from 5: 6, 7, ...!",
      fil: "Magbilang ng 3 hakbang mula 5: 6, 7, ...!",
    },
    explanation: {
      en: "Putting 5 apples together with 3 apples gives 5 + 3 = 8 apples.",
      fil: "Ang pagsasama ng 5 at 3 ay nagbibigay ng 8 mansanas.",
    },
  },
  {
    id: "q-math-2",
    moduleId: "math",
    competencyCode: "M3NS-IIIa-63",
    gradeMin: 2,
    gradeMax: 6,
    difficulty: "standard",
    prompt: {
      en: "A pizza is cut into 4 equal slices and you eat 1 slice. What fraction did you eat?",
      fil: "Hinati ang pizza sa 4 na pantay na bahagi at kumain ka ng 1. Anong praksyon ito?",
    },
    options: [
      { en: "1/2", fil: "1/2" },
      { en: "1/4", fil: "1/4" },
      { en: "3/4", fil: "3/4" },
      { en: "4/1", fil: "4/1" },
    ],
    correctIndex: 1,
    hint: {
      en: "Put slices eaten on top (numerator) and total equal slices on the bottom (denominator).",
      fil: "Ilagay ang kinain sa itaas at kabuuang hati sa ibaba.",
    },
    explanation: {
      en: "1 slice out of 4 equal slices equals one quarter (1/4)!",
      fil: "Ang 1 hiwa sa 4 na pantay na bahagi ay 1/4!",
    },
  },
  {
    id: "q-math-3",
    moduleId: "math",
    competencyCode: "M3GE-IIIe-11",
    gradeMin: 2,
    gradeMax: 6,
    difficulty: "challenge",
    prompt: {
      en: "How many degrees do all three inside angles of ANY triangle always add up to?",
      fil: "Ilan ang kabuuang sukat (degrees) ng tatlong sulok ng kahit anong tatsulok?",
    },
    options: [
      { en: "90°", fil: "90°" },
      { en: "180°", fil: "180°" },
      { en: "270°", fil: "270°" },
      { en: "360°", fil: "360°" },
    ],
    correctIndex: 1,
    hint: {
      en: "Try drawing a triangle in Geometry mode and look at the angle sum!",
      fil: "Subukan gumuhit ng tatsulok sa Geometry mode at pagsamahin ang 3 sulok!",
    },
    explanation: {
      en: "No matter how wide or tall a triangle is, its three internal angles always total 180°!",
      fil: "Kahit anong laki ng tatsulok, laging 180° ang kabuuan ng tatlong sulok nito!",
    },
  },

  // Geography
  {
    id: "q-geo-1",
    moduleId: "geography",
    competencyCode: "AP4AAB-Ia-1",
    gradeMin: 2,
    gradeMax: 6,
    difficulty: "easy",
    prompt: {
      en: "Which giant ocean lies directly to the east of the Philippines?",
      fil: "Aling malaking karagatan ang matatagpuan sa silangan ng Pilipinas?",
    },
    options: [
      { en: "Pacific Ocean", fil: "Karagatang Pasipiko" },
      { en: "Atlantic Ocean", fil: "Karagatang Atlantiko" },
      { en: "Arctic Ocean", fil: "Karagatang Artiko" },
      { en: "Indian Ocean", fil: "Karagatang Indiyano" },
    ],
    correctIndex: 0,
    hint: {
      en: "It is also Earth's largest and deepest ocean!",
      fil: "Ito rin ang pinakamalaking karagatan sa buong daigdig!",
    },
    explanation: {
      en: "The Philippines sits along the western rim of the Pacific Ocean.",
      fil: "Ang Pilipinas ay nakaharap sa Karagatang Pasipiko sa gawing silangan.",
    },
  },
  {
    id: "q-geo-2",
    moduleId: "geography",
    competencyCode: "S6ES-IVa-1",
    gradeMin: 3,
    gradeMax: 6,
    difficulty: "standard",
    prompt: {
      en: "What do we call molten rock BEFORE it erupts out of a volcano onto the surface?",
      fil: "Ano ang tawag sa tunaw na bato sa ilalim ng lupa BAGO ito pumutok sa bulkan?",
    },
    options: [
      { en: "Magma", fil: "Magma" },
      { en: "Granite", fil: "Granite" },
      { en: "Glacier", fil: "Yelo" },
      { en: "Sandstone", fil: "Buhangin" },
    ],
    correctIndex: 0,
    hint: {
      en: "Once it reaches the surface outside the crater, it becomes 'lava'. Inside underground, it starts with 'M'!",
      fil: "Kapag nasa labas na ay 'lava', ngunit sa ilalim ay nagsisimula sa 'M'!",
    },
    explanation: {
      en: "Molten rock underground is magma; once it erupts out onto Earth's surface, scientists call it lava.",
      fil: "Magma ito habang nasa ilalim ng lupa, at nagiging lava kapag lumabas na sa bunganga ng bulkan.",
    },
  },

  // Animals
  {
    id: "q-anim-1",
    moduleId: "animals",
    competencyCode: "S4LT-IIg-h-13",
    gradeMin: 1,
    gradeMax: 6,
    difficulty: "easy",
    prompt: {
      en: "What is the baby swimming stage of a frog—before it grows legs and hops onto land?",
      fil: "Ano ang tawag sa batang palaka na lumalangoy sa tubig bago tubuan ng mga paa?",
    },
    options: [
      { en: "Tadpole", fil: "Butete (Tadpole)" },
      { en: "Caterpillar", fil: "Uod" },
      { en: "Chrysalis", fil: "Bahay-uod" },
      { en: "Cub", fil: "Batang leon" },
    ],
    correctIndex: 0,
    hint: {
      en: "It breathes with gills and has a wiggly swimming tail!",
      fil: "May hasang ito at buntot na panglangoy sa tubig!",
    },
    explanation: {
      en: "Frogs hatch as tadpoles in water, grow legs as froglets, and transform into adult amphibians!",
      fil: "Ang mga palaka ay nagsisimula bilang butete sa tubig bago maging ganap na palaka!",
    },
  },
  {
    id: "q-anim-2",
    moduleId: "animals",
    competencyCode: "S3LT-IIc-d-3",
    gradeMin: 2,
    gradeMax: 6,
    difficulty: "standard",
    prompt: {
      en: "Which animal is an INSECT that undergoes complete metamorphosis inside a chrysalis?",
      fil: "Aling hayop ang isang INSEKTO na nagbabago ng anyo sa loob ng chrysalis?",
    },
    options: [
      { en: "Butterfly", fil: "Paru-paro" },
      { en: "Sea Turtle", fil: "Pawikan" },
      { en: "Fish", fil: "Isda" },
      { en: "Lion", fil: "Leon" },
    ],
    correctIndex: 0,
    hint: {
      en: "Before flying to sip flower nectar, it starts as a leaf-munching caterpillar!",
      fil: "Nagsisimula ito bilang uod na kumakain ng dahon!",
    },
    explanation: {
      en: "Butterflies go through 4 stages: Egg → Caterpillar → Chrysalis → Adult Butterfly!",
      fil: "Dumadaan ang paru-paro sa 4 na yugto: Itlog → Uod → Pupa → Paru-paro!",
    },
  },

  // Physics
  {
    id: "q-phys-1",
    moduleId: "physics",
    competencyCode: "S4FE-IIIa-1",
    gradeMin: 1,
    gradeMax: 6,
    difficulty: "easy",
    prompt: {
      en: "What happens when two North poles of bar magnets face each other closely?",
      fil: "Ano ang mangyayari kapag magkatapat ang dalawang North pole ng magnet?",
    },
    options: [
      { en: "They repel (push apart)", fil: "Nagtutulakan sila palayo" },
      { en: "They attract strongly", fil: "Naghihilaan sila palapit" },
      { en: "They turn into liquid", fil: "Nagiging likido sila" },
      { en: "They lose gravity", fil: "Nawawalan ng grabidad" },
    ],
    correctIndex: 0,
    hint: {
      en: "Like poles push away, opposite poles pull together!",
      fil: "Magkatulad na dulo ay nagtutulakan, magkaiba ay naghihilaan!",
    },
    explanation: {
      en: "Like magnetic poles (N-N or S-S) always repel, while opposite poles (N-S) attract!",
      fil: "Magkatulad na pole ay nagtutulakan (repel), habang magkaiba ay nagdidikit (attract)!",
    },
  },
  {
    id: "q-phys-2",
    moduleId: "physics",
    competencyCode: "S6ES-IVe-5",
    gradeMin: 2,
    gradeMax: 6,
    difficulty: "standard",
    prompt: {
      en: "Why do we experience Day and Night on Earth every 24 hours?",
      fil: "Bakit nagkakaroon ng Araw at Gabi sa Daigdig tuwing 24 oras?",
    },
    options: [
      { en: "Earth spins (rotates) on its axis as sunlight shines on one half", fil: "Umiikot ang Daigdig sa sarili nitong axis habang nakatapat sa Araw ang kalahati" },
      { en: "The Sun turns off at bedtime", fil: "Namamatay ang Araw tuwing gabi" },
      { en: "The Moon blocks the whole Sun every night", fil: "Tinatakpan ng Buwan ang Araw gabi-gabi" },
      { en: "Clouds cover the entire planet", fil: "Tinatakpan ng ulap ang buong planeta" },
    ],
    correctIndex: 0,
    hint: {
      en: "Spin the Earth in our Day & Night simulation and watch the illuminated side!",
      fil: "Ikutin ang Daigdig sa simulation at tingnan kung aling bahagi ang naiilawan!",
    },
    explanation: {
      en: "One side of Earth faces the Sun (Day) while the opposite side faces away into shadow (Night) as Earth rotates!",
      fil: "Habang umiikot ang Daigdig, ang bahaging nakaharap sa Araw ay maliwanag (araw) at ang kabila ay madilim (gabi)!",
    },
  },

  // Arts
  {
    id: "q-arts-1",
    moduleId: "arts",
    competencyCode: "A2EL-Ia",
    gradeMin: 1,
    gradeMax: 6,
    difficulty: "easy",
    prompt: {
      en: "If you mix RED light and GREEN light together on a dark stage, what glowing color appears?",
      fil: "Kapag pinagsama ang PULANG ilaw at BERDENG ilaw, anong kulay ang nabubuo?",
    },
    options: [
      { en: "Yellow", fil: "Dilaw" },
      { en: "Brown", fil: "Kayumanggi" },
      { en: "Black", fil: "Itim" },
      { en: "Navy", fil: "Madilim na Asul" },
    ],
    correctIndex: 0,
    hint: {
      en: "Remember light adds energy together (RGB additive mixing)!",
      fil: "Nagdadagdag ng liwanag ang kulay ng ilaw (RGB)!",
    },
    explanation: {
      en: "In additive light mixing, Red + Green = Yellow, and Red + Green + Blue = Bright White!",
      fil: "Sa paghahalo ng ilaw, ang Pula + Berde ay nagiging Dilaw!",
    },
  },

  // Puzzles
  {
    id: "q-puz-1",
    moduleId: "puzzles",
    competencyCode: "M2AL-IIIj-3",
    gradeMin: 1,
    gradeMax: 6,
    difficulty: "easy",
    prompt: {
      en: "Look at the number pattern: 2, 4, 6, 8, __. What number comes next?",
      fil: "Tingnan ang pattern: 2, 4, 6, 8, __. Ano ang susunod na numero?",
    },
    options: [
      { en: "9", fil: "9" },
      { en: "10", fil: "10" },
      { en: "12", fil: "12" },
      { en: "14", fil: "14" },
    ],
    correctIndex: 1,
    hint: {
      en: "Each jump adds 2 more!",
      fil: "Bawat hakbang ay nadadagdagan ng 2!",
    },
    explanation: {
      en: "Counting forward by 2s: 8 + 2 = 10!",
      fil: "Pagbilang nang tig-dadalawa: 8 + 2 = 10!",
    },
  },
];
