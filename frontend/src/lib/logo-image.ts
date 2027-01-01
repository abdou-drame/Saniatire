/** Pixels RGBA d'une image (sous-ensemble d'ImageData, facile à construire dans un test). */
export interface Pixels {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

const WHITE = 244;
/** Hauteur et largeur utiles du menu, doublées ou triplées pour les écrans denses. */
const OUTPUT = { width: 560, height: 216 };
const MAX_SOURCE = 1200;

const whiteness = (data: Uint8ClampedArray, i: number) => Math.min(data[i], data[i + 1], data[i + 2]);

/** Fond blanc opaque : les quatre coins sont blancs. */
export function hasWhiteBackground({ data, width, height }: Pixels): boolean {
  return [0, width - 1, (height - 1) * width, height * width - 1].every(
    (pixel) => data[pixel * 4 + 3] > 250 && whiteness(data, pixel * 4) >= WHITE,
  );
}

/** Image pleine (photo, fond coloré) : ni marge ni fond à retirer, ses couleurs se suffisent. */
export function isFullBleed(pixels: Pixels): boolean {
  const { data, width, height } = pixels;
  return (
    !hasWhiteBackground(pixels) &&
    [0, width - 1, (height - 1) * width, height * width - 1].every((pixel) => data[pixel * 4 + 3] > 250)
  );
}

/** Zone réellement dessinée, sans les marges blanches ou transparentes ; null si l'image est vide. */
export function contentBounds(pixels: Pixels) {
  const { data, width, height } = pixels;
  const white = hasWhiteBackground(pixels);
  let left = width, top = height, right = -1, bottom = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      if (data[i + 3] <= 16 || (white && whiteness(data, i) >= WHITE)) continue;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
    }
  }
  return right < 0 ? null : { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
}

/** Éclaircit une couleur foncée en gardant sa teinte et ses dégradés. */
function lighten(r: number, g: number, b: number): [number, number, number] {
  const max = Math.max(r, g, b) / 255;
  const min = Math.min(r, g, b) / 255;
  const lightness = (max + min) / 2;
  const target = Math.max(lightness, 0.5 + lightness * 0.2);
  if (target === lightness) return [r, g, b];
  if (max === min) {
    // Noir et gris : du texte, qu'on rend presque blanc.
    const grey = Math.max(lightness, 0.85) * 255;
    return [grey, grey, grey];
  }
  const from = 1 - Math.abs(2 * lightness - 1);
  const to = 1 - Math.abs(2 * target - 1);
  const shift = (channel: number) => (target + ((channel / 255 - lightness) * to) / from) * 255;
  return [shift(r), shift(g), shift(b)];
}

/** Rend transparent le fond blanc, en gardant des bords lissés sans liseré. */
export function removeWhite({ data, width, height }: Pixels): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(data);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      // Un pixel de bord mélange le blanc et la couleur voisine la plus
      // franche : l'écart entre les deux donne sa transparence.
      let strongest = 255;
      let touchesWhite = false;
      for (let ny = Math.max(0, y - 2); ny <= Math.min(height - 1, y + 2); ny++) {
        for (let nx = Math.max(0, x - 2); nx <= Math.min(width - 1, x + 2); nx++) {
          const value = whiteness(data, (ny * width + nx) * 4);
          if (value < strongest) strongest = value;
          if (value >= WHITE) touchesWhite = true;
        }
      }
      if (!touchesWhite) continue;
      const own = whiteness(data, i);
      const alpha = strongest >= WHITE || own >= 252 ? 0 : (255 - own) / (255 - strongest);
      out[i + 3] = alpha * 255;
      if (alpha === 0) continue;
      for (let c = 0; c < 3; c++) out[i + c] = 255 - (255 - data[i + c]) / alpha;
    }
  }
  return out;
}

/** Éclaircit les couleurs foncées, invisibles sur le menu sombre. */
export function lightenColors(data: Uint8ClampedArray): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(data);
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 0) continue;
    [out[i], out[i + 1], out[i + 2]] = lighten(data[i], data[i + 1], data[i + 2]);
  }
  return out;
}

function canvasOf(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Canvas indisponible");
  context.imageSmoothingQuality = "high";
  return { canvas, context };
}

async function loadImage(blob: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(blob);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Recadre le logo sur son dessin et en prépare une version par thème. */
export async function prepareLogo(blob: Blob): Promise<{ light: string; dark: string }> {
  const image = await loadImage(blob);
  // Un SVG sans dimensions annonce 0.
  const naturalWidth = image.naturalWidth || 512;
  const naturalHeight = image.naturalHeight || 512;
  const ratio = Math.min(1, MAX_SOURCE / Math.max(naturalWidth, naturalHeight));
  const source = canvasOf(Math.max(1, Math.round(naturalWidth * ratio)), Math.max(1, Math.round(naturalHeight * ratio)));
  source.context.drawImage(image, 0, 0, source.canvas.width, source.canvas.height);

  const whole = source.context.getImageData(0, 0, source.canvas.width, source.canvas.height);
  const bounds = contentBounds(whole);
  if (!bounds) throw new Error("Logo vide");

  const scale = Math.min(1, OUTPUT.width / bounds.width, OUTPUT.height / bounds.height);
  // Un pixel de marge, pour que les bords du dessin restent lissés.
  const width = Math.round(bounds.width * scale) + 2;
  const height = Math.round(bounds.height * scale) + 2;
  const { canvas, context } = canvasOf(width, height);
  const white = hasWhiteBackground(whole);
  if (white) {
    context.fillStyle = "#fff";
    context.fillRect(0, 0, width, height);
  }
  context.drawImage(source.canvas, bounds.x, bounds.y, bounds.width, bounds.height, 1, 1, width - 2, height - 2);
  if (isFullBleed(whole)) {
    const url = canvas.toDataURL();
    return { light: url, dark: url };
  }

  const drawn = context.getImageData(0, 0, width, height);
  const light = white ? removeWhite(drawn) : drawn.data;
  const toUrl = (data: Uint8ClampedArray<ArrayBuffer>) => {
    context.putImageData(new ImageData(data, width, height), 0, 0);
    return canvas.toDataURL();
  };
  return { light: toUrl(new Uint8ClampedArray(light)), dark: toUrl(lightenColors(light)) };
}
