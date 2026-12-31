/** Minuscules sans accents, pour qu'une recherche « glycemie » trouve « Glycémie ». */
export function normalizeSearch(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}
