import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { NotificationLog } from "@/types/api";

async function fetchMyNotifications(): Promise<NotificationLog[]> {
  const res = await api.get<{ data: NotificationLog[] }>("/my-notifications");
  return res.data.data;
}

export function useMyNotifications() {
  return useQuery({
    queryKey: ["my-notifications"],
    queryFn: fetchMyNotifications,
    staleTime: 60_000,
    refetchInterval: 2 * 60_000,
  });
}
