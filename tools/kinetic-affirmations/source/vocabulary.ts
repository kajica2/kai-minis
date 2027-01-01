// The first ten positions are stable. Older devices store recent preset indices.
import type { Preset } from "./types";

function collection(
  name: string,
  affirmation: string,
  entries: string,
): Preset {
  return { name, affirmation, words: entries.split("|") };
}

export const collections: Preset[] = [
  collection(
    "Deep Focus",
    "My focus is absolute.",
    "Clarity|Deep Work|Uninterrupted|Flow|Concentration|Precision|Attention|Immersed|Engaged|One thing|Focus|Begin|Anchor|Return|Here|Stay|Steady|Simplify|Priority|Listen|Purpose|Direction|One page|Present",
  ),
  collection(
    "Creative Flow",
    "My creativity flows freely.",
    "Imagine|Innovate|Connect|Idea|Breakthrough|Intuition|Vision|Inspiration|Generate|Sketch|Play|Explore|Invent|Spark|Compose|Wonder|Rework|Combine|Experiment|Shape|Begin again|Daydream|Curiosity|Make space",
  ),
  collection(
    "Calm Reflection",
    "I am calm and at peace.",
    "Breathe|Relax|Stillness|Serene|Unwind|Release|Soothe|Tranquil|Grounded|Quiet|Softly|Ease|Slow down|Exhale|Let go|Rest|Settle|Peace|Pause|Unhurried|Allow|Gentle|Soften|Be here|Room to breathe|At ease|Unfold|Still water|Open sky|Shelter|Float|Hush",
  ),
  collection(
    "Confidence",
    "I believe in myself.",
    "Capable|Strong|Resilient|Courage|Worthy|Powerful|Confident|Assured|Unstoppable|Stand tall|My voice|I can|Trust|Courageous|Speak up|Ready|Dare|Choose|Take space|Resolve|Own it|Brave|Honest|Grounded",
  ),
  collection(
    "High Productivity",
    "I am productive and efficient.",
    "Execute|Momentum|Complete|Deliver|Achieve|Action|Progress|Effective|Driven|Plan|Decide|Next step|Start small|Finish|Focus|Schedule|Review|Organize|Delegate|Prioritize|Simplify|Pace|Check in|Done",
  ),
  collection(
    "Learning",
    "I absorb and retain knowledge easily.",
    "Learn|Understand|Remember|Insight|Cognition|Absorb|Mastery|Knowledge|Growth|Question|Practice|Repeat|Notice|Discover|Reflect|Patterns|Ask why|Try again|Recall|Observe|Study|Test|Connect|Explain",
  ),
  collection(
    "Abundant Gratitude",
    "I am grateful for everything in my life.",
    "Thankful|Appreciation|Joy|Blessing|Abundance|Love|Connection|Happiness|Peace|Thank you|Small gifts|Enough|Welcome|Receive|Warmth|Friends|Kind words|Wonder|Delight|Celebrate|Today|Generosity|Memory|Home",
  ),
  collection(
    "Wellbeing",
    "My body and mind are healthy and strong.",
    "Healing|Vitality|Energy|Strength|Recovery|Nourish|Balance|Rejuvenate|Wellbeing|Hydrate|Move|Stretch|Fresh air|Sleep|Rest|Walk|Listen|Care|Comfort|Renew|Rhythm|Space|Breath|Sunlight",
  ),
  collection(
    "Self-Compassion",
    "I am kind and understanding with myself.",
    "Kindness|Forgiveness|Patience|Gentle|Acceptance|Love|Nurture|Worthy|Enough|Be kind|Allow|Understanding|Human|Tenderness|Take time|Compassion|Care|Forgive|Warmth|Embrace|My pace|New start|Soft heart|Rest",
  ),
  collection(
    "Unutrašnji Mir (Serbian)",
    "Ja sam u miru.",
    "Mir|Spokoj|Ljubav|Svetlost|Harmonija|Balans|Snaga|Radost|Zahvalnost|Tišina|Nežnost|Sloboda|Dah|Polako|Ovde|Sada|Smirenost|Poverenje|Strpljenje|Lakoća|Toplina|Vedrina|Nada|Odmor",
  ),
  collection(
    "Mindful Senses",
    "I notice what is here.",
    "Sound|Breath|Feeling|Touch|Awareness|Sensation|Listening|Observing|Thinking|Light|Texture|Temperature|Scent|Warmth|Cool air|Color|Distance|Near|Motion|Shadow|Quiet|Heartbeat|Pressure|Stillness",
  ),
  collection(
    "New Perspectives",
    "I can look at this another way.",
    "Perhaps|Reconsider|Another angle|What if|Choice|Try again|Possibility|Curious|Step back|Context|Perspective|Not yet|More time|Ask for help|Learn|Reframe|Options|A new path|Question|Change|Maybe|Next step|Unfinished|Room to grow",
  ),
  collection(
    "Music Practice",
    "I listen closely and play with intention.",
    "Listen|Pulse|Rhythm|Tone|Resonance|Phrase|Tempo|Time|Rest|Breathe|Groove|Articulate|Dynamics|Touch|Tune|Harmony|Melody|Play slowly|Repeat|Shape|Release|Balance|Silence|Expression",
  ),
  collection(
    "Stage Presence",
    "I can share my work one moment at a time.",
    "Presence|Step forward|Connect|Audience|Share|Open|Poise|Trust|Speak|Sing|Perform|Project|Artistry|Expression|Listen|Story|Feel|Offer|Begin|Stand tall|Take a bow|Show up|Heart|Steady hands",
  ),
  collection(
    "Forest Walk",
    "I make room for the world around me.",
    "Canopy|Moss|Roots|Fern|Dew|Woodland|Sunbeam|Green|Earth|Cedar|Mist|Wildflower|Path|Birdsong|Leaves|Branch|Pine|Rain|Shade|Bark|Grove|Seedling|Meadow|Clearing",
  ),
  collection(
    "Ocean Air",
    "I move at my own pace.",
    "Tide|Horizon|Sea glass|Ripple|Wave|Shore|Drift|Deep blue|Shell|Salt air|Foam|Breeze|Sand|Lagoon|Harbor|Pebbles|Coast|Sail|Moonrise|Current|Reef|Seabird|Surf|Sky",
  ),
  collection(
    "Evening Rest",
    "I can leave some things for tomorrow.",
    "Dusk|Twilight|Slow|Let go|Nightfall|Starlight|Quiet room|Blanket|Moonlight|Dim light|Evening|Still|Unwind|Rest easy|Set down|Day’s end|Dream|Pillow|Tomorrow|Hush|Ease|Comfort|Soft light|Peace",
  ),
  collection(
    "Fresh Start",
    "I can begin with one small step.",
    "Dawn|Begin|Renew|First light|Opportunity|Open door|Awaken|Morning|Sunrise|Start here|Potential|Today|Fresh page|Choose|Lift|Rise|Forward|Ready|Try|Adventure|Possibility|New day|Hope|Spring",
  ),
  collection(
    "Connection",
    "I can listen and be heard.",
    "Together|Community|Belong|Empathy|Listen|Friendship|Share|Include|Speak freely|Trust|Support|Care|Respect|Closeness|Welcome|Laughter|Give|Receive|Hold space|Honesty|Reach out|Invite|Kindness|Mutual",
  ),
  collection(
    "Resilience",
    "I can adapt when things change.",
    "Adapt|Bounce back|Persist|Continue|Flexible|Weather|Endure|Resourceful|Recover|Regroup|Steady|Adjust|Find help|Keep going|Learn|Grow|Repair|Rebuild|Rooted|Progress|Patience|Follow through|Hope|Bravery",
  ),
  collection(
    "Boundaries",
    "I can choose what I have room for.",
    "My choice|Space|Pause|Say no|Say yes|Protect|Respect|Limit|Enough|Honesty|Clarity|Ask|My time|Values|Step away|Check in|Decide later|Take care|Speak clearly|Rest|Dignity|Voice|Room|Balance",
  ),
  collection(
    "Play & Wonder",
    "I give myself permission to play.",
    "Skip|Laugh|Dance|Twirl|Silly|Bright|Surprise|Delight|Sparkle|Bounce|Explore|Treasure|Magic|Wonder|Puzzle|Playful|Curious|Sandcastle|Giggle|Rainbow|Adventure|Juggle|Smile|Joy",
  ),
  collection(
    "Stvaralaštvo (Serbian)",
    "Stvaram svojim tempom.",
    "Mašta|Ideja|Stvaraj|Inspiracija|Igra|Boja|Zvuk|Melodija|Ritam|Slika|Reč|Priča|Izraz|Oblik|Zamisli|Istraži|Poveži|Radoznalost|Otkriće|Iskra|Pokušaj|Nadahnuće|Stih|Pokret",
  ),
  collection(
    "Samopouzdanje (Serbian)",
    "Verujem u sebe.",
    "Hrabrost|Vera|Samopouzdanje|Odlučnost|Ponos|Uspeh|Korak|Izbor|Podrška|Moć|Mogu|Vredim|Čvrstina|Napredak|Istrajnost|Sigurnost|Sposobnost|Moj glas|Moj put|Uspravno|Dostojanstvo|Svetlost|Upornost|Osmeh",
  ),
];

export const senses = collections.find((p) => p.name === "Mindful Senses")!;
export const perspectives = collections.find(
  (p) => p.name === "New Perspectives",
)!;
