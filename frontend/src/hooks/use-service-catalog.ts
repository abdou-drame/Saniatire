import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { ServiceTariff } from "@/types/api";

export type CatalogCategorie = "consultation" | "laboratoire" | "acte";

/**
 * Prestations actives de la structure, choisies par le personnel soignant.
 * Liste vide = la structure n'a pas de prix détaillés : les écrans gardent
 * alors leur fonctionnement d'origine (LOINC, tarif unique).
 */
export function useServiceCatalog(categorie: CatalogCategorie, enabled = true) {
  return useQuery({
    queryKey: ["service-catalog", categorie],
    queryFn: async () => {
      const { data } = await api.get<{ data: ServiceTariff[] }>("/service-catalog", { params: { categorie } });
      return data.data;
    },
    enabled,
    staleTime: 60_000,
  });
}
