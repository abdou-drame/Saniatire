import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Paginated, ServiceTariff } from "@/types/api";

function useInvalidateServiceTariffs() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ["service-tariffs"] });
    queryClient.invalidateQueries({ queryKey: ["service-catalog"] });
  };
}

export function useServiceTariffs() {
  return useQuery({
    queryKey: ["service-tariffs"],
    queryFn: async () => {
      const { data } = await api.get<Paginated<ServiceTariff>>("/service-tariffs", {
        params: { per_page: 1000 },
      });
      return data;
    },
  });
}

export interface CreateServiceTariffInput {
  /** Omis pour une prestation propre à la structure : le serveur génère le code. */
  code?: string;
  libelle: string;
  categorie: string;
  prix_unitaire: number;
  actif?: boolean;
}

/**
 * Un `code` n'est fourni que pour un tarif par défaut : il doit alors être
 * exactement le billingTariffCode() du modèle clinique concerné côté serveur.
 */
export function useCreateServiceTariff() {
  const invalidate = useInvalidateServiceTariffs();
  return useMutation({
    mutationFn: async (input: CreateServiceTariffInput) => {
      const { data } = await api.post<{ data: ServiceTariff }>("/service-tariffs", input);
      return data.data;
    },
    onSuccess: invalidate,
  });
}

export interface UpdateServiceTariffInput {
  id: number;
  libelle?: string;
  prix_unitaire?: number;
  actif?: boolean;
}

export function useUpdateServiceTariff() {
  const invalidate = useInvalidateServiceTariffs();
  return useMutation({
    mutationFn: async ({ id, ...input }: UpdateServiceTariffInput) => {
      const { data } = await api.patch<{ data: ServiceTariff }>(`/service-tariffs/${id}`, input);
      return data.data;
    },
    onSuccess: invalidate,
  });
}

export function useDeleteServiceTariff() {
  const invalidate = useInvalidateServiceTariffs();
  return useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/service-tariffs/${id}`);
    },
    onSuccess: invalidate,
  });
}
