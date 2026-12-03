# NameGenius project page: audit + brief for Opus

Status: Phase 1 prep done. No development. Hand this file to Opus 5.5 for planning.

## 1. Goal

Add a NameGenius project page to the main site (hash route, like `#/project/nobroker`). Move it out of AI Playground. Frame it as design engineering: one person designed, built, shipped and iterated a product, and the page shows how.

Audience: recruiters (skim in 60 s, want proof of range) and any visitor (want something that feels made, not templated).

## 2. Where everything lives

| What | Path |
|---|---|
| Shipped app (Vite + React 19 + Tailwind 3), live at https://namegenius-lilac.vercel.app | `C:\Users\suman\Projects\namegenius\PALS-CCode\PALS-CCode\namegenius` |
| Earlier Next.js build (RDAP verify pipeline, Vastu mode, Ledger design) | `C:\Users\suman\Projects\namegenius` (root: `app/`, `lib/`, `components/`) |
| Vanilla prototype, design comps, pixelfx lib | `...\PALS-CCode\PALS-CCode\{index.html,design/,pixelfx/}` |
| Course prompts (Product Anatomy live sessions LS2 to LS4), PRD | `C:\Users\suman\Downloads\LS2-*, LS3-*, LS4-*, NameGenius_PRD.docx` |
| Claude session logs (Nov 2026, pixelfx game polish) | `C:\Users\suman\.claude\projects\C--Users-suman-Projects-namegenius\*.jsonl` |
| Cursor session logs (Sept 2026, design and build) | `C:\Users\suman\.cursor\projects\c-Users-suman-Projects-namegenius\agent-transcripts\` (2 sessions, not yet read) |
| Current playground card | `src/components/playground/PlaygroundPage.jsx` (Card 3, ~line 244), `tests/ai-playground.spec.js` (asserts the card, must update when moved) |
| Thumbnail | `public/namegenius-thumbnail.png` |
| Reference page pattern in this repo | `src/App.jsx` (hash routing), `src/components/NoBrokerCaseNewPage.jsx`, `src/components/nobroker-new/*` (`motion-bits.jsx`, `lenisStore.js`), `src/data/portfolioData.js` |

## 3. Written sources (already readable)

- `namegenius/PROJECT_LOG.md`: architecture, 7-question discovery modal, API setup, decisions (Sept 24).
- `namegenius/CLEANUP_LOG.md`: Sept 19 cleanup (dead files, 66 MB zip, 53 screenshots removed, build green on 4,572 modules).
- `PRODUCT.md` (root): users, positioning, 4-state availability, generate-then-verify, Vastu constraints, brand voice.
- `FLOWS.md`, `PRD.md`: flow diagrams (Mermaid), phased scope.
- `docs/research/vedic-vastu-naming-research.md`: 79 KB research behind Vastu mode.
- `PALS-CCode/CLAUDE.md`: lab layout, conventions, "keep these" behaviors.
- Git: 27 commits, 2026-09-08 to 2026-09-26.

## 4. Journey reconstructed from git + logs

1. Sept 7-8. PRD and flows. Next.js build. "Ledger design system", register world, TLD selector, Vastu register. Reverted to soft cards/pills/Geist, added dark theme.
2. Sept 17. Full Neo-Pop + skeuomorphic hardware overhaul. Tactile console, Web Audio mechanical clicks.
3. Sept 18. NG-01 pocket gadget hero. Retro game bolted on: blaster, 6-boss campaign, pixel sprites, biomes, hardware keycaps (JUMP/FIRE).
4. Sept 19. Cleanup pass, removed dead files.
5. Sept 23. Groq LLM via Vercel Edge, DoH domain availability resolver, 7-question discovery console as modal.
6. Sept 24. Branding (favicons, inverted logo), PROJECT_LOG written.
7. Sept 26. Mobile/tablet responsive pass. Agentation tool removed.
8. Nov 4. pixelfx pass on the game: first attempt too heavy, user pushed back, rescaled to match game style, new boss attack patterns.
9. Dec 3. Move to portfolio as a project page.

## 5. What the page can show (evidence exists)

| Topic | Evidence | Confidence |
|---|---|---|
| Product framing: "names you can own", verified before shown | PRODUCT.md | High |
| 4-state availability (never round up to available) | PRODUCT.md | High (but see section 7, Next.js build) |
| Design language pivots: Ledger, then soft cards, then neo-skeuomorphic hardware | git log, design/*.html, CLEANUP_LOG | High |
| Tactile UI + synthesized audio | `utils/audio.js` (17 KB), tokens in PROJECT_LOG | High |
| 7-question discovery console | `DiscoveryDrawer.jsx`, PROJECT_LOG section 4A | High |
| Hardware hero gadget, intro power switch | `HeroHardwareGadget.jsx`, `IntroPowerSwitch.jsx` | High |
| Retro game, 6 bosses, sprite lab | `DomainGameEngine.jsx` (283 KB), `TestingLab.jsx`, `cyber-mantis/` | High |
| pixelfx collab and the "too heavy, retune to game style" correction | Nov 4 session logs | High |
| Storyboard walkthrough modal | `StoryboardCanvas.jsx` | Medium (not opened) |
| Vastu mode research | research doc, PRODUCT.md | High, but only in Next.js build |
| Page-load / section transitions in the app | not audited yet | Unknown |

## 6. Gaps to close before design

1. **No screenshots or recordings exist.** Capture from the live URL with Playwright: hero (gadget idle + powered), results, discovery modal, compare, game, sprite lab. Desktop + mobile. Short clips for gadget and game.
2. **Illustrations**: what the user means by "illustrations used" in NameGenius is unconfirmed. Candidates: sprites (`cyber-mantis/`, game backgrounds `public/game/*.jpg`), logo mark, grain texture, pixelfx contact sheets. Ask the user which are theirs vs generated.
3. **Cursor transcripts** (Sept) hold the design-decision reasoning. Opus or a Haiku reader should skim them for 5-8 quotable decisions.
4. **LS2-LS4 prompt files** show the phased course structure. Confirm how much of that to credit on the page.

## 7. Facts that conflict, resolve before writing copy

- PROJECT_LOG says results come from Groq (`/api/generate`). Nov 15 session summary says "deterministic local generator, not an AI API". Check `src/utils/geminiClient.js` and `api/generate.js` for what actually runs.
- PRODUCT.md describes RDAP verify-then-show in the Next.js build. The shipped Vite app uses Dynadot/DNS-over-HTTPS (`api/availability.js`). Pick the shipped build as the source of truth, mention the Next.js build only as an earlier iteration.
- Vastu mode: confirmed scope in PRODUCT.md, check whether it exists in the shipped build. Do not claim it unless it does.
- Existing card copy says "Check the availability of the domains" and test file asserts it.

## 8. Decisions Opus owns (output: a plan, not code)

1. Page structure and section order (lean; suggested 6 to 8 sections).
2. Narrative spine: design-engineering story, not a feature tour.
3. Layout system, reuse vs diverge from `nobroker-new` components.
4. Page-load behavior and section reveal choreography.
5. Section-to-section transitions and scroll model (Lenis already in repo).
6. Illustration and sprite motion: how each appears, what triggers it.
7. Content per section, with source file for each claim.
8. Which parts show live (iframe/embedded demo) vs recorded clip vs still. Weigh performance, the game is a 283 KB component.
9. Routing and removal from Playground; test updates.
10. Task split for Sonnet/Haiku execution.

Constraints from this repo: `PORTFOLIO_STRUCTURE_LOCK.md` (max-w-6xl, zoom 0.85, hero geometry untouched). Mouse math must divide by zoom.

## 9. Tool map (who uses what)

| Need | Tool | Phase |
|---|---|---|
| Plan, spec | superpowers brainstorming, writing-plans; Matt Pocock grilling (stress-test the plan) | 1 |
| Design direction | design-taste-frontend, impeccable | 1-2 |
| Motion decisions | animate, emil-design-eng, find-animation-opportunities | 1-2 |
| Component search | 21st (`mcp__plugin_21st_21st__search`, `get_inspiration`) | 1 research |
| Smallest change discipline | ponytail | 3 build |
| Anti-slop check | unslop + jury | 3 end |
| Test | playwright-skill, existing `tests/` | 3 |
| Capture assets | playwright-skill against the live URL | before 1 |

Model split: Opus 5.5 plans and reviews. Sonnet builds sections. Haiku reads transcripts, captures screenshots, moves files.

## 10. Draft prompt for Opus (Phase 1 kickoff)

> You are the planner for a NameGenius project page on my portfolio (D:\antigravity projects\portfolio). Read `docs/namegenius-page/00-audit-and-opus-brief.md` first. Do not write code.
>
> Produce `docs/namegenius-page/01-plan.md` covering: section list with a one-line purpose each; per-section content with the source file behind every claim; page-load sequence; scroll and transition model between sections; illustration/sprite motion rules; what is live, recorded or still; component reuse from `nobroker-new`; file-level task list tagged Sonnet or Haiku; risks.
>
> Voice: a product designer doing design engineering. Cover what the product is, how it was built, the order things were made, and what was learned (design pivots, the pixelfx "too heavy" correction). Lean: enough detail to prove depth, nothing padded. Audience: recruiters first, curious visitors second.
>
> Before planning, use the 21st tools to find 3 to 5 high-quality components relevant to a project page and say which you would adopt and why. Use the grilling skill on your own plan once, then revise. Resolve or flag the conflicts in section 7.

## 11. Captures (done 2026-12-03, from the live URL, Edge via Playwright)

Folder: `docs/namegenius-page/captures/`. Scripts: `docs/namegenius-page/scripts/capture*.cjs` (use `channel: 'msedge'`; bundled Chromium 1248 not installed).

| File | Shows |
|---|---|
| `load-0150ms` to `load-4000ms` (6 frames) | Page load. 150 ms blank, by 400 ms fully drawn. No preloader in the live app. Intro power switch not seen on first load. |
| `d01-home`, `d02-gadget` | Hero: "Brand names you can own.", NG-01 purple pocket console with the cat game running in auto tour |
| `d03-game-playing`, `d04-game-later` | Game states. `d04` shows the Easy/Hard difficulty dialog (a mid-play popup) |
| `d05-console` | Domain Synthesizer: have-name / start-from-brief, TLD keycaps, description, competitors, tone |
| `d06-brief-filled` | NOT captured (script failed); redo if wanted |
| `d07-results`, `d07b-results-full` | Results for "Lumen": exact matches, 14 variations, filter bar, cards with extension matrix |
| `d09-discovery`, `-02`, `-04`, `-07` | 7-step Diagnostic Console modal (steps 1, 2, 4, 7) |
| `d10-compare`, `d11-saved` | Compare bench, Saved list (empty states) |
| `d12-lab` | Testing Lab: console duel, blaster arsenal, 6 bosses with HP, sprite inspector tab |
| `d13-storyboard` | "How NameGenius works" modal: the $75,000 .com problem, naming principles |
| `m01-home`, `m02-home-full` | Mobile 390 px @2x |
| (no video) | Removed. Models cannot watch video and it wastes tokens. Opus reads text + at most ~6 stills; clips for the live page are made later, at build time. |

Not captured: card detail dossier modal (click target not found), compare with two names selected, sprite inspector tab, intro power switch.

### New findings from captures (add to section 7)

- Results for "Lumen": 18 names, nearly everything shown as **Taken** (all 4 exact matches, all 14 variations; several cards `.com` taken). This contradicts the PRODUCT.md promise "only verified-available names shown". Shipped app shows taken names with an Open/Taken extension matrix. Page copy must describe what the shipped app does.
- Generated names (Smalllabs, Prism, Cadence) look like the deterministic local generator, not an LLM. Supports the Nov 15 summary. Still check `api/generate.js` for whether Groq is called.
- Hero copy says "Verified registrar data" and "real-time registrar check". Confirm what is real vs mocked before repeating it.
- Lab boss roster (security-themed): Megabyte Squatter Mecha 55 HP, Toxic Phishing Hydra 85, DDoS Swarm Titan 120, DNS Hijacker Prime 165, Ransomware Dreadnought 220, Zero-Day Overlord 300. Good material for the "I added a game" story and the pixelfx pass.
