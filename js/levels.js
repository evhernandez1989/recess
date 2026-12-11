// Age bands and Typing Hoops levels.
// Two tracks: "tap" (pre-readers find the letter they hear) and "type" (keyboard).

export const AGES = [
  { id: '3-5',  label: '3–5',  blurb: 'Find the letters', track: 'tap',  start: 1 },
  { id: '6-8',  label: '6–8',  blurb: 'First typing',     track: 'type', start: 1 },
  { id: '9-11', label: '9–11', blurb: 'Home row & words', track: 'type', start: 4 },
  { id: '12+',  label: '12+',  blurb: 'Speed shooting',   track: 'type', start: 9 },
];

export const ageInfo = (id) => AGES.find((a) => a.id === id) || AGES[1];

const AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export const TAP_LEVELS = [
  { name: 'A to F',         letters: 'ABCDEF',  choices: 3 },
  { name: 'G to M',         letters: 'GHIJKLM', choices: 3 },
  { name: 'N to T',         letters: 'NOPQRST', choices: 3 },
  { name: 'U to Z',         letters: 'UVWXYZ',  choices: 3 },
  { name: 'All the letters', letters: AZ,       choices: 4 },
  { name: 'Little letters', letters: AZ.toLowerCase(), choices: 3 },
];

const w = (s) => s.split(' ');

export const TYPE_LEVELS = [
  { name: 'F and J',        keys: 'fj',        items: w('f j'),        hint: 'always',
    tip: 'Find the two keys with little bumps. Rest your pointer fingers on F and J.' },
  { name: 'Left hand home', keys: 'asdf',      items: w('a s d f'),    hint: 'always',
    tip: 'Left hand on A S D F. Each finger keeps its own key.' },
  { name: 'Right hand home', keys: 'jkl',      items: w('j k l'),      hint: 'always',
    tip: 'Right hand on J K L. Pointer on the bump!' },
  { name: 'Home row',       keys: 'asdfghjkl', items: w('a s d f g h j k l'), hint: 'always',
    tip: 'Both hands home. Reach over for G and H with your pointer fingers.' },
  { name: 'Home row words', keys: 'asdfghjkl',
    items: w('ad as dad sad add all ask fall lad glad flag had has gas hall salad shall flask glass'),
    hint: 'miss', tip: 'Real words using only the home row. Type each letter, then shoot!' },
  { name: 'Top row',        keys: 'qwertyuiop', items: w('q w e r t y u i o p'), hint: 'always',
    tip: 'Reach up to the top row, then come back home.' },
  { name: 'Top row words',  keys: 'qwertyuiopasdfghjkl',
    items: w('we see tree her it out with your go to are for yes tip pet sit pie toy red tea ride fire kite road rope'),
    hint: 'miss', tip: 'Words with the top row and home row.' },
  { name: 'Bottom row',     keys: 'zxcvbnm',   items: w('z x c v b n m'), hint: 'always',
    tip: 'Reach down to the bottom row. Curl those fingers!' },
  { name: 'Animal words',   keys: null,
    items: w('cat dog pig cow fox owl bee bat ant yak hen duck frog fish bear goat lion zebra horse mouse sheep snake whale tiger camel monkey rabbit turtle panda koala'),
    hint: 'miss', tip: 'Every letter is in play now. Shoot the animals!' },
  { name: 'Shot clock',     keys: null, clock: { base: 2.5, perChar: 0.9 },
    items: w('about after again always around because before better bring carry clean could every found funny green house jump laugh light never other people right school small start their think under water where which world write'),
    hint: 'miss', tip: 'Beat the shot clock! Finish fast for three points.' },
  { name: 'Long shots',     keys: null, clock: { base: 2, perChar: 0.7 },
    items: w('basketball champion dribble teammate backboard practice rebound victory keyboard alphabet dinosaur adventure butterfly rainbow mountain sandwich treasure penguin umbrella volcano skateboard fireworks spaceship tornado jellyfish'),
    hint: 'miss', tip: 'Long words, tight clock. Eyes on the word, not your hands.' },
  { name: 'Buzzer beater',  keys: null, clock: { base: 1.5, perChar: 0.45 },
    items: w('quick jumping lazy zigzag puzzle oxygen rhythm knowledge whisper journey galaxy wizard frozen bounce mystery excellent highlight crossover overtime timeout fastbreak alley playoffs underdog'),
    hint: 'miss', tip: 'Pro speed. Every shot is on the buzzer.' },
];

export const levelsFor = (track) => (track === 'tap' ? TAP_LEVELS : TYPE_LEVELS);
