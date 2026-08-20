import { useEffect, useId, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";

export function Dialog({ children, description, onClose, open, returnFocusRef, title }) {
  const titleId = useId();
  const descriptionId = useId();
  const panelRef = useRef(null);
  const previousFocusRef = useRef(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useLayoutEffect(() => {
    if (open) previousFocusRef.current = document.activeElement;
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const panel = panelRef.current;
    const returnFocusTarget = returnFocusRef?.current;
    const focusable = panel?.querySelector("[data-dialog-initial-focus]") ?? panel?.querySelector(
      "button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])",
    );
    window.requestAnimationFrame(() => focusable?.focus());
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab" || !panel) return;
      const controls = [...panel.querySelectorAll(
        "button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [href]",
      )];
      if (controls.length === 0) return;
      const first = controls[0];
      const last = controls.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      window.requestAnimationFrame(() => {
        const previousTarget = previousFocusRef.current;
        const fallbackTarget = document.querySelector("[data-page-primary-action]");
        const target = returnFocusTarget?.isConnected
          ? returnFocusTarget
          : previousTarget?.isConnected && previousTarget !== document.body
            ? previousTarget
            : fallbackTarget;
        target?.focus();
      });
    };
  }, [open, returnFocusRef]);

  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] grid items-end bg-overlay p-0 sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        aria-describedby={description ? descriptionId : undefined}
        aria-labelledby={titleId}
        aria-modal="true"
        className="max-h-[92svh] w-full overflow-y-auto rounded-t-2xl border border-border bg-surface p-5 shadow-soft sm:mx-auto sm:max-w-lg sm:rounded-2xl sm:p-6"
        ref={panelRef}
        role="dialog"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-section-title" id={titleId}>{title}</h2>
            {description ? <p className="mt-1 text-sm leading-6 text-muted" id={descriptionId}>{description}</p> : null}
          </div>
          <button
            aria-label="Close dialog"
            className="grid size-10 shrink-0 place-items-center rounded-xl text-xl text-muted hover:bg-surface-muted hover:text-foreground"
            onClick={onClose}
            type="button"
          >
            ×
          </button>
        </div>
        <div className="mt-6">{children}</div>
      </section>
    </div>,
    document.body,
  );
}
