/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { useEffect, useState } from "react";

/** Length of the logo's draw-and-fill animation, in milliseconds. */
export const LOGO_INTRO_MS = 1000;
/** Spinners that appear within this gap of each other count as one continuous loading sequence. */
const CONTINUOUS_GAP_MS = 300;

let introStartedAt: number | null = null;
let mountedCount = 0;
let lastUnmountAt = 0;

const now = () => (typeof performance === "undefined" ? Date.now() : performance.now());

/**
 * Called when a spinner logo mounts. Returns how far into the intro animation we already are, so
 * back-to-back spinners continue the same animation instead of restarting it.
 */
export function startLogoIntro(): number {
  const t = now();
  if (introStartedAt === null || (mountedCount === 0 && t - lastUnmountAt > CONTINUOUS_GAP_MS)) introStartedAt = t;
  return Math.min(t - introStartedAt, LOGO_INTRO_MS);
}

export function registerLogoMount() {
  mountedCount += 1;
  return () => {
    mountedCount -= 1;
    lastUnmountAt = now();
  };
}

/**
 * Returns true while loading, and also until the logo intro animation has played in full, so the
 * app does not replace the loader mid-animation. Does nothing if no spinner has been shown.
 */
export function useLogoIntroHold(isLoading: boolean): boolean {
  const [, tick] = useState(0);
  const remaining = introStartedAt === null ? 0 : Math.max(0, introStartedAt + LOGO_INTRO_MS - now());
  const holding = remaining > 0;

  useEffect(() => {
    if (!holding) return;
    const id = setTimeout(() => tick((n) => n + 1), remaining);
    return () => clearTimeout(id);
  }, [holding, remaining]);

  return isLoading || holding;
}
