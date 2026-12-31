import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { fetchAllPages } from "@/lib/fetch-all";
import type { Patient } from "@/types/api";

/**
 * No backend endpoint returns patient identity embedded in queue/consultation
 * rows (only patient_id) and there's no "fetch by ids" endpoint either — so
 * this pulls the structure's full patient list once and exposes an
 * id -> Patient lookup for the UI to join client-side.
 */
export function usePatientsDirectory() {
  const query = useQuery({
    queryKey: ["patients", "directory"],
    queryFn: async () => {
      const data = await fetchAllPages<Patient>("/patients");
      return data.data;
    },
    staleTime: 60_000,
  });

  const byId = useMemo(() => {
    const map = new Map<number, Patient>();
    for (const patient of query.data ?? []) {
      map.set(patient.id, patient);
    }
    return map;
  }, [query.data]);

  return { ...query, byId };
}
