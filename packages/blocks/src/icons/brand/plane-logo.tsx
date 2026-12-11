/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import * as React from "react";
import { registerLogoMount, startLogoIntro } from "./logo-intro";

export type PlaneLogoProps = React.ComponentPropsWithoutRef<"svg"> & {
  /** Draw the outline once on mount, then fill in the faces (default: true). */
  animated?: boolean;
  /** Repeat the draw-and-fill animation continuously (useful for splash/loaders). */
  loop?: boolean;
  /**
   * Continue the entrance animation from where the previous spinner left off, so a chain of loading
   * screens plays it once in full. Use for loading spinners together with `useLogoIntroHold`.
   */
  syncIntro?: boolean;
};

/**
 * Ergonic folded-ribbon brand mark. Draws with the inherited text colour, so it works on light and dark backgrounds.
 */
export function PlaneLogo({
  width = 48,
  height = 48,
  className,
  style,
  animated = true,
  loop = false,
  syncIntro = false,
  ...rest
}: PlaneLogoProps) {
  const [introElapsed] = React.useState(() => (syncIntro ? startLogoIntro() : 0));
  React.useEffect(() => (syncIntro ? registerLogoMount() : undefined), [syncIntro]);
  const modeClass = loop ? "ergonic-logo-loop" : animated ? "ergonic-logo-enter" : "ergonic-logo-static";

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={[modeClass, className].filter(Boolean).join(" ")}
      style={
        {
          overflow: "visible",
          ...(syncIntro ? { "--ergonic-delay": `-${Math.round(introElapsed)}ms` } : {}),
          ...style,
        } as React.CSSProperties
      }
      {...rest}
    >
      <style>{`
        .ergonic-ink { fill: currentColor; }
        .ergonic-ink-mid { fill: color-mix(in srgb, currentColor 75%, white); }
        .ergonic-outline {
          stroke: currentColor;
          stroke-width: 0.9;
          stroke-linejoin: round;
          stroke-dasharray: 1;
          stroke-opacity: 0;
        }

        /* The outline is drawn first, then the solid fill and the shaded faces come in. */
        @keyframes ergonicOutlineEnter {
          0% { stroke-dashoffset: 1; stroke-opacity: 1; fill-opacity: 0; }
          55% { stroke-dashoffset: 0; stroke-opacity: 1; fill-opacity: 0; }
          80%, 100% { stroke-dashoffset: 0; stroke-opacity: 0; fill-opacity: 1; }
        }
        @keyframes ergonicFacesEnter {
          0%, 50% { opacity: 0; }
          80%, 100% { opacity: 1; }
        }
        .ergonic-logo-enter .ergonic-outline { animation: ergonicOutlineEnter 1000ms ease-in-out var(--ergonic-delay, 0ms) both; }
        .ergonic-logo-enter .ergonic-face { animation: ergonicFacesEnter 1000ms ease-in-out var(--ergonic-delay, 0ms) both; }

        /* Continuous loop for loaders: draw, fill, hold, fade out, restart. */
        @keyframes ergonicOutlineLoop {
          0% { stroke-dashoffset: 1; stroke-opacity: 1; fill-opacity: 0; }
          45% { stroke-dashoffset: 0; stroke-opacity: 1; fill-opacity: 0; }
          70%, 85% { stroke-dashoffset: 0; stroke-opacity: 0; fill-opacity: 1; }
          96%, 100% { stroke-dashoffset: 0; stroke-opacity: 0; fill-opacity: 0; }
        }
        @keyframes ergonicFacesLoop {
          0%, 42% { opacity: 0; }
          70%, 85% { opacity: 1; }
          96%, 100% { opacity: 0; }
        }
        .ergonic-logo-loop .ergonic-outline { animation: ergonicOutlineLoop 2.8s ease-in-out infinite; }
        .ergonic-logo-loop .ergonic-face { animation: ergonicFacesLoop 2.8s ease-in-out infinite; }

        @media (prefers-reduced-motion: reduce) {
          .ergonic-logo-enter .ergonic-outline,
          .ergonic-logo-enter .ergonic-face,
          .ergonic-logo-loop .ergonic-outline,
          .ergonic-logo-loop .ergonic-face { animation: none; }
        }
      `}</style>
      <g className="ergonic-mark">
        <path
          d="M24.02 46L22.57 45.65L9.43 38.24L6.9 36.79L5.99 35.77L5.69 34.64L5.69 28.92L5.99 27.71L6.9 26.81L12.43 23.58L7.2 20.79L6.05 19.84L5.69 18.92L5.69 13.41L5.99 11.93L6.89 11.16L22.43 2.44L24.33 2L25.96 2.52L41.27 11.13L41.99 11.73L42.1 12.59L41.33 13.36L35.47 16.46L23.98 9.87L12.86 16.36L19.08 19.74L23.98 16.96L24.03 24.63L23.31 25.92L12.69 32.36L24.06 38.57L35.41 32.14L35.38 29L29.15 32.88L29.11 26.4L29.97 24.6L34.81 21.8L36.04 21.52L42.31 24.8L42.29 34.58L41.87 35.93L40.78 36.9L25.92 45.43Z"
          className="ergonic-ink ergonic-outline"
          pathLength={1}
        />
        <path
          d="M12.75 16.5L6.31 13.16L5.79 12.58L6.01 11.96L7.41 10.89L22.18 2.6L24.16 2.03L24.08 9.83Z"
          className="ergonic-ink-mid ergonic-face"
        />
        <path
          d="M12.62 32.38L6.21 28.89L5.83 28.21L6.12 27.57L23.97 16.99L24 24.75L23.75 25.46Z"
          className="ergonic-ink-mid ergonic-face"
        />
        <path
          d="M29.22 32.86L29.14 26.36L29.47 25.23L30.19 24.49L34.83 21.83L36.04 21.56L42.26 24.8L35.53 28.87L35.47 30.88L35.36 28.98Z"
          className="ergonic-ink-mid ergonic-face"
        />
        <path
          d="M24.05 45.97L23.76 45.94L24.02 45.59L24.02 38.61L35.38 32.2L35.46 30.9L35.52 32.17L42.09 35.36L41.36 36.46L40.08 37.28L25.9 45.4Z"
          className="ergonic-ink-mid ergonic-face"
        />
        <path
          d="M35.5 16.39L24.05 9.78L24.06 2.06L26.01 2.6L41.91 11.71L42.09 12.48L41.62 13.13Z"
          className="ergonic-ink ergonic-face"
        />
        <path
          d="M12.54 23.58L7.15 20.72L6.07 19.77L5.74 18.8L5.8 12.62L6.87 13.49L19.03 19.79Z"
          className="ergonic-ink ergonic-face"
        />
        <path d="M42.07 35.35L35.52 32.17L35.49 28.92L42.24 24.85Z" className="ergonic-ink ergonic-face" />
        <path
          d="M23.95 45.94L22.52 45.58L6.48 36.37L5.79 34.89L5.87 28.21L6.4 29.01L24.02 38.61Z"
          className="ergonic-ink ergonic-face"
        />
      </g>
    </svg>
  );
}
