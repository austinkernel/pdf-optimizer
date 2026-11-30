import { describe, it, expect } from "vitest";
import { composition } from "../src/composition";
import { addSaved, readSaved, resetSaved, type KeyValueStore } from "../src/savings";
import type { ImageInfo } from "../src/engine/types";

const img = (colorClass: ImageInfo["colorClass"], storedBytes: number) => ({ colorClass, storedBytes }) as ImageInfo;

describe("storage composition bar", () => {
  it("splits the file into image classes and text & structure, summing to 1", () => {
    const segs = composition({ fileBytes: 1000, images: [img("color", 500), img("gray", 200), img("bilevel", 100)] });
    expect(segs.map((s) => s.key)).toEqual(["color", "gray", "bilevel", "structure"]);
    expect(segs.find((s) => s.key === "structure")!.bytes).toBe(200);
    expect(segs.reduce((a, s) => a + s.fraction, 0)).toBeCloseTo(1, 6);
  });
  it("drops empty segments and handles image-free files", () => {
    expect(composition({ fileBytes: 500, images: [] })).toEqual([{ key: "structure", label: "Text & structure", bytes: 500, fraction: 1 }]);
  });
  it("clamps when image bytes exceed the file size (malformed files)", () => {
    const segs = composition({ fileBytes: 100, images: [img("color", 300)] });
    expect(segs).toHaveLength(1);
    expect(segs[0]).toMatchObject({ key: "color", bytes: 100, fraction: 1 });
  });
  it("groups CMYK/indexed images as 'Other images'", () => {
    expect(composition({ fileBytes: 1000, images: [img("other", 400)] })[0].label).toBe("Other images");
  });
});

describe("on-device savings counter", () => {
  const memory = (): KeyValueStore & { data: Map<string, string> } => {
    const data = new Map<string, string>();
    return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v), removeItem: (k) => void data.delete(k) };
  };
  it("accumulates, ignores non-positive or invalid values, and resets", () => {
    const s = memory();
    expect(readSaved(s, "k")).toBe(0);
    expect(addSaved(1_000_000, s, "k")).toBe(1_000_000);
    expect(addSaved(-5, s, "k")).toBe(1_000_000);
    expect(addSaved(Number.NaN, s, "k")).toBe(1_000_000);
    expect(addSaved(500.7, s, "k")).toBe(1_000_500);
    resetSaved(s, "k");
    expect(readSaved(s, "k")).toBe(0);
  });
  it("keeps separate totals per key (live vs preview app)", () => {
    const s = memory();
    addSaved(10, s, "pdfopt.savedBytes:/pdf-optimizer/");
    addSaved(99, s, "pdfopt.savedBytes:/pdf-optimizer/preview/");
    expect(readSaved(s, "pdfopt.savedBytes:/pdf-optimizer/")).toBe(10);
  });
  it("survives blocked or corrupt storage", () => {
    const broken: KeyValueStore = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("quota");
      },
      removeItem: () => {},
    };
    expect(readSaved(broken, "k")).toBe(0);
    expect(addSaved(5, broken, "k")).toBe(0);
    expect(readSaved({ getItem: () => "garbage", setItem() {}, removeItem() {} }, "k")).toBe(0);
    expect(readSaved(null, "k")).toBe(0);
  });
});
