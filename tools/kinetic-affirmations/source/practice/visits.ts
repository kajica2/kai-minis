// Keep each visit's question and experiment together. They occupy the
// second and fourth phases on either side of the person's chosen words.
export const visits = [
  {
    name: "Notice",
    intro: "Notice what usually happens, without judging the response.",
    end: "Keep one detail in mind, or just leave it here.",
    words: ["Detail", "Here", "Notice"],
  },
  {
    name: "Find a value",
    intro: "Remember a time you acted on something that matters to you.",
    end: "Which word would help me remember?",
    words: ["Meaning", "Choose", "Care"],
  },
  {
    name: "Find your words",
    intro: "Compare a direct phrase with a softer one or a question.",
    end: "Keep the words that fit. Let the rest go.",
    words: ["Voice", "Words", "Fit"],
  },
  {
    name: "Rehearse",
    intro: "Picture a low-pressure chance to try your response.",
    end: null,
    words: ["Imagine", "Cue", "Try"],
  },
  {
    name: "Make it smaller",
    intro: "Change one part of the plan that got in the way.",
    end: "Try the smaller version once, if you like.",
    words: ["Small", "Enough", "Simplify"],
  },
  {
    name: "Try another setting",
    intro: "Take a familiar cue into another part of the day.",
    end: "Keep the original cue if it fits better.",
    words: ["Elsewhere", "Connect", "Try"],
  },
  {
    name: "Keep or let go",
    intro: "Decide what to keep, change or retire.",
    end: "Keep a cue, change it or finish here.",
    words: ["Keep", "Change", "Release"],
  },
];
export const exercises: Record<
  string,
  [question: string, experiment: string][]
> = {
  return: [
    [
      "What do I usually do after a missed note?",
      "Recall one ordinary slip. Did you pause, restart or keep playing?",
    ],
    [
      "What do I want the music to carry?",
      "Remember a bar where you heard that quality in your playing.",
    ],
    [
      "What would I actually say to myself between beats?",
      "Try a short cue like “Next beat” or “Listen.” Silence is fine too.",
    ],
    [
      "Where could I comfortably rejoin the music?",
      "On an easy passage, try leaving one beat silent, then come back in.",
    ],
    [
      "What makes it hard to find my place again?",
      "If the next beat feels too soon, try the next bar. Or just tap once.",
    ],
    [
      "Where else do I feel the urge to start over?",
      "Try picking up a paragraph at the last sentence after a distraction.",
    ],
    [
      "What helps me return to the music now?",
      "Choose a cue for your next warm-up, or play without one.",
    ],
  ],
  draft: [
    [
      "What do I do first when I open a blank page?",
      "Notice where your attention goes before the first word appears.",
    ],
    [
      "What do I hope to discover while writing?",
      "Remember one line you enjoyed writing before you knew where it led.",
    ],
    [
      "What would make it easier to write a rough first line?",
      "Try “A few words” or a question that interests you.",
    ],
    [
      "When do I usually stop to edit?",
      "Try writing one sentence before moving the cursor back.",
    ],
    [
      "Which part of starting feels like too much?",
      "Try a working title, a single image or a three-word fragment.",
    ],
    [
      "Where else could a rough beginning help?",
      "Try a pencil sketch or hum the beginning of a tune once.",
    ],
    [
      "What helped me get a little further on the page?",
      "Keep one starting ritual, change it or open a page without one.",
    ],
  ],
  space: [
    [
      "What is my first impulse when someone asks for my time?",
      "Think of a routine invitation. Notice what you wanted to say first.",
    ],
    [
      "What would respect for my time and theirs look like?",
      "Recall a time a clear answer made planning easier for both of you.",
    ],
    [
      "How would I ask for time in my own voice?",
      "Try “Can I check and let you know?” Change any words that feel stiff.",
    ],
    [
      "What could remind me to pause before I answer?",
      "Picture an ordinary invitation. Try checking your calendar first.",
    ],
    [
      "When is it difficult to ask for time?",
      "Try just asking when they need an answer.",
    ],
    [
      "Where else could I give myself time to decide?",
      "Consider leaving a nonurgent message open while you check your day.",
    ],
    [
      "Which requests actually need a pause?",
      "Choose one kind of request to practise with, or leave it here.",
    ],
  ],
  listen: [
    [
      "When do I start planning my reply?",
      "Think of an easy conversation. What was the last detail you heard?",
    ],
    [
      "What do I appreciate when somebody listens to me?",
      "Remember one small thing they did that made room for you.",
    ],
    [
      "Which words would bring me back to the speaker?",
      "Try “One more sentence” or “What am I hearing?”",
    ],
    [
      "What tells me I am ready to interrupt?",
      "Imagine a friend telling a story. Try waiting for a pause.",
    ],
    [
      "What makes it hard to wait for my turn?",
      "Try listening for the last word. No question or reply is needed.",
    ],
    [
      "Where else might I want to listen a little longer?",
      "Try following one instrument to the end of a musical phrase.",
    ],
    [
      "What have I noticed about the way I listen?",
      "Keep one listening cue or let the next conversation unfold on its own.",
    ],
  ],
  evening: [
    [
      "How do I know when my workday is over?",
      "Think of the last task you touched yesterday. What happened next?",
    ],
    [
      "What would I like to have time for after work?",
      "Recall an evening when you had a little space for that.",
    ],
    [
      "What would help me leave something unfinished?",
      "Try “I know where to start tomorrow” or choose a simpler reminder.",
    ],
    [
      "What could mark the end of today’s work?",
      "Try leaving one short note with tomorrow’s first step.",
    ],
    [
      "What makes the last task hard to put down?",
      "Try marking your place with one word, then decide whether to stop.",
    ],
    [
      "When else would a clear stopping point help?",
      "Consider leaving a bookmark at the end of a practice session.",
    ],
    [
      "Which part of closing the day has been useful?",
      "Keep the part you want or leave the routine behind for tonight.",
    ],
  ],
};
