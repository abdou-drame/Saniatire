import { useQuery } from "@tanstack/react-query";
import { fetchAllPages } from "@/lib/fetch-all";
import type { Consultation, ConsultationStatus } from "@/types/api";

export function useConsultations(filters: { status?: ConsultationStatus; patientId?: number; practitionerId?: number } = {}) {
  return useQuery({
    queryKey: ["consultations", "list", filters],
    queryFn: async () => {
      const data = await fetchAllPages<Consultation>("/consultations", { status: filters.status, patient_id: filters.patientId, practitioner_id: filters.practitionerId });
      return data;
    },
  });
}
