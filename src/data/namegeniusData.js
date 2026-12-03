// All copy for the NameGenius project page. Facts come from docs/namegenius-page/01-plan.md.
export const ngData = {
  liveUrl: 'https://namegenius-lilac.vercel.app',
  hero: {
    label: '> project.namegenius',
    titleLines: ['NAME', 'GENIUS'],
    line: 'A name generator that checks the domain before you fall in love with the name.',
    meta: [
      ['Role', 'Design and build'],
      ['Time', 'Sept 2026'],
      ['Stack', 'React, Vite, Groq, Vercel Edge'],
    ],
  },
  problem: {
    domain: 'problem.io',
    status: 'Taken',
    text: 'Most good words are already registered. Generators add get- and -ly, and the names get worse.',
    rows: [
      ['cloud.com', '$48,000 (Parked)', 'bad'],
      ['getcloud.com', 'Taken', 'bad'],
      ['the-cloudhq.io', 'Open (Clunky)', 'meh'],
    ],
  },
  flow: {
    domain: 'flow.io',
    steps: [
      { title: 'Write a brief, or type a name', text: 'One console. Pick endings, add a description, pick a tone.', img: '/namegenius/d05-console.webp' },
      { title: 'The app makes names and checks them', text: 'Each name is checked on 5 endings. Taken names stay visible.', img: '/namegenius/d07-results.webp' },
      { title: 'Filter by length, sound and ending', text: 'Short, punchy, smooth. Save a name, or compare two.', img: '/namegenius/d07-results.webp' },
      { title: 'After 3 rounds, 7 questions tune the next batch', text: 'Tone, material, word shape, sound, words to avoid, audience, endings.', img: '/namegenius/d09-discovery.webp' },
    ],
  },
  game: {
    domain: 'game.io',
    text: 'Names take a few seconds. A small game fills the wait.',
    lesson: 'My first effects pass was too heavy. I scaled every effect to the sprite size. The game got calmer and better.',
    bosses: [
      ['Megabyte Squatter Mecha', 55],
      ['Toxic Phishing Hydra', 85],
      ['DDoS Swarm Titan', 120],
      ['DNS Hijacker Prime', 165],
      ['Ransomware Dreadnought', 220],
      ['Zero-Day Overlord', 300],
    ],
  },
  build: {
    domain: 'build.io',
    log: [
      ['2026-09-08', 'Ledger design system: register world, extension selector', 'design', '/namegenius/history/deed-01-hero.webp'],
      ['2026-09-08', 'Revert to soft cards, pills, blue accent, Geist. Dark theme added', 'design', '/namegenius/history/dark-01-hero.webp'],
      ['2026-09-17', 'Neo-Pop and skeuomorphic hardware overhaul. Next.js to Vite', 'design', '/namegenius/d02-gadget.webp'],
      ['2026-09-18', 'Blaster, 6-boss campaign, pixel sprites, hardware keycaps', 'game'],
      ['2026-09-19', 'Clean-up: dead files, a 66 MB archive and 53 screenshots removed', 'chore'],
      ['2026-09-23', 'Groq names and DNS availability on Vercel Edge Functions', 'build'],
      ['2026-09-23', '7-question discovery console', 'design'],
      ['2026-09-26', 'Mobile and tablet pass', 'design'],
      ['2026-11-04', 'pixelfx pass: effects scaled down to the sprite size', 'game'],
    ],
    tools: 'Cursor, Claude Code, Gemini 3.7, pixelfx, Groq, Vercel',
  },
  learned: {
    domain: 'learned.io',
    points: [
      'I used the game to learn high-quality visual design. I built it straight in code.',
      'I learned game design with the tools I had: Gemini 3.7 for the first draft, then pixelfx for effects.',
      'Effects must match the size of the game. My first pass was too heavy, so I scaled it down.',
    ],
  },
};
