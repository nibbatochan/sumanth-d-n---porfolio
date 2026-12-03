# NameGenius project page: plan (v2)

Owner: Opus 5.5. Builders: Sonnet 5.5 (sections), Haiku 5.5 (assets, data, chores).
Style: ASD-STE100. Short sentences. One term for one thing.
Input: `00-audit-and-opus-brief.md`, `captures/`.

Changes from v1: new transitions (not copied from home). Game characters added as small accents. Pivot section removed. Course credit removed. ascii-magic is a look reference only.

---

## 1. Facts to use in the copy

Use only these facts. Do not add claims.

| Fact | Source |
|---|---|
| Names come from Groq first (`/api/generate`). If Groq fails, a local generator makes them. | `src/utils/geminiClient.js`, `src/Results.jsx:154` |
| Availability is a DNS lookup (Cloudflare and Google DNS-over-HTTPS). | `api/availability.js` |
| The app shows taken names. Each card has an Open/Taken extension matrix. | `captures/d07-results.png` |
| The game has 6 bosses. Example: Zero-Day Overlord, 300 HP. | `captures/d12-lab.png` |
| First pixelfx pass was too heavy. It was scaled down to the sprite style. | Session log 2026-11-04 |
| 27 commits, 2026-09-08 to 2026-09-26. React 19, Vite, Tailwind, Vercel Edge, Web Audio API. | git log, `PROJECT_LOG.md` |
| 3 design changes in git. See section 1A. | git log |
| The game was a learning project: high-quality visual design, built straight in code, and game design, with the tools at hand (AI: Gemini, version "3.7" as the user states it). Confirm the version before publish. | User, 2026-12-03 |

Do not say "verified registrar data". Do not mention Vastu mode. Do not credit the course. Do not give reasons for design changes.

### 1A. The 3 design changes (from git)

| # | Date | Commit | What it was | Evidence |
|---|---|---|---|---|
| 1 | 2026-09-08 | `8fff611` "Ledger design system: register world, extension selector, Vastu register" | A ledger look. Two paper stocks: cream paper `#efe9dc` and a dark "deed" navy `#101724`. Ink text, a red stamp color, a purple seal color. Built in the Next.js app. A design tool (`.impeccable/`) made 5 mock-ups first. | 15 screenshots in git: `git show 8fff611:.shots/deed-01-hero.png` and others |
| 2 | 2026-09-08 | `1d6b29f` "Revert to the original design language" | Back to soft cards, pills, a blue accent and the Geist font. Dark theme added. Extension selector kept. The ledger look was removed the same day. | 15 screenshots in git: `git show 1d6b29f:.shots/dark-01-hero.png` and others |
| 3 | 2026-09-17 | `a6407f1` "Full Neo-Pop and Skeuomorphic Hardware combo overhaul" | The tactile hardware look: a physical hero console (`HeroHardwareGadget`), a rebuilt brief console (`MasterSynthesizer`, 806 lines changed), the Necosmic pixel font, and synthesized click sounds. 1,159 lines added. Built in the Vite app. | Live app, `captures/` |

The first two happened on one day. The project also moved from Next.js to Vite between change 2 and change 3.

Section 4 (Build) shows these as three dated lines. Screenshots of changes 1 and 2 can be extracted from git (Haiku task T2b). Show the facts. Give no reasons.

---

## 2. Design idea

The page behaves like the product. NameGenius checks a name and shows a status. The page "checks" each section before it opens it.

Three motion tools, all original to this page:

| Name | What the user sees | Where |
|---|---|---|
| **Dither dissolve** | A pixel mask in the page color covers the next section. The mask breaks up in an ordered dither pattern as you scroll. | Between sections |
| **Domain check** | The section title shows as a domain: `problem.ng`. A status pill runs `checking…` then settles on `Open`. The content starts after the pill settles. | Section heads |
| **CRT power-on** | A screen starts as one bright line. The line grows to full height. A short glow fades. | Product screens |

Characters are accents. They appear in 3 places only (section 5). They are not the page style.

Look reference (ascii-magic.com, looked up, not used as a tool): Dither with animated matrices, CRT Screen (scanlines and glow), Pixel Art (hard grid, small palette). Dither dissolve and CRT power-on take their look from these.

---

## 3. Page structure

Route: `#/project/namegenius`. 7 sections. About 3 minutes to read.

| # | Id | Purpose | Visual | Entry motion |
|---|---|---|---|---|
| 0 | `ng-hero` | Say what it is. | `d01-home` in a frame | Keycap type-in (section 4) |
| 1 | `ng-problem` | Show the problem. | 3-row domain list | Domain check |
| 2 | `ng-flow` | Show the product in 4 steps. | 4 screens | Dither dissolve in, CRT power-on per screen |
| 3 | `ng-game` | Show the game and the pixelfx lesson. | Boss cards, mantis, cat | Domain check, cat run |
| 4 | `ng-build` | Show how it was made. | Terminal log | Cat shot, then typed lines |
| 5 | `ng-learned` | Say what I learned. | Text | Domain check |
| 6 | `ng-end` | Send the user on. | 2 buttons | Dither dissolve out |

### Content

**0. Hero**
- Label: `> project.namegenius`
- Title: "NameGenius".
- Line: "A name generator that checks the domain before you fall in love with the name."
- Meta: Role: design and build. Time: Sept 2026. Stack: React, Vite, Groq, Vercel Edge.
- Button: "Open the live app".

**1. Problem**
- 2 sentences: "Most good words are already registered. Generators add `get-` and `-ly`, and the names get worse."
- 3 rows from `captures/d13-storyboard.png`: `cloud.com`, `getcloud.com`, `the-cloudhq.io`, each with its status.

**2. Flow**
1. Write a brief, or type a name. (`d05-console`)
2. The app makes names and checks 5 endings for each. (`d07-results`)
3. Filter by length, sound and ending.
4. After 3 rounds, 7 questions tune the next batch. (`d09-discovery`)
- One line per step. Maximum 20 words.

**3. Game**
- "Names take a few seconds. A small game fills the wait."
- 6 boss cards: name and HP, from `d12-lab`.
- Lesson: "My first effects pass was too heavy. I scaled every effect to the sprite size. The game got calmer and better."

**4. Build**
- 8 to 10 terminal lines: date, commit subject. Choose from the git log. Include the 3 design changes from section 1 as plain lines.
- Tools line: Cursor, Claude Code, pixelfx, Groq, Vercel.

**5. Learned** (draft, in the user's words from 2026-12-03)
1. "I used the game to learn high-quality visual design. I built it straight in code."
2. "I learned game design with the tools I had: Gemini for the first draft, then pixelfx for effects."
3. "Effects must match the size of the game. My first pass was too heavy, so I scaled it down."
- Gemini version confirmed by the user: 3.7. Use "Gemini 3.7" in the copy.
- The DNS note ("Open means probably free") is NOT on the page. It is optional. Add it only if the user asks.

**6. End**
- Buttons: "Open the live app", "Next project".

---

## 4. Page load

No preloader. Content shows at once.

| Time | Event |
|---|---|
| 0 ms | Background and back button show. |
| 150 ms | The 10 letters of "NameGenius" drop in as keycaps, one every 60 ms. Each keycap presses down and plays a click (`playSound`). |
| 800 ms | Label, line and meta fade in. |
| 1000 ms | Hero frame does one CRT power-on. |
| 1400 ms | Scroll is free. Input is never blocked. |

Reduced motion: show all at 0 ms. No click sounds if sound is off.

---

## 5. Transitions in detail

### 5.1 Dither dissolve (default section boundary)

- A canvas covers the top of the next section. Size: 160 x 90 cells, scaled up with `image-rendering: pixelated`.
- Each cell has a threshold from an 8 x 8 Bayer matrix.
- Scroll progress `p` goes from 0 to 1 while the section moves from 90% to 40% of the viewport height.
- A cell is hidden when its threshold is below `p`.
- Color: the page background. Light and dark mode both work.
- Scroll-linked. No lock. Scrolling back reverses it.
- Cost: draw on scroll with `requestAnimationFrame`. Redraw only when `p` changes by 0.02.
- Drive `p` with a GSAP ScrollTrigger (`scrub: 1`). See section 5.6.

### 5.2 Domain check (section heads)

- The head shows `name.ng` in mono type, with a pill.
- Pill states, 500 ms each: `checking` (3 pixel dots), then `Open` (green) or `Taken` (red, only on the problem section).
- The body of the section starts 200 ms after the pill settles.
- It plays once.

### 5.3 CRT power-on (screens)

- Start: a 2 px bright line, centered.
- 0 to 280 ms: the line widens to full width.
- 280 to 520 ms: the line grows to full height.
- 520 to 800 ms: brightness falls from 1.6 to 1.
- On flow steps, the old screen turns off in reverse (150 ms) before the new one turns on.

### 5.4 Cat and enemy accents (3 places)

| Place | What happens |
|---|---|
| Hero to problem | The cat runs along a thin ground line. Its x position follows scroll progress. It stops at the problem head. |
| Game section | One enemy (mantis) walks in place on its boss card. 4-frame loop. |
| Game to build | The cat stands left of the divider and fires one bolt. The bolt crosses the line. A hit spark shows on the terminal. The terminal then types. Plays once. |

Rules: the cat is at most 64 px tall. No cat anywhere else. No enemy anywhere else. No game sounds on scroll.

### 5.5 Scroll model

- Use Lenis from `src/components/nobroker-new/lenisStore.js`. Do not create a second one.
- Flow section is sticky. It pins while the 4 steps change. It never locks the wheel.
- No scroll gates on this page.

### 5.6 Research: how others do section transitions

Both libraries are already in `package.json`: `gsap ^3.15.0` and `animejs ^4.5.0`. No new package is needed.

Patterns that people use (GSAP ScrollTrigger and anime.js `onScroll`):

| Pattern | How | Use here |
|---|---|---|
| Pinned, scrubbed timeline | Pin one container. Scrub one timeline across the steps. | Flow section (4 screens) |
| Clip-path or mask reveal on scrub | Pin a wrapper. Scrub the mask of the inner element. The mask is isolated, so it stays smooth. | Dither dissolve (mask is a canvas, same idea) |
| Slide-over | The old section stays pinned (`pinSpacing: false`). The next section scrolls over it. | Problem to Flow, Game to Build |
| One trigger per section | `fromTo` from "section top enters" to "section top reaches top". | Domain check heads |
| Batch | `ScrollTrigger.batch()` groups items that enter at the same time. | Boss cards, git lines |
| anime.js `onScroll` | `autoplay: onScroll({ enter, leave, sync })` drives a timeline by scroll. `sync` can be a number for smoothing. | Optional. Option names differ between sources. Check the installed 4.5 source first. |

Rules from the performance guides:
1. Animate `transform` and `opacity` only. No `top`, `left`, `width`, `height`.
2. Do not mix your own DOM reads and writes with animation calls.
3. Pin only what must pin. Each pin makes a new layer.
4. Use `scrub: 1` (smooth) and not `scrub: true`. A raw scrub feels abrupt.
5. Call `ScrollTrigger.refresh()` after images load. Do not call it on every resize.
6. Kill every trigger and tween when the page closes.
7. Respect `prefers-reduced-motion`.
8. Test the pin on mobile. Transformed parents can break pinning.

Tool choice (one job for each):
- **GSAP ScrollTrigger:** everything that follows scroll (dither mask, flow pin, slide-over, batch).
- **anime.js:** one-time sequences (keycap drop, domain-check pill, CRT power-on, cat shot). The site already uses it.
- **Lenis + GSAP:** feed Lenis scroll into `ScrollTrigger.update`. Use the one Lenis from `lenisStore.js`.
- Do not use two libraries on the same element.

Sources: GreenSock CodePen demos (pinned scrub, clip-path), the anime.js `onScroll` docs, GreenSock `gsap-performance` and `gsap-scrolltrigger` skill files. These results were mostly demos. Builders must check the options in the installed versions.

---

## 6. Character assets

The cat (Arabella) and the enemies are not image files. They are plain canvas drawing functions in `DomainGameEngine.jsx`. They use only `ctx` calls and their own arguments, so they can be copied.

**Version rule: use the version that is live on Vercel.**
- The live bundle is `assets/index-B10dEUNe.js`. The local `dist/` is an older build (`index-bGi4f0Qm.js`). Do not use `dist/`.
- `DomainGameEngine.jsx` in the working folder has uncommitted changes (the November pixelfx pass). Do not copy from the working file.
- Copy from git: `git show 130efcc:PALS-CCode/PALS-CCode/namegenius/src/components/DomainGameEngine.jsx`. This is the last commit that changed the file (2026-09-24). Check the result against the live app (below).

Functions to copy (line numbers are in the working file, names are the same in git):

| Function | Use |
|---|---|
| `renderCatSprite(ctx, x, y, isGrounded, vy, frameCounter, isDead, accessory, hitFlash)` | Cat run and shoot. Pass `accessory = null`. |
| `renderMantisSniper(ctx, mob, ...)` | Mantis on the boss card |
| `renderBoss*` functions (6) | Optional boss portraits on the cards |

Haiku tasks:
1. **T2a.** Create `src/components/namegenius/sprites/gameSprites.js`. Copy the functions above from git commit `130efcc`. Export them. Copy no other game code. If a function needs a helper, copy the helper. Add a one-line comment with the commit id.
2. **T2b.** Make `SpriteCanvas.jsx`: a small `<canvas>` that calls one function each animation frame, at 1x or 2x pixel scale with `image-rendering: pixelated`.
3. **T2c.** Check: take one screenshot of the cat and one of the mantis from the live app Lab (Sprite Inspector). Take one screenshot of the copied sprites in a test page. They must look the same. If they differ, stop and tell the user. Then read the sprite from the live bundle instead.
4. **T2d.** Extract the git screenshots for design changes 1 and 2 (section 1A) to `public/namegenius/history/`. Convert to WebP.

ascii-magic assets: none needed.

---

## 7. Files

New:
- `src/components/NameGeniusCasePage.jsx`: shell, Lenis, section order.
- `src/components/namegenius/`: `NgHero.jsx`, `NgProblem.jsx`, `NgFlow.jsx`, `NgGame.jsx`, `NgBuild.jsx`, `NgLearned.jsx`, `NgEnd.jsx`.
- `src/components/namegenius/motion/`: `DitherDissolve.jsx`, `DomainCheckHead.jsx`, `CrtOn.jsx`, `CatRun.jsx`, `CatShot.jsx`, `KeycapTitle.jsx`.
- `src/data/namegeniusData.js`: all copy and lists.
- `public/namegenius/`: screens, mantis, cat.

Changed:
- `src/App.jsx`: add the route.
- `src/data/portfolioData.js`: add the project.
- `src/components/WorkGrid.jsx`: show the card if it is not data-driven.
- `src/components/playground/PlaygroundPage.jsx`: remove card 3.
- `tests/ai-playground.spec.js`: remove the NameGenius checks.

Limits: `PORTFOLIO_STRUCTURE_LOCK.md` rules apply (`max-w-6xl`, `zoom: 0.85`, divide mouse values by zoom). No new packages. No iframe of the live app.

---

## 8. Tasks (in order, one commit each)

| # | Model | Task | Done when |
|---|---|---|---|
| T1 | Haiku | Convert screens to WebP: `d01`, `d02`, `d05`, `d07`, `d09`, `d12`, `d13`. Max 1600 px wide. | 7 files, each under 250 KB |
| T2 | Haiku | Character code and history screenshots (section 6, T2a to T2d). | `gameSprites.js` renders cat and mantis like the live app. 30 history WebP files. |
| T3 | Haiku | Write `namegeniusData.js` from section 3. | File exports one object |
| T4 | Sonnet | Shell, route, back button, Lenis, empty sections. | Route opens and closes |
| T5 | Sonnet | Motion parts: `DitherDissolve`, `DomainCheckHead`, `CrtOn`, `KeycapTitle`. | Each works in a test section |
| T6 | Sonnet | Sections 0, 1, 2. | Matches sections 4 and 5 |
| T7 | Sonnet | `CatRun`, `CatShot`, sections 3, 4. | Cat shows in 2 places only |
| T8 | Sonnet | Sections 5, 6. | Page ends cleanly |
| T9 | Haiku | Move the card (WorkGrid, Playground, test). | Home shows card. Playground does not. |
| T10 | Sonnet | One check pass (section 9). | All checks pass |

Builders: use the ponytail skill. Read this plan, not the audit.

---

## 9. Checks (one pass at the end)

1. One Playwright test: open the route, see 7 section ids, no console errors. Open Playground: NameGenius card is gone.
2. 3 screenshots: desktop top, desktop flow, mobile top. Look once.
3. unslop check once. Fix only clear problems.
4. Load once with `prefers-reduced-motion`. All content shows.

---

## 10. Open questions

- **Q1.** Are the 3 "Learned" points in section 3 right? Is the Gemini version "3.7"?
- **Q2.** Are the 3 design changes in section 1A correct as dated lines with screenshots and no reasons?

### What "DNS lookup" means (for Q1)

NameGenius finds out if a domain is free by asking the internet's address book (DNS): "does `lumen.com` have an address?" If there is no address, the app shows "Open".

The problem: a person can own a domain and not give it an address. The app then shows "Open" for a domain that is owned. So "Open" means "probably free". You confirm at the registrar.

The page could say this in one line, in "Learned": "Open means probably free. Confirm at the registrar." It is honest. It is also optional. Say no and it is not on the page.
