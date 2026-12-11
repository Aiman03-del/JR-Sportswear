"use client";
import { useEffect, type RefObject } from "react";

// One overlay at a time: opening any menu/dropdown/drawer/chat announces
// itself; every other open overlay listens and closes. This stops e.g. the
// mobile nav staying open underneath the ASK JR chat panel.
export type OverlayName =
  | "mobile-menu"
  | "account"
  | "chat"
  | "cart"
  | "admin-drawer"
  | "quick-view"
  | "admin-ai";

const EVENT = "jr:overlay-open";

export function announceOverlay(name: OverlayName) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent<OverlayName>(EVENT, { detail: name }));
  }
}

/** Close this overlay when a different overlay opens. */
export function useCloseOnOtherOverlay(name: OverlayName, close: () => void) {
  useEffect(() => {
    const onOpen = (e: Event) => {
      if ((e as CustomEvent<OverlayName>).detail !== name) close();
    };
    window.addEventListener(EVENT, onOpen);
    return () => window.removeEventListener(EVENT, onOpen);
    // close is expected to be a stable setState wrapper / inline setter
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name]);
}

/** Close on outside pointer-down and on Escape while open. */
export function useOutsideClose(
  ref: RefObject<HTMLElement | null>,
  open: boolean,
  close: () => void
) {
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, ref]);
}

/** Escape-to-close while open (for drawers/panels with their own backdrop). */
export function useEscapeClose(open: boolean, close: () => void) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
}
