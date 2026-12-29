import type { Preset } from './types';

export const NUM_FLASHING_WORDS = 25;

export const LOCAL_STORAGE_KEY = 'kai-minis-kinetic-affirmations-words';
export const LOCAL_STORAGE_SETTINGS_KEY = 'kai-minis-kinetic-affirmations-settings';
export const LOCAL_STORAGE_CUSTOM_PRESETS_KEY = 'kai-minis-kinetic-affirmations-custom-presets';
export const LOCAL_STORAGE_SAVED_TEXTS_KEY = 'kai-minis-kinetic-affirmations-saved-texts';
export const LOCAL_STORAGE_JOURNAL_ENTRIES_KEY = 'kai-minis-kinetic-affirmations-journal-entries';


export const PRESETS: Preset[] = [
  {
    name: 'Deep Focus',
    affirmation: 'My focus is absolute.',
    words: ['Clarity', 'Deep Work', 'Uninterrupted', 'Flow', 'Concentration', 'Precision', 'Attention', 'Immersed', 'Engaged'],
  },
  {
    name: 'Creative Flow',
    affirmation: 'My creativity flows freely.',
    words: ['Imagine', 'Innovate', 'Connect', 'Idea', 'Breakthrough', 'Intuition', 'Vision', 'Inspiration', 'Generate'],
  },
  {
    name: 'Calm Reflection',
    affirmation: 'I am calm and at peace.',
    words: ['Breathe', 'Relax', 'Stillness', 'Serene', 'Unwind', 'Release', 'Soothe', 'Tranquil', 'Grounded'],
  },
  {
    name: 'Confidence',
    affirmation: 'I believe in myself.',
    words: ['Capable', 'Strong', 'Resilient', 'Courage', 'Worthy', 'Powerful', 'Confident', 'Assured', 'Unstoppable'],
  },
  {
    name: 'High Productivity',
    affirmation: 'I am productive and efficient.',
    words: ['Execute', 'Momentum', 'Complete', 'Deliver', 'Achieve', 'Action', 'Progress', 'Effective', 'Driven'],
  },
  {
    name: 'Learning',
    affirmation: 'I absorb and retain knowledge easily.',
    words: ['Learn', 'Understand', 'Remember', 'Insight', 'Cognition', 'Absorb', 'Mastery', 'Knowledge', 'Growth'],
  },
  {
    name: 'Abundant Gratitude',
    affirmation: 'I am grateful for everything in my life.',
    words: ['Thankful', 'Appreciation', 'Joy', 'Blessing', 'Abundance', 'Love', 'Connection', 'Happiness', 'Peace'],
  },
  {
    name: 'Wellbeing',
    affirmation: 'My body and mind are healthy and strong.',
    words: ['Healing', 'Vitality', 'Energy', 'Strength', 'Recovery', 'Nourish', 'Balance', 'Rejuvenate', 'Wellbeing'],
  },
  {
    name: 'Self-Compassion',
    affirmation: 'I am kind and understanding with myself.',
    words: ['Kindness', 'Forgiveness', 'Patience', 'Gentle', 'Acceptance', 'Love', 'Nurture', 'Worthy', 'Enough'],
  },
  {
    name: 'Unutrašnji Mir (Serbian)',
    affirmation: 'Ja sam u miru.',
    words: ['Mir', 'Spokoj', 'Ljubav', 'Svetlost', 'Harmonija', 'Balans', 'Snaga', 'Radost', 'Zahvalnost'],
  }
];

export const WORD_LIST = [
  "Focus", "Clarity", "Create", "Learn", "Grow", "Improve", "Achieve", "Succeed",
  "Mindful", "Present", "Aware", "Calm", "Peace", "Energy", "Flow", "Strength",
  "Courage", "Resilience", "Confidence", "Believe", "Imagine", "Innovate",
  "Explore", "Discover", "Evolve", "Build", "Connect", "Understand", "Wisdom",
  "Knowledge", "Insight", "Brilliance", "Genius", "Mastery", "Discipline",
  "Habit", "Consistency", "Momentum", "Progress", "Action", "Now", "Today"
];

export const STOP_WORDS = [
    'a', 'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and', 'any', 'are', "aren't", 'as', 'at',
    'be', 'because', 'been', 'before', 'being', 'below', 'between', 'both', 'but', 'by',
    "can't", 'cannot', 'could', "couldn't", 'did', "didn't", 'do', 'does', "doesn't", 'doing', "don't", 'down', 'during',
    'each', 'few', 'for', 'from', 'further', 'had', "hadn't", 'has', "hasn't", 'have', "haven't", 'having',
    'he', "he'd", "he'll", "he's", 'her', 'here', "here's", 'hers', 'herself', 'him', 'himself', 'his', 'how', "how's",
    'i', "i'd", "i'll", "i'm", "i've", 'if', 'in', 'into', 'is', "isn't", 'it', "it's", 'its', 'itself',
    "let's", 'me', 'more', 'most', "mustn't", 'my', 'myself', 'no', 'nor', 'not', 'of', 'off', 'on', 'once', 'only', 'or', 'other', 'ought', 'our', 'ours', 'ourselves', 'out', 'over', 'own',
    'same', "shan't", 'she', "she'd", "she'll", "she's", 'should', "shouldn't", 'so', 'some', 'such',
    'than', 'that', "that's", 'the', 'their', 'theirs', 'them', 'themselves', 'then', 'there', "there's", 'these', 'they', "they'd", "they'll", "they're", "they've", 'this', 'those', 'through', 'to', 'too',
    'under', 'until', 'up', 'very', 'was', "wasn't", 'we', "we'd", "we'll", "we're", "we've", 'were', "weren't", 'what', "what's", 'when', "when's", 'where', "where's", 'which', 'while', 'who', "who's", 'whom', 'why', "why's", 'with', "won't", 'would', "wouldn't",
    'you', "you'd", "you'll", "you're", "you've", 'your', 'yours', 'yourself', 'yourselves'
];