import { designerProfile } from './portfolioData';

// A word wrapped as {id|text} gets a Morse mark. {star|} is the little pixel star.
export const aboutCopy = {
  p1: [
    "Hi, I'm Sumanth, a product and graphic designer from Bengaluru.",
    'It all started on an old {nokia|Nokia phone}, where I spent hours making chunky text-art wallpapers without knowing it was design.',
    'I started out in engineering, but the itch to make things look right followed me, so I moved to the design field.',
    'First graphic design, then UI/UX, and now products.',
    'I keep reinventing myself, because a new medium is the fastest way to stop being bored.'
  ],
  p2: [
    'These days I make products that are fun to use, and I build them with {agents|AI agents}.',
    'I show up with a half-formed idea, they build it before I finish the sentence, and I say "hmm, not quite."',
    'Then we go again until it feels right.',
    "Sometimes they get it gloriously wrong, and that's fun too.",
    'I bring the taste and the weird ideas, and they bring the patience {star|}'
  ],
  p3: [
    "Off the clock, you'll find me chasing the evening horizon on my bike, finishing a boss fight, or rewatching an anime I already know by heart.",
    'Quiet hours on the laptop, loud hours with the wind in my face.',
    'One feeds the other.'
  ]
};

// Friendly micro-copy for every state, so the UI talks back.
export const aboutVoice = {
  ring: {
    front: (n, total) => `Photo ${n} of ${total}`
  },
  cta: {
    steer: 'move your mouse to steer ↔',
    chipSent: 'opening your mail app ✓'
  }
};

// Every picture keeps its own size (w, h) so the pile can show it uncropped.
export const memes = [
  { src: '/about/memes/spidey.webp', w: 675, h: 675 },
  { src: '/about/memes/cows.png', w: 552, h: 836 },
  { src: '/about/memes/squid.png', w: 557, h: 554 },
  { src: '/about/memes/ishow.png', w: 778, h: 742 },
  { src: '/about/memes/cat.png', w: 735, h: 891 },
  { src: '/about/memes/pixar.png', w: 736, h: 466 }
];

// Six groups. Each group is a pile of prints read from /public/about/<name>-1.jpg, -2.jpg ...
const stack = (name, sizes) => sizes.map(([w, h], i) => ({ src: `/about/${name}-${i + 1}.jpg`, w, h }));

export const interests = [
  { id: 'me', tag: '01', title: 'Me, at random time, random place', sub: 'Spoiler: I do not know how to pose.', items: stack('me', [[690, 573], [618, 701], [560, 751], [673, 865]]) },
  { id: 'games', tag: '02', title: 'Boss fights, willingly', sub: 'Currently playing: Phantom Blade Zero (send help)', items: stack('games', [[640, 870], [640, 715], [640, 665], [640, 584], [555, 480]]) },
  { id: 'horizon', tag: '03', title: 'Professional sunset stalker', sub: 'Never on time, always just in time for the sky.', items: stack('horizon', [[556, 492], [511, 492], [598, 492], [437, 492]]) },
  { id: 'dog', tag: '04', title: 'Lt. Don Dogeshwar (RIP)', sub: 'my only area dog that I could keep', items: stack('dog', [[640, 698], [683, 680], [622, 612], [622, 411], [640, 738]]) },
  { id: 'anime', tag: '05', title: 'Plot armor appreciation society', sub: 'Rewatched five times. Still not over it.', items: stack('anime', [[728, 480], [640, 480], [640, 480], [640, 687], [640, 591]]) },
  { id: 'memes', tag: '06', title: 'Memes raised my humor sense', sub: "Can't put controversial stuff here.", items: memes }
];

const mail = (subject) => `mailto:${designerProfile.email}?subject=${encodeURIComponent(subject)}`;

export const ctaChips = [
  { label: 'start a project', href: mail("Let's start a project") }
];

export const ctaCopy = {
  eyebrow: '> connect.sh',
  heading: "Got an idea? Let's make it fun.",
  line: "Whether it's a product, a brand, or just a good anime recommendation, my inbox is open.",
  button: 'Say hello'
};
