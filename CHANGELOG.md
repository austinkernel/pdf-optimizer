# Changelog

## 0.6.0: visual polish
### Added
- **Frosted sticky top bar** (blur + translucent background, safe-area
  padding), so scrolled content never sits behind the status bar.
- **Fade above the sticky Compress bar**, so cards fade out instead of being
  cut off.
- **Compact document hero** on the loaded-document screen: name, size, page
  and image count, and a colour-coded storage bar with legend (colour /
  grayscale / B&W images vs text & structure, from data already measured
  during analysis).
- **"Document details" drawer** holding page size, scanned pages, PDF
  version, image details and text & features. "Before you compress" notes
  are a slim drawer that opens by itself for signatures, encryption or
  JavaScript.
- **Swipe curtain** in the sample preview, now the default view: a draggable
  before/after divider over one page. Drag anywhere at Fit, or the handle
  when zoomed, so the page can still be panned; arrow keys move it too.
  Pages are fitted by their real aspect ratio in every view (no empty white
  bands), and 2×/4× zoom doubles or quadruples the fitted page.
- **Home screen**: ambient glow behind the icon (theme accent), a
  "100% Offline · On-Device" badge, and an **on-device savings counter**. It
  counts once per result, when a compressed copy is actually saved or
  shared, and is stored as a single number in localStorage, separately for
  the live and preview apps. It can be reset in App info.
- **Motion**: gentle squish on the icon while compressing, a shimmer on the
  progress bar, a ~400 ms count-down from the original to the compressed
  size, and a pop-in percentage badge. All are disabled under
  `prefers-reduced-motion: reduce`.
### Changed
- Results hero: the compressed size is the headline, with the original
  struck through and the percentage as a badge.
- Privacy note in App info now says exactly what is kept on the device:
  the chosen profile and the space-saved total, never documents.
### Tests
- Unit: storage composition (sums, empty segments, clamping, other
  colour spaces) and savings counter (accumulate, invalid values, per-app
  keys, reset, blocked or corrupt storage).
- e2e 59/59 on iPhone and Pixel 7 profiles:
  - sticky frosted top bar; offline pill; savings counter after a save,
    and reset;
  - hero + storage bar; details drawer; profiles above the fold; Compress
    fade;
  - swipe curtain default, aspect-ratio fit, divider drag, side-by-side
    still available, 2× zoom;
  - count-down final value, badge animation, Reduce Motion.

## 0.5.0: sample preview, passwords, Android share
### Added
- **Sample preview** ("Preview a sample page"): compresses one page on a
  one-page copy and shows it next to the original. Side by side / original /
  compressed views, zoom Fit/2×/4× with synced scrolling, live profile
  switching, previous/next page, and the measured byte size of that page's
  images. The original document is never modified.
- **Password-protected PDFs**: password prompt and wrong-password message.
  Output keeps the same password by default ("Keep the password" switch).
  Verification reopens the output with the right password. Results show
  "password kept/removed".
- **Android share target**: installed on Android, the app appears in the
  share sheet for PDFs. The service worker stores the file briefly in the
  app's Cache Storage; the page reads it once and deletes it.
### Changed
- Export diagnostics moved to App info & updates → Troubleshooting.
### Fixed
- **The live and preview apps deleted each other's offline cache** (shared
  origin, same name prefix), breaking the other app offline until its next
  update. Cache names now include the service-worker scope.
- Sample viewer no longer runs a second, identical sample after the first.
### Tests
- Unit: sample page (render, measured bytes, input untouched) and passwords
  (missing, wrong, kept, removed, sample on a locked file).
- e2e 42/42 on iPhone and Pixel 7 profiles: sample viewer, password flow,
  share-sheet flow (file handed over on-device, deleted after pickup, never
  reaches the server).
- Preview isolation 13/13, including "live app still works offline after
  the preview installed" (failed before the fix).

## 0.4.1: cleaner results screen
### Changed
- **Results screen reorganised.** The result, a "✓ Verified: all N checks
  passed" pill, the file name and the Save button come first and fit on the
  first screen. Verification (opens by itself if a check fails), Details
  (sizes, settings, per-image decisions) and More (Download, Export
  diagnostics, network counters) are collapsible. "Try another profile" and
  "New PDF" sit side by side.
- Download is the main button only where the browser cannot share files.
  Elsewhere it is "Download instead" under More.
- Analysis screen: Images and Text & features are collapsible, with
  one-line summaries.
- Shorter "already well compressed" message.
### Tests
- e2e (26/26 on iPhone and Pixel 7 profiles): verification collapsed by
  default with the pill shown; Save button within the first screen.

## 0.4.0: Android, orange theme, quieter updates, preview app
### Added
- A preview app (orange icon, "PREVIEW" banner) served under `/preview/`,
  built from the `next` branch, so upcoming changes can be tried on the phone
  before release. It has its own name, icons, manifest and service worker
  scope, and works offline like the live app.
- `ROADMAP.md`: working on, planned, ideas and done.
- **Android-ready wording and install help.** "this device" instead of
  "this iPhone". In a browser, the home screen shows an **Install app**
  button where available (Android Chromium browsers), Android menu steps
  otherwise, or iPhone Share → Add to Home Screen steps. Hidden once
  installed.
### Changed
- **Orange accent and icon** for the live app (light `#C2410C` with white
  text, 5.2:1 contrast; dark `#FF8A3D` with dark text, 8.9:1).
- **Preview restyled** in muted blue-gray: flat icon with PREVIEW band,
  striped monospace banner, slate accent (`#5B6B7D` / `#A5B4C6`).
- **Updates live in a collapsed "App info & updates" section** (merged with
  the old "Privacy & app info"). The centered update popup is gone. When a new
  version has downloaded, a small blue "Update ready" badge appears next to
  the section title (even while it is collapsed), and **Install update now**
  is inside. "Updating…" shows while a download is in progress. Update
  checks still run at launch, on return to the foreground and every 30 min.
- The live app's service worker no longer answers requests under `/preview/`;
  otherwise it would serve the live app in place of the preview.
- The web manifest is generated at build time (live and preview variants).
- Deploy workflow publishes `main` at the site root and `next` under
  `/preview/` when that branch exists.
### Tests
- e2e runs on iPhone and Android (Pixel 7) profiles: 24/24 each, including
  orange accent, install help per platform and device-neutral wording.
- Unit: platform detection (iPhone, iPad desktop mode, Mac, Android
  browsers, Windows).
- e2e (21/21): updates hidden by default; simulated release shows the badge
  (also collapsed), no popup, and Install update now reloads.
- `npm run e2e:preview` (10 checks), including a check that removing the
  service worker fix makes it fail.

## 0.3.0: updates and diagnostics
### Added
- **Reliable update checks.** iOS resumes Home Screen apps instead of
  relaunching them, so 0.2.0 kept running after 0.2.1 was deployed. The app
  now checks at launch, every time it returns to the foreground (at most once
  a minute), and every 30 minutes while open.
- **Update popup** in the middle of the screen when a new version is
  downloaded, with "Update now" and "Later" (or ✕). It never appears during
  a compression; it waits until the job ends.
- **App & updates section**, visible without opening anything: version,
  update status ("Up to date (checked 7:10 PM)", "Downloading update…",
  "Update ready to install", offline or error), and a **Check for updates** /
  **Install update now** button.
- **Export diagnostics** on the analysis and results screens. A
  structure-only report (pages, images: pixels, encoding, DPI, JPEG quality,
  chroma; features as counts; last compression decisions and checks)
  excludes the file name, metadata values, text, link targets and image
  content. It is shown in full before sharing, via Share / Save as text
  file or Copy.
### Changed
- The small update bar at the top is replaced by the popup.
### Tests
- Unit: the diagnostics report contains structure and never metadata
  values, text or link targets.
- e2e (19/19):
  - a manual check reports up to date;
  - a simulated new release shows the popup, which can be dismissed,
    reinstalled from Settings, and reloads into the new version;
  - the diagnostics dialog is structure-only.

## 0.2.1: fixes from first on-device test
### Fixed
- **Save to Files saved a text file** containing the PDF's name. The share
  sheet was given a `title` along with the file, and iOS shared it as a
  separate text item. The app now shares the file only.
- **Balanced gave 0% on a real 103 MB phone-style scan.** MuPDF's JPEG
  encoder always writes 4:4:4 (full-resolution colour), so re-encoding 4:2:0
  phone/scanner JPEGs could not beat the originals.
### Changed
- JPEG encoding now uses **mozjpeg** (WASM, Apache-2.0): 4:2:0 colour,
  trellis quantisation, optimised Huffman tables, standard quantisation
  tables (so quality numbers keep their IJG meaning). It falls back to
  MuPDF's encoder for images over 40 MP or on encoder failure.
- Sources that are already 4:2:0 stay 4:2:0. Balanced and Compact use
  4:2:0. High Quality keeps 4:4:4 for full-colour sources.
- The codec loads at worker startup, so processing still makes zero network
  requests.
- The analysis screen shows each image's colour sampling (4:2:0 / 4:4:4).
- The no-reduction message explains why, and suggests Compact.
- **Photo-sized pages** (e.g. 59.5 × 79.3 in from iOS photo-to-PDF, where
  each photo sits at 72 DPI) are now judged at Letter size for downsampling.
  Before, the real 103 MB file reported 72 DPI and was never downsampled;
  its 12–48 MP photos are 366–519 DPI at Letter size. Page dimensions are
  unchanged. The analysis shows both values.
- **Fresh engine per compression job:** the worker is recycled after each
  job, because MuPDF's WASM heap never shrinks and fragments (measured: about
  +35 MB per job with 12 MP photos). Within a job, images are processed
  largest first.
- Network counters now measure from the moment the document reaches a ready
  engine. The e2e test also asserts the whole session makes only same-origin
  GET requests with no bodies.
### Measured (synthetic fixtures, same verification as before)
- Colour lossless scan: Balanced −88% → −92%, Compact −97.1% → −97.9%.
- q97 JPEG scan: High −12% → −43%, Balanced −68% → −79%,
  Compact −92% → −94.5%.
- q75 JPEG scan: Compact −39% → −55%.
- Phone-style q92 4:2:0 scan: Balanced 0% → −7%, Compact −77%.
- iPhone photo→PDF, 12 MP q93 on a 72 DPI page: Balanced −17%, Compact −90.5%.
- iPhone photo→PDF, 24 MP q93: Balanced −85%, Compact −97%.

## 0.2.0 — Milestone 2 (proof of concept)
### Added
- PWA (React + TypeScript + Vite), installable, works offline via a
  generated precache service worker.
- MuPDF/WASM engine in a Web Worker:
  - analysis: pages, geometry, rotation, images, effective DPI, JPEG quality
    estimate, text layer, links, outline, annotations, forms, signatures,
    encryption, PDF/A, JavaScript, layers;
  - in-place JPEG recompression of colour and grayscale images, with
    area-average downsampling;
  - structural optimization: deduplication, object streams, compression;
  - post-save verification: reopen and render, page count, geometry,
    rotation, text hash, links, annotations, outline, blank-page and coarse
    visual checks.
- Four profiles: Lossless, High Quality, Balanced, Compact.
- Cancellation (worker termination), duplicate-job guard, wake lock, typed
  errors.
- Results screen with verification checklist, rename, Save/Share, Download,
  and in-app network request counters.
- Vitest suite (38 tests) with generated scan fixtures, a pdf.js
  cross-check, a benchmark, and a headless-Chromium end-to-end test.
- CI and GitHub Pages deployment workflows. AGPL-3.0 license.

## 0.1.0 — Milestone 1
- Feasibility report and engine experiments.
