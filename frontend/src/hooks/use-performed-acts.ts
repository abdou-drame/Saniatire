import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { PerformedAct } from "@/types/api";

export function usePerformedActs(patientId: number) {
  return useQuery({
    queryKey: ["performed-acts", patientId],
    queryFn: async () => {
      const { data } = await api.get<{ data: PerformedAct[] }>("/performed-acts", { params: { patient_id: patientId } });
      return data.data;
    },
  });
}

function useInvalidateActs() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ["performed-acts"] });
    queryClient.invalidateQueries({ queryKey: ["billable-items"] });
  };
}

export function useCreatePerformedAct() {
  const invalidate = useInvalidateActs();
  return useMutation({
    mutationFn: async (input: { patient_id: number; service_tariff_id: number; quantite: number }) => {
      const { data } = await api.post<{ data: PerformedAct }>("/performed-acts", input);
      return data.data;
    },
    onSuccess: invalidate,
  });
}

export function useCancelPerformedAct() {
  const invalidate = useInvalidateActs();
  return useMutation({
    mutationFn: async (id: number) => {
      const { data } = await api.post<{ data: PerformedAct }>(`/performed-acts/${id}/cancel`);
      return data.data;
    },
    onSuccess: invalidate,
  });
}
