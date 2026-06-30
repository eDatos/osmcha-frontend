import type { AffectedChangeset } from "../../network/changeset.ts";
import { useRevertPreview } from "../../query/hooks/useRevertPreview.ts";
import { ConfirmModal } from "../confirm_modal.tsx";

interface DiscardModalProps {
  open: boolean;
  changesetId: number;
  working: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

function statusLabel(c: AffectedChangeset): string {
  if (!c.checked) return "Not Reviewed";
  if (c.harmful === false) return "Good";
  if (c.harmful === true) return "Bad";
  return "Reviewed";
}

// EDATOS-5816: confirmation shown when a reviewer marks a changeset as bad. It explains that the
// edits will be reverted on the OWN OSM and, from the server-side preview, warns when later
// changesets (Not Reviewed, or reviewed Good but more recent) touched the same elements — those
// are skipped by the best-effort revert.
export function DiscardModal({
  open,
  changesetId,
  working,
  onConfirm,
  onCancel,
}: DiscardModalProps) {
  const {
    data: preview,
    isLoading,
    error,
  } = useRevertPreview(changesetId, open);

  const affected = preview?.affected_changesets ?? [];
  const notReviewed = affected.filter((c) => !c.checked);
  const goodLater = affected.filter((c) => c.checked && c.harmful === false);
  const hasWarning = affected.length > 0;

  return (
    <ConfirmModal
      open={open}
      title="Discard and revert changeset?"
      confirmLabel="Discard & revert"
      cancelLabel="Cancel"
      confirmDisabled={isLoading}
      loading={working}
      onConfirm={onConfirm}
      onCancel={onCancel}
    >
      <p style={{ marginBottom: "12px" }}>
        Marking this changeset as <strong>bad</strong> will{" "}
        <strong>revert its edits</strong> on OSM by creating a new changeset on
        your behalf.
      </p>

      {isLoading && <p>Analyzing affected elements…</p>}

      {error && (
        <p className="color-red">
          Could not compute the revert preview: {error.message}
        </p>
      )}

      {preview && !preview.revert_enabled && (
        <p>
          Revert is disabled on this server; the changeset will only be marked
          as bad.
        </p>
      )}

      {preview?.revert_enabled && (
        <>
          <p style={{ marginBottom: "8px" }}>
            <strong>{preview.affected_elements_count}</strong> element(s) of
            this changeset will be reverted.
          </p>

          {hasWarning && (
            <div
              style={{
                border: "1px solid #f0c000",
                background: "#fff8e1",
                borderRadius: "4px",
                padding: "10px",
                marginTop: "8px",
              }}
            >
              <p className="txt-bold" style={{ marginBottom: "6px" }}>
                ⚠ This revert affects later changesets
              </p>
              {notReviewed.length > 0 && (
                <p>
                  {notReviewed.length} later changeset(s) are{" "}
                  <strong>Not Reviewed</strong>.
                </p>
              )}
              {goodLater.length > 0 && (
                <p>
                  {goodLater.length} later changeset(s) reviewed as{" "}
                  <strong>Good</strong> are more recent than this one.
                </p>
              )}
              <p className="txt--s" style={{ marginTop: "6px" }}>
                Elements modified by those changesets will be{" "}
                <strong>skipped</strong> (not reverted) to avoid clobbering
                newer edits.
              </p>
              <ul className="txt--s" style={{ marginTop: "6px" }}>
                {affected.slice(0, 8).map((c) => (
                  <li key={c.id}>
                    #{c.id} — {c.user} ({statusLabel(c)})
                  </li>
                ))}
                {affected.length > 8 && (
                  <li>…and {affected.length - 8} more</li>
                )}
              </ul>
            </div>
          )}
        </>
      )}
    </ConfirmModal>
  );
}
