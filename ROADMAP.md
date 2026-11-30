# Roadmap

What's being worked on, what's planned, and what's done. New work is built
on the `next` branch and tried in the preview app before release (see
[docs/DEVELOPMENT.md](docs/DEVELOPMENT.md#releases-and-the-preview-app)).

## Working on (in `next`)

Slowly working on the coolest shit. 
No deadlines, no promises—just vibes. 

**Visual Polish & UX** (built and tested on `next`; try it in the preview app):
- [x] Frosted sticky top bar that respects the iPhone status bar, and a soft fade above the sticky **Compress** bar.
- [x] Compact document hero (name, size, pages) with a colour-coded storage bar showing what the file is made of; all detailed rows moved into one **Document details** drawer so the profiles sit above the fold.
- [x] Sample preview opens in a full-width **Swipe** before/after curtain with a draggable handle; Side by side / Original / Compressed still available; pages fitted by their real aspect ratio (no empty white bands); Fit/2×/4× zoom kept.
- [x] Home screen: soft glow behind the icon, a "100% Offline · On-Device" badge, and an on-device "space saved" counter (resettable in App info).
- [x] Gentle processing animation and a quick count-down of the final size with a pop-in percentage badge; all motion turns off with Reduce Motion.

## Planned

- [ ] **Custom settings**: JPEG quality, maximum DPI, grayscale and black-and-white options, with sensible defaults.
- [ ] **Smaller black-and-white scans** (CCITT Group 4). Needs a custom MuPDF build.
- [ ] **Colour spaces and masks** now left unchanged (CMYK, Indexed, images with transparency): handle where it is safe.
- [ ] **Per-page SSIM report** and page-by-page comparison in the results.
- [ ] **Multiple PDFs at once** (batch).
- [ ] **Custom app icon** (see [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md#app-icon)).
- [ ] **"Fit under X MB" auto-dialer**: target-size presets (5 MB / 10 MB / 25 MB) plus a custom slider; samples pages to pick the best quality and DPI that lands under the target.
- [ ] **Artifact "X-Ray" in the sample preview**: a pixel-difference heatmap overlay to check that text stays sharp.
- [ ] **One-tap "Scan Glow-Up"**: optional paper whitening and shadow cleanup on scan images, for cleaner scans and smaller files.
- [ ] **"Privacy Nuke" toggle**: strip PDF author/creator/timestamps, JPEG EXIF/GPS metadata inside images, and incremental-save history.
- [ ] **Instant size estimates on profile cards**: a quick background sample of a heavy page on load, to show an estimated output size per profile.
- [ ] **Quick page surgery before compressing**: a thumbnail grid to delete blank or unwanted pages and rotate sideways scans.

## Ideas, not committed

- Merge, split, rotate, reorder and remove pages.
- Convert photos to PDF.
- Extract images from a PDF.
- Metadata inspection and removal.
- On-device OCR for scans that have no text layer (adds roughly 10–20 MB).
- A saved-presets list and a statistics-only compression history.

## Done

- **0.5.0**: sample page preview (side by side, zoom, live profile switching); password-protected PDFs (password kept by default); Android share-to-app; diagnostics moved to Troubleshooting; live/preview offline caches no longer clash.
- **0.4.1**: cleaner results screen (save first, verification and details tap-to-open); collapsible analysis sections.
- **0.4.0**: Android-ready wording and install help; orange theme; updates in a collapsed "App info & updates" section with an "Update ready" badge (no popup); preview app (blue-gray) and roadmap.
- **0.3.0**: reliable update checks, update popup (since replaced), Export diagnostics.
- **0.2.1**: Save to Files fix, mozjpeg 4:2:0 encoder, photo-sized page handling, fresh engine per job.
- **0.2.0**: working offline PWA: analysis, four profiles, in-place compression, verification, Save/Share.
- **0.1.0**: feasibility research.

## Known limitations

See [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md#known-limitations).
