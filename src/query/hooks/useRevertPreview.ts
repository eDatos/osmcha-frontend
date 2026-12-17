import { useQuery } from "@tanstack/react-query";
import { revertPreview } from "../../network/changeset.ts";

// EDATOS-5816: fetches the server-side revert preview (which later changesets would be affected by
// reverting this one). Only runs while the discard modal is open.
export function useRevertPreview(changesetId: number, enabled: boolean) {
  return useQuery({
    queryKey: ["revert-preview", changesetId],
    queryFn: () => revertPreview(changesetId),
    enabled,
    staleTime: 0,
    gcTime: 0,
    retry: false,
  });
}
