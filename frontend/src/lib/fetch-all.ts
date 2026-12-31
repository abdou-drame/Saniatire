import { api } from "@/lib/api";
import type { Paginated } from "@/types/api";

const PAGE_SIZE = 500;

/**
 * Charge toutes les pages d'une liste. Le serveur découpe par 15 par défaut
 * alors que DataTable pagine, trie et filtre côté écran : ne lire que la
 * première page faisait disparaître les lignes suivantes sans le signaler.
 */
export async function fetchAllPages<T>(url: string, params: Record<string, unknown> = {}): Promise<Paginated<T>> {
  const { data: first } = await api.get<Paginated<T>>(url, { params: { ...params, per_page: PAGE_SIZE } });
  const rows = [...first.data];

  let next = first.links?.next;
  for (let page = 2; next; page++) {
    const { data } = await api.get<Paginated<T>>(url, { params: { ...params, per_page: PAGE_SIZE, page } });
    rows.push(...data.data);
    next = data.links?.next;
  }

  return { ...first, data: rows };
}
