import { RefObject, useLayoutEffect } from "react";

const typing = (screen: HTMLElement) => {
  const active = document.activeElement;
  return !!active && screen.contains(active) && active.matches("input, textarea, select");
};

/**
 * Keep a full-screen fixed element inside the part of the screen the keyboard leaves free.
 * It goes by focus and the visible height only: in an iPhone home-screen app `innerHeight`
 * can shrink together with the visible area, so comparing the two can miss the keyboard.
 */
export function useKeyboardFit(screen: RefObject<HTMLElement>, { pinPage = false } = {}) {
  useLayoutEffect(() => {
    const viewport = window.visualViewport;
    const el = screen.current;
    if (!viewport || !el) return;
    let full = viewport.height, width = viewport.width, timer: ReturnType<typeof setInterval> | undefined;

    const fit = () => {
      if (viewport.width !== width) { width = viewport.width; full = viewport.height; }
      full = Math.max(full, viewport.height);
      const open = typing(el) && full - viewport.height > 80;
      // iPhones push the page up when the keyboard opens. Undo it only once we make room ourselves
      if (pinPage && window.scrollY && (open || !typing(el))) window.scrollTo(0, 0);
      const height = open ? `${viewport.height}px` : "", top = open ? `${viewport.offsetTop}px` : "";
      if (el.style.height !== height) el.style.height = height;
      if (el.style.top !== top) el.style.top = top;
      if (el.hasAttribute("data-keyboard") !== open) el.toggleAttribute("data-keyboard", open);
    };
    // The iPhone doesn't always announce the keyboard, so also look while someone is typing
    const watch = () => {
      clearInterval(timer);
      if (typing(el)) timer = setInterval(fit, 100);
      fit();
    };
    const left = () => setTimeout(watch, 0);

    watch();
    viewport.addEventListener("resize", fit);
    viewport.addEventListener("scroll", fit);
    el.addEventListener("focusin", watch);
    el.addEventListener("focusout", left);
    return () => {
      clearInterval(timer);
      viewport.removeEventListener("resize", fit);
      viewport.removeEventListener("scroll", fit);
      el.removeEventListener("focusin", watch);
      el.removeEventListener("focusout", left);
    };
  }, [screen, pinPage]);
}
