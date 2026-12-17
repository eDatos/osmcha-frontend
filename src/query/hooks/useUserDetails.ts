import { useQuery } from "@tanstack/react-query";
import { fetchUserDetails } from "../../network/auth.ts";
import { useAuthStore } from "../../stores/authStore.ts";
import { retryUnlessUnauthorized } from "../client.ts";

export function useUserDetails() {
  const token = useAuthStore((state) => state.token);

  return useQuery({
    queryKey: ["user", "details"],
    queryFn: fetchUserDetails,
    enabled: !!token,
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: retryUnlessUnauthorized,
  });
}
