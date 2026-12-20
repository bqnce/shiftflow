"use client";

import { ReactNode, useCallback, useEffect, useRef, useState } from "react";

interface ModalShellProps {
  onClose: () => void;
  maxWidthClass?: string;
  children: (requestClose: () => void) => ReactNode;
}

const CLOSE_DURATION_MS = 150;

export function ModalShell({
  onClose,
  maxWidthClass = "max-w-md",
  children,
}: ModalShellProps) {
  const [isClosing, setIsClosing] = useState(false);
  const closingRef = useRef(false);
  const timerRef = useRef<number | null>(null);

  const requestClose = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    setIsClosing(true);

    timerRef.current = window.setTimeout(() => {
      onClose();
    }, CLOSE_DURATION_MS);
  }, [onClose]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !e.defaultPrevented) {
        requestClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, [requestClose]);

  return (
    <div
      onClick={requestClose}
      className={`fixed inset-0 z-40 flex items-center justify-center bg-slate-900/35 px-4 backdrop-blur-xs ${
        isClosing ? "animate-modal-backdrop-out" : "animate-modal-backdrop-in"
      }`}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className={`w-full ${maxWidthClass} rounded-3xl border border-slate-200/90 bg-white p-6 shadow-2xl ${
          isClosing ? "animate-modal-panel-out" : "animate-modal-panel-in"
        }`}
      >
        {children(requestClose)}
      </div>
    </div>
  );
}