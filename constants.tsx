
export const CATEGORIES = {
  FOOD: ["Sushi", "Birthday Cake", "Taco", "Honey", "Spicy Ramen"],
  MOVIES: ["Titanic", "Jurassic Park", "Batman", "The Lion King", "Harry Potter", "Frozen"],
  ANIMALS: ["Bumblebee", "Owl", "Shark", "Phoenix", "Chameleon"],
  OBJECTS: ["Mirror", "Compass", "Fireworks", "Telescope", "Cradle"],
  ACTIVITIES: ["Camping", "Surfing", "Bowling", "Fishing", "Photography"]
};

export const WORDS_DATA: Record<string, { blocked: string[], indirect: string[], traps: string[] }> = {
  "Sushi": {
    blocked: ["🍣", "🍱"],
    indirect: ["🇯🇵", "🌊", "🥢", "🍚", "🐟", "🍱", "🍤"],
    traps: ["🍕", "🍔", "🍜", "🍙", "🥘", "🧂"]
  },
  "Birthday Cake": {
    blocked: ["🎂", "🍰"],
    indirect: ["🎈", "🕯️", "🎁", "🥳", "🍓", "🎶", "🧁"],
    traps: ["🍦", "🍩", "🍪", "🍭", "🍫", "🍕"]
  },
  "Titanic": {
    blocked: ["🚢", "🛳️"],
    indirect: ["🧊", "🌊", "💎", "🎻", "💔", "❄️", "🧥"],
    traps: ["🛶", "🚁", "⚓", "🏊", "🦈", "🏝️"]
  },
  "Jurassic Park": {
    blocked: ["🦖", "🦕"],
    indirect: ["🦟", "🧬", "🌴", "🚙", "⛈️", "🦴", "🧗"],
    traps: ["🐒", "🦁", "🌋", "🧪", "🚔", "🛶"]
  },
  "Batman": {
    blocked: ["🦇"],
    indirect: ["🌑", "🃏", "🌃", "🔦", "👊", "🦸", "🎩"],
    traps: ["🧛", "🕷️", "🦉", "🚔", "🤡", "💎"]
  },
  "Bumblebee": {
    blocked: ["🐝"],
    indirect: ["🌻", "🍯", "💛", "🖤", "🦟", "💨", "🌼"],
    traps: ["🦋", "🐞", "🐜", "🦗", "🕷️", "🍬"]
  },
  "Camping": {
    blocked: ["🏕️", "⛺"],
    indirect: ["🌲", "🔥", "🪵", "🐻", "🌌", "🔦", "🛶"],
    traps: ["🏠", "🏖️", "🚲", "🧺", "🚜", "🧗"]
  },
  "Harry Potter": {
    blocked: ["🧙", "🪄"],
    indirect: ["⚡", "👓", "🦉", "🧹", "🏰", "🚂", "🐍"],
    traps: ["🧚", "🦄", "🐲", "🕯️", "📜", "🧛"]
  }
};

export const GLOBAL_DISTRACTORS = [
  "📱", "⌚", "💻", "💾", "💿", "🎥", "🔭", "🔬", "💊", "🪓", "🏮", "📜", 
  "📦", "🏷️", "📫", "📂", "📈", "🔒", "🔑", "🔨", "🔩", "⚙️", "🧱", "🧼", 
  "🧽", "🧺", "🧹", "🪣", "🚬", "⚰️", "🔮", "🧿", "🩹", "🪑", "🚽", "🚪"
];

export const TIMER_PICKING = 25;
export const TIMER_GUESSING = 60;
export const TIMER_REVEAL = 7;
