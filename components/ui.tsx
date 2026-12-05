"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { X, AlertCircle } from "lucide-react";

export function Modal({
  title,
  children,
  onClose,
  wide = false,
  drawer = false,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  wide?: boolean;
  drawer?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const dialog = ref.current!;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    dialog.showModal();
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    (
      dialog.querySelector(
        "input:not([type=hidden]):not(:disabled), textarea:not(:disabled), select:not(:disabled), [data-autofocus]",
      ) as HTMLElement | null
    )?.focus();
    const cancel = (event: Event) => {
      event.preventDefault();
      closeRef.current();
    };
    dialog.addEventListener("cancel", cancel);
    return () => {
      dialog.removeEventListener("cancel", cancel);
      dialog.close();
      document.body.style.overflow = before;
      previouslyFocused?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          onClose();
        }
        if (event.key === "Tab") {
          const controls = Array.from(
            event.currentTarget.querySelectorAll<HTMLElement>(
              'a[href],button:not(:disabled),input:not(:disabled):not([type="hidden"]),textarea:not(:disabled),select:not(:disabled),summary,video[controls],audio[controls],[tabindex]:not([tabindex="-1"])',
            ),
          ).filter((control) => control.getClientRects().length > 0);
          const index = controls.indexOf(document.activeElement as HTMLElement);
          if (
            controls.length &&
            ((event.shiftKey && index <= 0) ||
              (!event.shiftKey && (index === controls.length - 1 || index < 0)))
          ) {
            event.preventDefault();
            controls[event.shiftKey ? controls.length - 1 : 0].focus();
          }
        }
      }}
      className={`modal ${wide ? "modal-wide" : ""} ${drawer ? "modal-drawer" : ""}`}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          const rect = event.currentTarget.getBoundingClientRect();
          if (
            event.clientX < rect.left ||
            event.clientX > rect.right ||
            event.clientY < rect.top ||
            event.clientY > rect.bottom
          )
            onClose();
        }
      }}
    >
      <header className="mb-7 flex items-center justify-between gap-5">
        <h2 className="text-3xl">{title}</h2>
        <button
          type="button"
          className="icon-btn"
          aria-label={`Close ${title}`}
          onClick={onClose}
        >
          <X size={20} />
        </button>
      </header>
      {children}
    </dialog>
  );
}
export function ErrorMessage({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="error-message">
      <AlertCircle size={18} className="shrink-0" />
      {children}
    </p>
  );
}
export function EmptyState({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="panel py-16 text-center">
      <h2 className="text-3xl">{title}</h2>
      <div className="mx-auto mt-4 max-w-md text-muted">{children}</div>
    </div>
  );
}
export const errorText = (error: unknown) => {
  if (error instanceof Error)
    return error.message.replace(/\[CONVEX[^\]]*\]\s*/g, "").split("\n")[0];
  return "Something went wrong. Please try again.";
};
