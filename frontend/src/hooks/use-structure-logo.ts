import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { prepareLogo } from "@/lib/logo-image";

/**
 * Logo de la structure connectée, recadré et décliné pour les deux thèmes.
 * `logoPath` change à chaque envoi : il suffit à rafraîchir l'image.
 */
export function useStructureLogo(logoPath: string) {
  return useQuery({
    queryKey: ["structure-logo", logoPath],
    queryFn: async () => {
      const { data } = await api.get<Blob>("/my-structure/logo", { responseType: "blob" });
      return prepareLogo(data);
    },
    staleTime: Infinity,
    retry: 1,
  });
}
