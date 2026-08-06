import type React from "react";
import { Button } from "./button.tsx";

interface ConfirmModalProps {
  open: boolean;
  title: string;
  confirmLabel?: string;
  cancelLabel?: string;
  confirmDisabled?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  children: React.ReactNode;
}

// EDATOS-5816: lightweight confirmation modal. The codebase has no modal/dialog primitive, so this
// is a minimal fixed overlay (backdrop + centered card) styled mostly with inline styles to avoid
// depending on optional CSS utility classes. Clicking the backdrop or Cancel dismisses it.
export function ConfirmModal({
  open,
  title,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  confirmDisabled = false,
  loading = false,
  onConfirm,
  onCancel,
  children,
}: ConfirmModalProps) {
  if (!open) return null;

  return (
    <div
      onClick={onCancel}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 2000,
        background: "rgba(0,0,0,0.5)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
      }}
    >
      <div
        className="bg-white round color-gray"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: "440px",
          maxHeight: "85vh",
          overflowY: "auto",
          padding: "20px",
          boxShadow: "0 4px 24px rgba(0,0,0,0.25)",
        }}
      >
        <h2
          className="txt-l txt-bold color-gray--dark"
          style={{ marginBottom: "12px" }}
        >
          {title}
        </h2>
        <div style={{ marginBottom: "18px" }}>{children}</div>
        <div
          style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}
        >
          <Button onClick={onCancel} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button
            className="btn--red"
            onClick={onConfirm}
            disabled={confirmDisabled || loading}
          >
            {loading ? "Working…" : confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
