import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { setHarmfulRevert } from "../../network/changeset.ts";

interface DiscardRevertParams {
  changesetId: number;
  username: string;
}

// EDATOS-5816: marks a changeset as bad AND reverts its edits on the OWN OSM (best-effort: elements
// touched by later changesets are skipped). Mirrors useMarkHarmful's optimistic cache updates, and
// reports the revert result (revert changeset id, reverted count, skipped conflicts) via a toast.
export function useDiscardRevert() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ changesetId }: DiscardRevertParams) =>
      setHarmfulRevert(changesetId),

    onMutate: async ({ changesetId, username }) => {
      await queryClient.cancelQueries({ queryKey: ["changeset", changesetId] });
      const previous = queryClient.getQueryData(["changeset", changesetId]);

      const markBad = (props: any) => ({
        ...props,
        check_user: username,
        checked: true,
        harmful: true,
      });

      queryClient.setQueryData(["changeset", changesetId], (old: any) =>
        old ? { ...old, properties: markBad(old.properties) } : old,
      );
      queryClient.setQueriesData(
        { queryKey: ["changesets", "page"] },
        (old: any) => {
          if (!old?.features) return old;
          return {
            ...old,
            features: old.features.map((f: any) =>
              f.id === changesetId
                ? { ...f, properties: markBad(f.properties) }
                : f,
            ),
          };
        },
      );

      return { previous, changesetId };
    },

    onSuccess: (data: any) => {
      const reverted = data?.reverted_count ?? 0;
      const skipped = data?.skipped_conflicts?.length ?? 0;
      if (data?.revert_changeset_id) {
        toast.success(
          `Reverted in changeset #${data.revert_changeset_id}: ${reverted} element(s)` +
            (skipped
              ? `, ${skipped} skipped (modified by later changesets)`
              : ""),
        );
      } else {
        toast.success(data?.detail || "Changeset marked as bad");
      }
    },

    onError: (error: Error, _variables, context: any) => {
      if (context?.previous) {
        queryClient.setQueryData(
          ["changeset", context.changesetId],
          context.previous,
        );
      }
      toast.error("Failed to discard/revert changeset", {
        description: error.message,
      });
    },

    onSettled: (_data, _error, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["changeset", variables.changesetId],
      });
      queryClient.invalidateQueries({ queryKey: ["changesets", "page"] });
    },
  });
}
