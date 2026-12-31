import { useQuery } from "@tanstack/react-query";
import { fetchAllPages } from "@/lib/fetch-all";
import type { Patient } from "@/types/api";

/** Répertoire patients complet : la recherche de cet écran filtre côté client. */
export function usePatients() {
  return useQuery({
    queryKey: ["patients", "list"],
    queryFn: async () => (await fetchAllPages<Patient>("/patients")).data,
  });
}
