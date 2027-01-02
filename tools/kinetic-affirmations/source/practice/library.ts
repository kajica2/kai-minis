export interface Plan {
  cue: string;
  action: string;
  smaller: string;
}
export interface Practice {
  id: string;
  title: string;
  category: string;
  description: string;
  locale: "en" | "sr-Latn";
  theme: string;
  transition: string;
  still: boolean;
  seed: number;
  soft: string;
  question: string;
  values: string[];
  plan?: Plan;
  phases: { name: string; line: string; words: string[]; seconds: number }[];
}
export const practices: Practice[] = [
  {
    id: "return",
    title: "After a mistake",
    category: "Music practice",
    description: "Practice returning to the music without starting over.",
    locale: "en",
    theme: "Midnight Aurora",
    transition: "Dissolve",
    still: false,
    seed: 3000,
    soft: "A mistake can be one moment in the music.",
    question: "What if I listen for the next beat?",
    values: ["Connection", "Warmth", "Play"],
    plan: {
      cue: "If I miss a note",
      action: "I will listen for the next beat and rejoin.",
      smaller: "Tap one beat.",
    },
    phases: [
      {
        name: "Notice",
        line: "Notice the sound that is still here.",
        words: ["Sound", "Here", "Room", "Listen", "Near", "Now"],
        seconds: 30,
      },
      {
        name: "What matters",
        line: "What do I want to give the listener?",
        words: ["Connection", "Warmth", "Story", "Meaning", "Rhythm", "Care"],
        seconds: 30,
      },
      {
        name: "Try the phrase",
        line: "I can return to the next beat.",
        words: ["Return", "One beat", "Pulse", "Space", "Continue", "Listen"],
        seconds: 30,
      },
      {
        name: "Rehearse",
        line: "Picture missing a note. Where could you come back in?",
        words: ["Next beat", "Next bar", "Cue", "Hear", "Count", "Rejoin"],
        seconds: 30,
      },
      {
        name: "Take it with you",
        line: "If I miss a note, I’ll listen for the next beat and rejoin.",
        words: ["Listen", "Pulse", "Next beat", "Play", "Together", "Return"],
        seconds: 60,
      },
    ],
  },
  {
    id: "draft",
    title: "Starting a draft",
    category: "Creative work",
    description: "Get a rough first line onto the page.",
    locale: "en",
    theme: "Ocean Depths",
    transition: "Rise",
    still: false,
    seed: 3100,
    soft: "A few rough words might be enough for now.",
    question: "What could I try for just one minute?",
    values: ["Curiosity", "Play", "Discovery"],
    plan: {
      cue: "When I open my draft",
      action: "I will write one line before editing.",
      smaller: "Give the draft a working title.",
    },
    phases: [
      {
        name: "Notice",
        line: "Notice the space where the first line could go.",
        words: ["Page", "Space", "Light", "Here", "Edge", "Desk"],
        seconds: 30,
      },
      {
        name: "What matters",
        line: "What am I curious to find out?",
        words: ["Question", "Curiosity", "Explore", "Play", "Wonder", "Idea"],
        seconds: 30,
      },
      {
        name: "Try the phrase",
        line: "I can start with a rough line.",
        words: ["Draft", "Maybe", "First try", "Simple", "Open", "Sketch"],
        seconds: 30,
      },
      {
        name: "Rehearse",
        line: "Imagine wanting to edit the first word. What could wait?",
        words: ["Later", "One line", "Try", "Explore", "Allow", "Continue"],
        seconds: 30,
      },
      {
        name: "Take it with you",
        line: "When I open my draft, I’ll write one line before editing.",
        words: ["Open", "Type", "One line", "Begin", "Today", "Enough"],
        seconds: 60,
      },
    ],
  },
  {
    id: "space",
    title: "Before saying yes",
    category: "Boundaries",
    description: "Find a moment to think before committing.",
    locale: "en",
    theme: "Forest Mist",
    transition: "Dissolve",
    still: false,
    seed: 3200,
    soft: "I can notice how much time I have.",
    question: "How much time do I have?",
    values: ["Honesty", "Time", "Respect"],
    plan: {
      cue: "When someone asks for my time",
      action: "I will check my calendar before answering.",
      smaller: "Ask when they need an answer.",
    },
    phases: [
      {
        name: "Notice",
        line: "Notice the urge to answer straight away.",
        words: ["Time", "Pause", "Here", "Listen", "Choice", "Space"],
        seconds: 30,
      },
      {
        name: "What matters",
        line: "What would be fair to both of us?",
        words: ["Respect", "Care", "Honesty", "Time", "Balance", "Kindness"],
        seconds: 30,
      },
      {
        name: "Try the phrase",
        line: "I can ask for time to decide.",
        words: ["Consider", "Room", "Choice", "Ask", "Decide", "Later"],
        seconds: 30,
      },
      {
        name: "Rehearse",
        line: "Try the words “Let me check and get back to you.”",
        words: ["Check", "Consider", "Answer", "Later", "Clear", "Time"],
        seconds: 30,
      },
      {
        name: "Take it with you",
        line: "When someone asks for my time, I’ll check my calendar before answering.",
        words: ["Calendar", "Check", "Pause", "Reply", "Decide", "Room"],
        seconds: 60,
      },
    ],
  },
  {
    id: "listen",
    title: "A conversation",
    category: "Connection",
    description: "Stay with another person a little longer.",
    locale: "en",
    theme: "Japanese Ink",
    transition: "Glide",
    still: false,
    seed: 3300,
    soft: "I can notice when I start forming a reply.",
    question: "What have I not heard yet?",
    values: ["Respect", "Interest", "Care"],
    plan: {
      cue: "When I want to interrupt",
      action: "I will wait for a pause and ask one question.",
      smaller: "Let the other person finish.",
    },
    phases: [
      {
        name: "Notice",
        line: "Recall a recent, ordinary conversation.",
        words: ["Voice", "Space", "Hear", "Moment", "Sound", "Pause"],
        seconds: 30,
      },
      {
        name: "What matters",
        line: "What would I like the other person to feel?",
        words: ["Respect", "Interest", "Welcome", "Care", "Attention", "Time"],
        seconds: 30,
      },
      {
        name: "Try the phrase",
        line: "I can listen for one more sentence.",
        words: ["Curious", "Hear", "Notice", "Listen", "Wait", "Learn"],
        seconds: 30,
      },
      {
        name: "Rehearse",
        line: "Imagine a reply coming to mind. Can it wait a moment?",
        words: ["Pause", "Allow", "Ask", "Space", "Notice", "Wait"],
        seconds: 30,
      },
      {
        name: "Take it with you",
        line: "When I want to interrupt, I’ll wait for a pause and ask one question.",
        words: ["Wait", "Ask", "Listen", "Time", "Question", "Hear"],
        seconds: 60,
      },
    ],
  },
  {
    id: "evening",
    title: "Leaving work behind",
    category: "Rest",
    description: "Set work down and make room for the evening.",
    locale: "en",
    theme: "Golden Hour",
    transition: "Dissolve",
    still: false,
    seed: 3400,
    soft: "One thing can wait until tomorrow.",
    question: "What could wait until tomorrow?",
    values: ["Rest", "Quiet", "Company"],
    plan: {
      cue: "When I close my work for the day",
      action: "I will leave myself one note for tomorrow.",
      smaller: "Choose one thing that can wait.",
    },
    phases: [
      {
        name: "Notice",
        line: "Look around. What tells you the day is changing?",
        words: ["Light", "Evening", "Sound", "Color", "Room", "Here"],
        seconds: 30,
      },
      {
        name: "What matters",
        line: "What would I like to have room for tonight?",
        words: ["Rest", "Company", "Quiet", "Play", "Space", "Choice"],
        seconds: 30,
      },
      {
        name: "Try the phrase",
        line: "It is possible to stop with a few things unfinished.",
        words: ["Enough", "Pause", "Later", "Ease", "Permission", "Time"],
        seconds: 30,
      },
      {
        name: "Rehearse",
        line: "Picture one unfinished task. What would help you find it tomorrow?",
        words: ["Note", "Place", "Tomorrow", "Return", "Record", "Close"],
        seconds: 30,
      },
      {
        name: "Take it with you",
        line: "When I close my work for the day, I’ll leave myself one note for tomorrow.",
        words: ["Write", "Tomorrow", "Leave", "Close", "Evening", "Rest"],
        seconds: 60,
      },
    ],
  },
  {
    id: "ritam",
    title: "Posle greške",
    category: "Serbian · Latin script",
    description: "Povratak muzici, korak po korak.",
    locale: "sr-Latn",
    theme: "Midnight Aurora",
    transition: "Dissolve",
    still: false,
    seed: 3500,
    soft: "Greška je samo jedan trenutak u muzici.",
    question: "Gde mogu da nastavim?",
    values: ["Povezanost", "Toplina", "Igra"],
    plan: {
      cue: "Ako pogrešim",
      action: "potražiću sledeći otkucaj i nastaviti.",
      smaller: "Otkucaj ritam jednom.",
    },
    phases: [
      {
        name: "Primeti",
        line: "Obrati pažnju na zvuk koji još traje.",
        words: ["Zvuk", "Sada", "Prostor", "Ovde", "Ton", "Sluh"],
        seconds: 30,
      },
      {
        name: "Šta je važno",
        line: "Šta želim da prenesem publici?",
        words: ["Toplina", "Priča", "Smisao", "Ritam", "Bliskost", "Izraz"],
        seconds: 30,
      },
      {
        name: "Isprobaj rečenicu",
        line: "Mogu ponovo da uhvatim ritam.",
        words: ["Povratak", "Puls", "Ritam", "Prostor", "Tok", "Sluh"],
        seconds: 30,
      },
      {
        name: "Zamisli",
        line: "Zamisli da promašiš ton. Gde možeš da se vratiš u muziku?",
        words: ["Otkucaj", "Takt", "Znak", "Slušaj", "Broj", "Nastavi"],
        seconds: 30,
      },
      {
        name: "Ponesi sa sobom",
        line: "Ako pogrešim, potražiću sledeći otkucaj i nastaviti.",
        words: ["Slušaj", "Puls", "Ritam", "Sviraj", "Zajedno", "Povratak"],
        seconds: 60,
      },
    ],
  },
  {
    id: "story",
    title: "What a mistake means",
    category: "Perspective",
    description:
      "Explore the difference between an event and the story you tell about it.",
    locale: "en",
    theme: "Midnight Aurora",
    transition: "Dissolve",
    still: false,
    seed: 3900,
    soft: "I can leave this question open.",
    question: "What else could this moment mean?",
    values: ["Kindness", "Listening", "Learning"],
    phases: [
      {
        name: "Recall a moment",
        line: "Choose an ordinary slip in practice, or stay with a sound in the room.",
        words: ["Here", "Sound", "Room", "Steady", "Now", "Choice"],
        seconds: 60,
      },
      {
        name: "Separate fact from story",
        line: "What happened? What meaning did I give it?",
        words: ["Event", "Story", "Detail", "Moment", "Question", "Pause"],
        seconds: 120,
      },
      {
        name: "A kinder voice",
        line: "What would I want a friend to remember after the same mistake?",
        words: ["Kindness", "Patience", "Care", "Respect", "Learning", "Time"],
        seconds: 90,
      },
      {
        name: "Find one example",
        line: "Recall one time you kept listening after a slip. An example is optional.",
        words: [
          "Listening",
          "Curiosity",
          "Return",
          "Attention",
          "Music",
          "Connection",
        ],
        seconds: 90,
      },
      {
        name: "Choose a direction",
        line: "What kind of musician do I want to be in the next bar?",
        words: ["Listen", "Rejoin", "Choice", "Play", "Rest", "Begin"],
        seconds: 60,
      },
    ],
  },
  {
    id: "notice",
    title: "Room to notice",
    category: "Quiet reflection",
    description: "Spend time with an ordinary detail. No action plan needed.",
    locale: "en",
    theme: "Forest Mist",
    transition: "Dissolve",
    still: true,
    seed: 3910,
    soft: "I can take a moment.",
    question: "What is here right now?",
    values: ["Space", "Attention", "Rest"],
    phases: [
      {
        name: "Arrive",
        line: "If you like, let your eyes rest on an ordinary object.",
        words: ["Shape", "Color", "Light", "Here", "Near", "Space"],
        seconds: 60,
      },
      {
        name: "One detail",
        line: "What detail do you usually pass by?",
        words: ["Edge", "Texture", "Shadow", "Distance", "Pattern", "Line"],
        seconds: 120,
      },
      {
        name: "Listen or look",
        line: "Is there a sound you can hear, or a shape you can see?",
        words: ["Sound", "Near", "Quiet", "Shape", "Here", "Light"],
        seconds: 90,
      },
      {
        name: "Stay here",
        line: "Nothing needs to change in this minute.",
        words: ["Time", "Room", "Space", "Pause", "Here", "Rest"],
        seconds: 90,
      },
      {
        name: "Return",
        line: "Look around again. You can leave the moment as it is.",
        words: ["Here", "Room", "Now", "Notice", "Return", "Enough"],
        seconds: 60,
      },
    ],
  },
];
