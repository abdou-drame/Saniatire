import { describe, expect, it } from "vitest";
import { contentBounds, hasWhiteBackground, isFullBleed, lightenColors, removeWhite } from "@/lib/logo-image";

type Color = [number, number, number, number];
const WHITE: Color = [255, 255, 255, 255];
const CLEAR: Color = [0, 0, 0, 0];
const NAVY: Color = [20, 40, 120, 255];

/** Image 12×12 : un carré de couleur de 4×4 en (5, 3) sur un fond. */
function picture(background: Color, color: Color = NAVY) {
  const data = new Uint8ClampedArray(12 * 12 * 4);
  for (let y = 0; y < 12; y++) {
    for (let x = 0; x < 12; x++) {
      data.set(x >= 5 && x < 9 && y >= 3 && y < 7 ? color : background, (y * 12 + x) * 4);
    }
  }
  return { data, width: 12, height: 12 };
}
const at = (data: Uint8ClampedArray, x: number, y: number) => [...data.slice((y * 12 + x) * 4, (y * 12 + x) * 4 + 4)];

describe("logo-image", () => {
  it.each([["blanches", WHITE], ["transparentes", CLEAR]])("ignore les marges %s", (_, background) => {
    expect(contentBounds(picture(background))).toEqual({ x: 5, y: 3, width: 4, height: 4 });
  });

  it("signale une image vide", () => expect(contentBounds(picture(WHITE, WHITE))).toBeNull());

  it("reconnaît le type de fond", () => {
    expect(hasWhiteBackground(picture(WHITE))).toBe(true);
    expect(isFullBleed(picture(WHITE))).toBe(false);
    expect(isFullBleed(picture(CLEAR))).toBe(false);
    expect(isFullBleed(picture([200, 30, 30, 255]))).toBe(true);
  });

  it("retire le fond blanc sans toucher au dessin", () => {
    const out = removeWhite(picture(WHITE));
    expect(at(out, 0, 0)[3]).toBe(0);
    expect(at(out, 6, 4)).toEqual(NAVY);
  });

  it("éclaircit une couleur foncée en gardant sa teinte", () => {
    const [r, g, b] = lightenColors(new Uint8ClampedArray(NAVY));
    expect(b).toBeGreaterThan(200);
    expect(b).toBeGreaterThan(g);
    expect(g).toBeGreaterThan(r);
    expect([...lightenColors(new Uint8ClampedArray([0, 0, 0, 255]))][0]).toBeGreaterThan(200);
    expect([...lightenColors(new Uint8ClampedArray([250, 240, 200, 255]))]).toEqual([250, 240, 200, 255]);
  });
});
