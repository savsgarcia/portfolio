# Portfolio — Saul García

Static personal portfolio: plain HTML, CSS and JavaScript, no build step. Hosted on Vercel at saulgarcia.design; `.vercelignore` keeps notes, docs, tests and tooling out of the deployment.

- `index.html` — structure and content (Work and Experience in the menu; About is no longer in the menu but still opens at `#about`; views switched by URL hash)
- `styles.css` — design tokens and layout (desktop ≥1681px with the sidebar, small desktop 1025–1680px, tablet 700–1024px, phone <700px; at 1680px and below the sidebar becomes the top bar and hamburger menu). From 700 to 1024px content sits in a centered 720px column (`--gutter` grows with the screen); the top bar and open menu stay full width with 40px side margins. Work, at every size: a hero, then the four projects one below the other (no tabs).
  - Hero (`.hero`): the h1 "Designing clarity for high-stakes, data-dense software." (Fraunces 300, `clamp(40px, min(4.4vw, 8vh), 96px)` from 1025px, 48px tablet, 40px phone; "clarity" in the green accent; "high-stakes," and "data-dense" never break), the line "Most recently simplifying clinical workflows at Oracle." and a paragraph with the three industries in bold. To the right, past a dotted vertical line, the portrait (`assets/img/saul.webp`, circular) with the caption "Saul García, Product designer"; on phones the portrait sits under the text, next to its caption, below a dotted horizontal line. The hero never fills the screen: the first project always shows below it.
  - Projects (`.cases` > `article.case`, `id="case-<key>"`, in `index.html`, not built by JS): 01 Order sets, 02 VIU, 03 Volana, 04 AI-assisted order entry (under NDA, always last, no link). Each has its image in a wide rounded panel (2:1 from 1025px, 16:10 tablet, 4:3 phone; the image centered near the top, the panel crops the bottom) washed in the project's color and with a soft glow of that color behind it (`--glow` on the article: `#DCC3D2`, `#F8F5EC`, `#DDE0FC`, `#DCE8E1`; the glow is a `box-shadow`, so it never causes sideways scroll). Under it, from 1025px, two columns: the industry tag (`.project-tag`: Healthcare, Insurance, Fintech, Healthcare), the title (`h2.display`) and a line "01 · Order sets · Oracle" on the left; the description and See case study on the right. Below 1025px it is one column. Titles: `clamp(40px, min(3.6vw, 7vh), 72px)` desktop, up to 56px small desktop, 40/44px tablet, 36/40px phone (`text-wrap: balance`)
- `script.js` — view routing, mobile menu, the hero intro, cases appearing on screen, and Back to work (scrolls to the project)
- `live.js` — a live loop on Volana's Work image: the real product drawn over the image (a finger drags the loan slider, rates a member and taps Ver detalles); where the panel crops the image, the view pans to follow it; its redrawn amounts use Roboto 500, loaded only for the digits. The other projects show their static desktop image. The image keeps its alt text; the loop is `aria-hidden`, pauses on hover, keyboard focus, off screen, in a hidden tab and with the pause button (top right of its panel, `aria-pressed`), and never starts with reduced motion
- `assets/img/` — project images and portrait (exported from Figma)
- `assets/og/` — 1200×630 share images (Open Graph / Twitter tags in each page's `<head>`, absolute URLs on saulgarcia.design); `assets/cv/` — resume PDFs (EN, ES): EN is linked from the sidebar, both from About (`#about`)
- `tests/` — Playwright tests, run on every `.html` page:
  - `a11y.spec.js` — axe + the accessibility rules below, at desktop (1920px), laptop (1440px), tablet and phone sizes
  - `a11y.spec.js` also checks the Work h1 and project h2s, that About is not in the menu, and that Back to work scrolls to the project
  - `layout.spec.js` — no horizontal scroll at 360, 390, 834, 1024, 1100, 1280, 1440 and 1920px
  - `links.spec.js` — every internal link, image, stylesheet, script and `#section` link exists (external links are not visited)
  - `pages.js` — shared helpers: finds every page and hash view, opens a page

Analytics: Umami Cloud (no cookies, no personal data, so no cookie banner). The script is in the `<head>` of every page with `data-domains="saulgarcia.design"`, so only the live site is counted (local runs, tests, Vercel previews and the GitHub Pages copy are not). Clicks are tracked with `data-umami-event="Name"` (plus `data-umami-event-<key>="value"` for details) on the link or button itself; new pages need the same script tag. Events: Nav, Resume (`lang`: en / es), See case study (`project`), Email, LinkedIn (`from: experience` for the link below the last job on tablet and phone), Back to work, Contents, Validation version, Annotations switch, See raw data, Next case study (`from`, `to`). Interactive pieces in case studies carry `data-interaction="name"` and send Interaction seen (half of it in view) and Interaction used (first pointer, key or scroll inside it), once each per page view, with `interaction` and `case`: tour, flowchart, options, compare (Order sets); raw-data, version, annotations (VIU); roles, trust, phone-scroll (Volana); next-card on every case study. Case studies also send reading events from `case-study.js` (each once per page view, with `case`): Read depth (`depth`: 25 / 50 / 75 / 100), Section reached (`section`), Time on case (`seconds`: 30 / 60 / 180, counted only while the tab is visible). Umami's own visit duration stops at the last page view, so a case study read and then closed shows 0 seconds; Time on case covers that.

Motion: one language, set in `styles.css` (`--ease`, `--dur-short` 150ms, `--dur-medium` 250ms, `--dur-long` 500ms). On the first visit of the session to Work (no hash or `#work`, and not when coming back from a case study), the hero's own text writes itself in place: the title word by word, "clarity" turning from the text color to green, then the Oracle line and the paragraph word by word a little faster, then the portrait; the first project appears after it (about 5s, timeline in `script.js`). Nothing covers the page and the text stays where it is (`has-intro` set in the `<head>`, `sessionStorage` `intro-seen`; words are `inline-block` spans so the lines never move when it ends; `intro-done` keeps Work from fading in again as a view until the view changes). Any click, key, scroll or touch shows everything at once, and it never runs with reduced motion. Each project settles in as it reaches the screen (`.js-reveal` / `.is-in`, `--dur-long`). Back to work from a case study scrolls Work to that project, already in place (`sessionStorage` `from-case`, set by `case-study.js`, read by `script.js`; `scroll-margin-top` keeps it under the top bar). Views fade in when switched (`view-in`); a case study page rises in from below when it opens (`cs-page-in` on `.cs-main`, 700ms); case study blocks settle in as they reach the screen (`.cs-reveal`, `case-study.js`); impact numbers (`.cs-stat`) count up once, with the final value in a visually hidden span; the Order sets tour changes screens without animation. With `prefers-reduced-motion` nothing moves: the JS effects don't start and every transition or animation is near-instant. Tests run with reduced motion, so pages are checked at rest.

Brand: "saúl garcía" in lowercase Fraunces 400 (32/32px in the sidebar, 22.3/22px in the top bar, as wide as "Product designer", letter-spacing −2%), with "Product designer" below. Nav links: Fraunces 28/32px, no letter-spacing, 8px apart; the current page has the green underline.

Design source: Figma file "Portfolio", page "Moodboard". Fonts: Fraunces (display), Inter (text), IBM Plex Mono (labels).

## Running the tests

```bash
npm install
npx playwright install chromium
npm run test:a11y
```

The tests serve the site on port 4173, open every page (and every hash view of `index.html`) at desktop, tablet and phone sizes, and fail on any axe violation (WCAG 2.1 A/AA + best practices) or any break of the rules below. New `.html` pages are picked up automatically. The same tests run on every pull request through GitHub Actions (`.github/workflows/a11y.yml`).

## Accessibility (required in every PR)

- Semantic landmarks: header, nav (with aria-label), main, footer.
- One h1 per page; sections use h2 in order. No skipped heading levels.
- "Skip to content" link as the first focusable element.
- Active nav item uses aria-current="page"; active case section uses aria-current="true".
- Never remove focus outlines without a visible :focus-visible replacement.
- No custom tabindex values other than 0 or -1.
- Index links move focus to the target heading (tabindex="-1") and use scroll-margin-top.
- Tested/Final control: buttons with aria-pressed. Annotations switch: role="switch" with aria-checked.
- Dialogs: native <dialog>, trap focus, close with Esc, return focus to the trigger.
- Auto-advancing gallery: pause button, pauses on hover/focus, respects prefers-reduced-motion.
- Every image has meaningful alt text; decorative images use alt="".
- Text contrast at least 4.5:1 (3:1 for large text and UI components).

### How the current site meets these rules

- Landmarks: `<header class="site-header">` wraps the top bar and the sidebar (it uses `display: contents`, so it does not change the layout). `<footer class="site-footer">` holds "Last update"; on desktop it is fixed to the bottom of the sidebar.
- Headings: each view has one `h1` (Work: the hero title; Experience: visually hidden "Experience"; About: its headline). Project titles and job titles are `h2`.
- The project copy (title, description, CTA) has a single interactive element: the "See case study" link. The whole block is clickable through the stretched-link pattern (`.cta--stretched::after` covers `.project-copy`). On hover (or when the link has focus) the project title gets a thin underline, only for projects with a case study. Never add click handlers, `role`, or `tabindex` to headings, paragraphs or container divs to make an area clickable; use a real `<a href>` with a stretched `::after` instead. A test checks for click listeners on the panel and its ancestors.
- Case studies live in `case-studies/<name>/index.html` and share `case-studies/case-study.css` and `case-studies/case-study.js`:
  - A 5px reading progress bar in the green accent runs across the top of the window (`.cs-progress`, added by `case-study.js`, `aria-hidden`, follows the scroll without animation). Section eyebrow dots are grey and light up green with a soft halo while their section is the current one (`.is-current`, set with the Contents `aria-current`).
  - Each case study ends with a Next case study link in a `nav` (order: Order sets → VIU → Volana, looping): one white card across the column with a preview of the next case's Work image on its color (decorative, `alt=""`) and the label, the title at 24/32px and the client and sector; image on top on phones, side by side from 700px. Back to work is only in the header.
  - Sidebar on desktop with Back and a Contents index. About (project, client, team, timeline) is the first block of the Overview, above "01. Overview": a row of label/value pairs with labels in the eyebrow's mono style above each value. Below 1100px only "Back" stays in the header, fixed top-left; it gets a blurred background only once the page scrolls (`.is-scrolled`); the Contents index is hidden (no section navigation on tablet and phone). Index links move focus to the section heading (`tabindex="-1"`, `scroll-margin-top`); the section on screen gets `aria-current="true"`.
  - Start of every case study: the hero image (a teaser: its bottom fades out into the band, the same in every case study, flat screenshots included) sits 40px below the top (72px below 1100px, under Back) on a full-width band fading from `#F8F5EC` to the page background that ends halfway down the Overview card (`--cs-band`, set by `case-study.js`), and the Overview card has a 2px yellow (`#E4DF4F`) accent line fading in and out across its top-left 30% (`.cs-overview::before`).
  - Content column: 1040px (12 columns, centered) for images, screenshots and grids; paragraphs are capped at 640px (`.cs-section p`), titles at 14em.
  - Validation controls: sticky at the top on desktop. Below 1100px they are a bar fixed to the bottom edge that slides in (`.is-docked`, toggled by `case-study.js`) from when the first screenshot enters the screen until the section ends, and whenever a control has keyboard focus.
  - Validation: Tested/Final buttons with `aria-pressed`; "Show annotations" is `role="switch"` with `aria-checked`. Notes are an ordered list after each screenshot: floating over it from 1280px, a numbered list below it on smaller screens. Note and marker positions come from Figma as percentages (`--x/--y` marker, `--nx/--ny` note, optional `--w` width).
  - "See raw data" opens a native `<dialog>` (focus trapped, Esc closes, focus returns to the button). Below 700px it opens as a bottom sheet with the screenshot first.
  - Per case study: `--cs-hero-bg` (the top band, a very light tint of the project's color; Order sets `#F6EEF2`), `--cs-accent-line` (the Overview line, in the project's color from Work) and `--cs-hero-fade` (where the hero fades; 82% for device mockups). Order sets is the exception: its hero is the full screen at full opacity, no fade, at most the content column and at least 40px from each side.
  - Order sets (`case-studies/order-sets/`) adds `tour.js` (a click-through walkthrough: one screen at a time, chapters, a 44px green hotspot button per step, notes in the Final note style, Back/Next, a native `<dialog>` for the before/after) and `flow.js` (one interactive flowchart: lanes and Yes/No are real buttons with `aria-pressed`, the outcome is written below in an `aria-live` paragraph; opens fitted, zooms with + / −). Screens come from the uploaded 3840px PNGs, converted to 2880px WebP.
- Volana (`case-studies/volana/`) is a short case study: no validation module. Its persona card uses the shared `.cs-persona` styles in `case-study.css`. `volana.css` adds:
  - Volana's blue (`--cs-hero-bg`, `--cs-accent-line`, `--cs-chip-bg`).
  - Constraints (`.vo-constraints`): a grid of short blocks, three per row from 1100px, two from 700px.
  - Customer journey (`.vo-journey`): phases with two steps each. On desktop the steps are columns aligned with nested subgrids; below 1100px they are cards grouped by phase. Feelings are an emoji (decorative) plus the word on one dashed horizontal line.
  - Two paths (`.vo-paths`): an SVG where a shared start splits into a rising and a sinking path. The SVG is `aria-hidden`; the same steps are lists, visible below 700px and visually hidden above.
  - Phone frames (`.vo-phone`): screens rendered from HTML and exported as WebP. The status bar and a tab bar or main button stay fixed (the button 40px above the bottom, in the 375px scale); the screen scrolls inside as a focusable region (`tabindex="0"`, `role="region"`, a label); the button is `aria-hidden` because the screen's alt text describes it. `volana.js` hides the button while the screen scrolls and shows it again when scrolling stops or reaches the end.
  - Screen switches (`.vo-roles`): a segmented control with `aria-pressed` above one phone; `volana.js` shows the matching screen. Without JavaScript both screens show.
  - Impact (`.vo-wins`): short lines with an accent border, instead of a number.
  - Process photos have faces blurred.
- The index links, Tested/Final control, annotations switch, dialogs and gallery rules apply to the case study pages when they are built.
