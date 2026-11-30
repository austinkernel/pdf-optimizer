import type { AnalysisReport } from "./engine/types";

export type SegmentKey = "color" | "gray" | "bilevel" | "otherImages" | "structure";

export interface Segment {
  key: SegmentKey;
  label: string;
  bytes: number;
  /** Share of the whole file, 0–1. */
  fraction: number;
}

const LABELS: Record<SegmentKey, string> = {
  color: "Color images",
  gray: "Grayscale images",
  bilevel: "B&W images",
  otherImages: "Other images",
  structure: "Text & structure",
};

/**
 * What makes up the file, for the storage bar: stored image bytes per colour
 * class, and everything else (text, fonts, page structure). Empty segments are
 * dropped. Fractions sum to 1 (images can never exceed the file size here).
 */
export function composition(r: Pick<AnalysisReport, "fileBytes" | "images">): Segment[] {
  const total = Math.max(1, r.fileBytes);
  const bytes: Record<SegmentKey, number> = { color: 0, gray: 0, bilevel: 0, otherImages: 0, structure: 0 };
  for (const i of r.images) {
    const k: SegmentKey = i.colorClass === "other" ? "otherImages" : i.colorClass;
    bytes[k] += i.storedBytes;
  }
  const imageBytes = bytes.color + bytes.gray + bytes.bilevel + bytes.otherImages;
  // Shared image objects are counted once, so this only overflows on malformed files; clamp anyway.
  const scale = imageBytes > total ? total / imageBytes : 1;
  (["color", "gray", "bilevel", "otherImages"] as const).forEach((k) => (bytes[k] = Math.round(bytes[k] * scale)));
  bytes.structure = Math.max(0, total - (bytes.color + bytes.gray + bytes.bilevel + bytes.otherImages));
  return (Object.keys(LABELS) as SegmentKey[])
    .filter((k) => bytes[k] > 0)
    .map((k) => ({ key: k, label: LABELS[k], bytes: bytes[k], fraction: bytes[k] / total }));
}
