"use client";

import { useEffect } from "react";
import { timeoutLogout } from "@/actions/auth";

const IDLE_TIMEOUT_MS = 5 * 60 * 1000;

export default function IdleSessionTimeout() {
  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;
    let signingOut = false;

    const resetTimer = () => {
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        if (signingOut) return;
        signingOut = true;
        void timeoutLogout();
      }, IDLE_TIMEOUT_MS);
    };

    const activityEvents: Array<keyof WindowEventMap> = [
      "pointerdown",
      "keydown",
      "scroll",
      "touchstart",
    ];

    for (const event of activityEvents) {
      window.addEventListener(event, resetTimer, { passive: true });
    }
    resetTimer();
    return () => {
      clearTimeout(timeout);
      for (const event of activityEvents) {
        window.removeEventListener(event, resetTimer);
      }
    };
  }, []);
  return null;
}