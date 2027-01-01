const API_ORIGIN =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/api$/, "") ??
  (import.meta.env.PROD ? "https://api.salihahealth.com" : "http://127.0.0.1:8000");

/** Adresse du logo envoyé par la structure, ou null si elle n'en a pas. */
export function structureLogoUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (path.startsWith("http")) return path;
  return `${API_ORIGIN}/storage/${path}`;
}

/** Mots trop courants pour distinguer une structure d'une autre. */
const GENERIC_WORDS = new Set([
  "cabinet", "centre", "clinique", "hopital", "laboratoire", "pharmacie", "polyclinique", "structure",
  "medical", "medicale", "sante", "de", "du", "des", "la", "le", "les", "l", "d", "et",
]);

/** Une ou deux lettres pour une structure sans logo : « Clinique Les Palmiers » donne « P ». */
export function structureInitials(name: string): string {
  const words = name.split(/[\s'’\-./]+/).filter(Boolean);
  const plain = (word: string) => word.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  const distinctive = words.filter((word) => !GENERIC_WORDS.has(plain(word)));
  return (distinctive.length > 0 ? distinctive : words)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");
}
