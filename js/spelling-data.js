// Spelling Bee levels. Picture words are [word, emoji]; words without a picture
// carry a sentence instead: [word, 'Sentence using the word.'].
// Emoji are limited to Emoji 11 (2018) so older Fire tablets show them.
//
// Modes:
//   first - pick the first letter of the picture word (3 choices)
//   copy  - the word is shown; tap its letters in order
//   tiles - the word is hidden; letter tiles plus a few extras
//   keys  - the word is hidden; full keyboard

const CVC = [['cat', '🐱'], ['dog', '🐶'], ['pig', '🐷'], ['sun', '☀️'], ['hat', '🎩'], ['bus', '🚌'], ['cup', '☕'], ['bed', '🛏️'], ['fox', '🦊'], ['hen', '🐔'], ['box', '📦'], ['bat', '🦇'], ['map', '🗺️'], ['web', '🕸️']];

export const SPELL_TAP = [
  { name: 'Starts with A–M', mode: 'first',
    items: [['apple', '🍎'], ['bee', '🐝'], ['cat', '🐱'], ['dog', '🐶'], ['egg', '🥚'], ['fish', '🐟'], ['goat', '🐐'], ['hat', '🎩'], ['jeans', '👖'], ['key', '🔑'], ['lion', '🦁'], ['moon', '🌙']] },
  { name: 'Starts with N–Z', mode: 'first',
    items: [['nose', '👃'], ['octopus', '🐙'], ['pig', '🐷'], ['queen', '👸'], ['rainbow', '🌈'], ['sun', '☀️'], ['tiger', '🐯'], ['umbrella', '☂️'], ['van', '🚐'], ['whale', '🐳'], ['yarn', '🧶'], ['zebra', '🦓']] },
  { name: 'Copy short words', mode: 'copy', items: CVC },
  { name: 'Spell short words', mode: 'tiles', extra: 1, items: CVC },
  { name: 'Picture words', mode: 'tiles', extra: 2,
    items: [['frog', '🐸'], ['duck', '🦆'], ['fish', '🐟'], ['star', '⭐'], ['milk', '🥛'], ['cake', '🎂'], ['ship', '🚢'], ['tree', '🌳'], ['bike', '🚲'], ['boat', '⛵'], ['drum', '🥁'], ['crab', '🦀']] },
];

export const SPELL_TYPE = [
  { name: 'Short words', mode: 'tiles', extra: 2, items: CVC },
  { name: 'Blends', mode: 'tiles', extra: 2,
    items: [['frog', '🐸'], ['crab', '🦀'], ['drum', '🥁'], ['flag', '🚩'], ['snail', '🐌'], ['star', '⭐'], ['swan', '🦢'], ['sled', '🛷'], ['truck', '🚚'], ['clock', '🕰️']] },
  { name: 'sh, ch, th', mode: 'tiles', extra: 2,
    items: [['ship', '🚢'], ['fish', '🐟'], ['chick', '🐤'], ['cheese', '🧀'], ['shell', '🐚'], ['whale', '🐳'], ['thumb', '👍'], ['teeth', '🦷'], ['duck', '🦆'], ['sock', '🧦'], ['shoe', '👞']] },
  { name: 'Magic e', mode: 'tiles', extra: 3,
    items: [['cake', '🎂'], ['bike', '🚲'], ['rose', '🌹'], ['bone', '🦴'], ['snake', '🐍'], ['plane', '✈️'], ['grape', '🍇'], ['smile', '😊'], ['dice', '🎲'], ['globe', '🌎']] },
  { name: 'Vowel teams', mode: 'tiles', extra: 3,
    items: [['rain', '🌧️'], ['boat', '⛵'], ['tree', '🌳'], ['moon', '🌙'], ['train', '🚆'], ['snow', '❄️'], ['book', '📖'], ['queen', '👸'], ['coat', '🧥'], ['sheep', '🐑'], ['spoon', '🥄'], ['leaf', '🍃']] },
  { name: 'Sight words', mode: 'keys',
    items: [['said', 'She said hello to me.'], ['they', 'They like to play tag.'], ['was', 'It was a sunny day.'], ['what', 'What is your name?'], ['where', 'Where is my shoe?'], ['could', 'I could see the stars.'], ['would', 'Would you like a snack?'], ['there', 'Put the box over there.'], ['friend', 'My friend is kind.'], ['because', 'I smiled because I was happy.'], ['people', 'Many people came to the park.'], ['again', 'Can we play again?']] },
  { name: 'Long words', mode: 'keys',
    items: [['rabbit', '🐇'], ['monkey', '🐒'], ['pencil', '✏️'], ['rocket', '🚀'], ['dragon', '🐉'], ['turtle', '🐢'], ['basket', '🧺'], ['pumpkin', '🎃'], ['butterfly', '🦋'], ['penguin', '🐧'], ['dinosaur', '🦕'], ['elephant', '🐘'], ['robot', '🤖']] },
  { name: 'Tricky words', mode: 'keys',
    items: [['answer', 'Raise your hand to answer.'], ['island', 'The island had palm trees.'], ['knife', 'Cut the bread with a knife.'], ['laugh', 'Jokes make me laugh.'], ['listen', 'Please listen to the story.'], ['enough', 'We have enough snacks.'], ['special', 'Today is a special day.'], ['thought', 'I thought about my dog.'], ['through', 'We walked through the woods.'], ['beautiful', 'The sunset is beautiful.'], ['different', 'Every snowflake is different.'], ['favorite', 'Blue is my favorite color.']] },
  { name: 'Super speller', mode: 'keys',
    items: [['necessary', 'Sleep is necessary for growing.'], ['separate', 'Keep the colors separate.'], ['definitely', 'I will definitely be there.'], ['rhythm', 'Clap to the rhythm.'], ['embarrass', 'Try not to embarrass your brother.'], ['receive', 'Did you receive my letter?'], ['occasionally', 'We occasionally eat pizza.'], ['calendar', 'Mark it on the calendar.'], ['restaurant', 'We ate at a restaurant.'], ['government', 'The government makes laws.'], ['environment', 'Protect the environment.'], ['tomorrow', 'See you tomorrow.']] },
  { name: 'Spelling champion', mode: 'keys',
    items: [['accommodate', 'The hotel can accommodate six people.'], ['conscience', 'Listen to your conscience.'], ['millennium', 'A millennium is a thousand years.'], ['mischievous', 'The mischievous cat hid my sock.'], ['questionnaire', 'Please fill out the questionnaire.'], ['silhouette', 'I saw a silhouette in the window.'], ['entrepreneur', 'She is a young entrepreneur.'], ['hierarchy', 'Wolves have a hierarchy in the pack.'], ['onomatopoeia', 'Buzz is an example of onomatopoeia.'], ['pharaoh', 'The pharaoh ruled Egypt.']] },
];

export const SPELL_START = { '3-5': 1, '6-8': 1, '9-11': 4, '12+': 8 };
