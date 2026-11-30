import { useEffect, useRef, useState } from "react";
import type { EngineClient } from "../engine/client";
import { EngineFailure } from "../engine/client";
import { optionsFor, PROFILES, PROFILE_ORDER } from "../engine/profiles";
import type { ProfileId, SampleResult } from "../engine/types";
import { formatBytes, formatMs, percent } from "../format";

type Mode = "swipe" | "side" | "original" | "compressed";
const MODE_LABEL: Record<Mode, string> = { swipe: "Swipe", side: "Side by side", original: "Original", compressed: "Compressed" };
const ZOOMS = [1, 2, 4] as const;

/**
 * Compresses one page with the selected profile and shows it next to the
 * original, so quality can be judged before running the whole file. Everything
 * happens on-device; the page images exist only as object URLs while open.
 */
export function SampleViewer({
  engine,
  file,
  password,
  profile,
  onProfileChange,
  onClose,
}: {
  engine: EngineClient;
  file: File;
  password?: string;
  profile: ProfileId;
  onProfileChange: (p: ProfileId) => void;
  onClose: () => void;
}) {
  // Which page to sample: null = the most image-heavy page. Only user navigation changes it,
  // so receiving a result never triggers another sample.
  const [request, setRequest] = useState<{ page: number | null }>({ page: null });
  const [result, setResult] = useState<SampleResult | null>(null);
  const [urls, setUrls] = useState<{ original: string; compressed: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>("swipe");
  const [zoom, setZoom] = useState<(typeof ZOOMS)[number]>(1);
  const left = useRef<HTMLDivElement>(null);
  const right = useRef<HTMLDivElement>(null);
  const syncing = useRef(false);
  // Size of the viewing area, to fit the page by its real aspect ratio (no empty white bands).
  const viewRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = viewRef.current;
    if (!el) return;
    const measure = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);
  // Swipe curtain: divider position as a fraction of the visible width, and the scroll offset.
  const [split, setSplit] = useState(0.5);
  const [scrollLeft, setScrollLeft] = useState(0);
  const curtainRef = useRef<HTMLDivElement>(null);
  const curtainScroll = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    engine
      .sample(file, optionsFor(profile), request.page ?? result?.pageIndex ?? null, password)
      .then((r) => {
        if (cancelled) return;
        const next = {
          original: URL.createObjectURL(new Blob([r.original.png as Uint8Array<ArrayBuffer>], { type: "image/png" })),
          compressed: URL.createObjectURL(new Blob([r.compressed.png as Uint8Array<ArrayBuffer>], { type: "image/png" })),
        };
        setUrls((old) => {
          if (old) {
            URL.revokeObjectURL(old.original);
            URL.revokeObjectURL(old.compressed);
          }
          return next;
        });
        r.original.png = new Uint8Array(0); // the Blobs hold the images now
        r.compressed.png = new Uint8Array(0);
        setResult(r);
      })
      .catch((e) => {
        if (cancelled) return;
        setError(e instanceof EngineFailure && e.code === "memory" ? "Not enough memory to render this page." : `Couldn't make a sample: ${(e as Error).message}`);
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile, request]);

  // Free the page images when the viewer closes.
  useEffect(
    () => () => {
      setUrls((old) => {
        if (old) {
          URL.revokeObjectURL(old.original);
          URL.revokeObjectURL(old.compressed);
        }
        return null;
      });
    },
    [],
  );

  // Keep both panes on the same spot when zoomed in side by side.
  const sync = (from: HTMLDivElement | null, to: HTMLDivElement | null) => {
    if (!from || !to || syncing.current) return;
    syncing.current = true;
    to.scrollLeft = from.scrollLeft;
    to.scrollTop = from.scrollTop;
    requestAnimationFrame(() => (syncing.current = false));
  };

  const aspect = result ? result.original.width / Math.max(1, result.original.height) : 0.77;
  /** Page width that fits a pane of the given size at "Fit", scaled by the zoom level. */
  const fitWidth = (paneW: number, paneH: number) => Math.max(1, Math.floor(Math.min(paneW, paneH * aspect))) * zoom;

  const pane = (which: "original" | "compressed", ref: React.RefObject<HTMLDivElement | null>, other: React.RefObject<HTMLDivElement | null>) => {
    const panes = mode === "side" ? 2 : 1;
    const paneW = (box.w - (panes - 1) * 6) / panes;
    const width = fitWidth(paneW, box.h - 24);
    return (
      <div className="sample-pane">
        <div className="sample-label">{which === "original" ? "Original" : "Compressed"}</div>
        <div className="sample-scroll" ref={ref} onScroll={() => sync(ref.current, other.current)}>
          {urls && <img src={urls[which]} alt={`${which} page`} style={{ width: `${width}px` }} draggable={false} />}
        </div>
      </div>
    );
  };

  // Swipe: the compressed page underneath, the original on top, clipped at the divider.
  const stageW = fitWidth(box.w, box.h);
  const stageOffset = Math.max(0, (box.w - stageW) / 2); // page centred when narrower than the view
  const clipPx = split * box.w - stageOffset + scrollLeft; // divider position on the page
  const clipPct = Math.max(0, Math.min(100, (clipPx / stageW) * 100));
  const moveSplit = (clientX: number) => {
    const rect = curtainRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    const lo = stageOffset / rect.width;
    const hi = (stageOffset + Math.min(stageW, rect.width)) / rect.width;
    setSplit(Math.max(lo, Math.min(hi, (clientX - rect.left) / rect.width)));
  };
  const dragProps = {
    onPointerDown: (e: React.PointerEvent) => {
      dragging.current = true;
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      moveSplit(e.clientX);
    },
    onPointerMove: (e: React.PointerEvent) => dragging.current && moveSplit(e.clientX),
    onPointerUp: () => (dragging.current = false),
    onPointerCancel: () => (dragging.current = false),
  };
  const curtain = (
    <div className="curtain" ref={curtainRef}>
      <div className="curtain-scroll" ref={curtainScroll} onScroll={(e) => setScrollLeft((e.target as HTMLDivElement).scrollLeft)}>
        <div className="curtain-stage" style={{ width: `${stageW}px`, height: `${Math.round(stageW / aspect)}px` }}>
          {urls && (
            <>
              <img src={urls.compressed} alt="compressed page" draggable={false} />
              <img
                className="curtain-original"
                src={urls.original}
                alt="original page"
                draggable={false}
                style={{ clipPath: `inset(0 ${100 - clipPct}% 0 0)` }}
              />
            </>
          )}
        </div>
      </div>
      {/* At Fit the whole page is a drag surface; zoomed in, only the handle drags so the page can still be panned. */}
      {zoom === 1 && <div className="curtain-drag-surface" {...dragProps} aria-hidden="true" />}
      <div
        className="curtain-handle"
        style={{ left: `${split * 100}%` }}
        role="slider"
        aria-label="Before and after divider"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(clipPct)}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") setSplit((v) => Math.max(0, v - 0.05));
          if (e.key === "ArrowRight") setSplit((v) => Math.min(1, v + 0.05));
        }}
        {...dragProps}
      >
        <span className="curtain-line" />
        <span className="curtain-knob">‹ ›</span>
      </div>
      <span className="curtain-tag left">Original</span>
      <span className="curtain-tag right">Compressed</span>
    </div>
  );

  const saved = result ? result.imageBytesBefore - result.imageBytesAfter : 0;
  const o = optionsFor(profile);

  return (
    <div className="sample-sheet" role="dialog" aria-modal="true" aria-labelledby="sample-title">
      <div className="sample-header">
        <h2 id="sample-title">{result ? `Sample: page ${result.pageIndex + 1} of ${result.pageCount}` : "Sample page"}</h2>
        <button type="button" className="btn-link" onClick={onClose}>
          Done
        </button>
      </div>

      <div className="chips" role="radiogroup" aria-label="Profile">
        {PROFILE_ORDER.map((id) => (
          <button key={id} type="button" role="radio" aria-checked={id === profile} className={`chip${id === profile ? " on" : ""}`} disabled={loading} onClick={() => onProfileChange(id)}>
            {PROFILES[id].label}
          </button>
        ))}
      </div>

      <div className="sample-controls">
        <div className="segmented" role="radiogroup" aria-label="View">
          {(["swipe", "side", "original", "compressed"] as Mode[]).map((m) => (
            <button key={m} type="button" role="radio" aria-checked={mode === m} className={mode === m ? "on" : ""} onClick={() => setMode(m)}>
              {MODE_LABEL[m]}
            </button>
          ))}
        </div>
        <div className="segmented small" role="radiogroup" aria-label="Zoom">
          {ZOOMS.map((z) => (
            <button key={z} type="button" role="radio" aria-checked={zoom === z} className={zoom === z ? "on" : ""} onClick={() => setZoom(z)}>
              {z === 1 ? "Fit" : `${z}×`}
            </button>
          ))}
        </div>
      </div>

      <div className={`sample-view ${mode}`} aria-busy={loading} ref={viewRef}>
        {loading && <div className="sample-loading">Compressing this page…</div>}
        {error && <div className="notice notice-error">{error}</div>}
        {!error && mode === "swipe" && curtain}
        {!error && (mode === "side" || mode === "original") && pane("original", left, right)}
        {!error && (mode === "side" || mode === "compressed") && pane("compressed", right, left)}
      </div>

      {result && !error && (
        <div className="sample-stats">
          <div>
            Images on this page: {formatBytes(result.imageBytesBefore)} → <strong>{formatBytes(result.imageBytesAfter)}</strong>
            {saved > 0 ? ` (−${percent(saved / Math.max(1, result.imageBytesBefore))})` : " (unchanged)"}
          </div>
          <div className="choice-sub">
            {o.jpegQuality === null ? "Images untouched" : `JPEG q${o.jpegQuality}${o.downsampleAboveDpi ? `, above ${o.downsampleAboveDpi} DPI reduced to ${o.downsampleToDpi}` : ""}`} · made in{" "}
            {formatMs(result.elapsedMs)}. Measured on this page only; the full result appears after compressing.
          </div>
        </div>
      )}

      <div className="sample-nav">
        <button type="button" className="btn btn-secondary" disabled={loading || !result || result.pageIndex === 0} onClick={() => setRequest({ page: (result?.pageIndex ?? 1) - 1 })}>
          ‹ Previous page
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={loading || !result || result.pageIndex >= result.pageCount - 1}
          onClick={() => setRequest({ page: (result?.pageIndex ?? -1) + 1 })}
        >
          Next page ›
        </button>
      </div>
    </div>
  );
}
