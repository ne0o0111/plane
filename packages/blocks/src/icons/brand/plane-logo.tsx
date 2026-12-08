/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import * as React from "react";

export type PlaneLogoProps = React.ComponentPropsWithoutRef<"svg"> & {
  /** Play the Assemble & Snap entrance animation (default: true). */
  animated?: boolean;
  /** Repeat the Assemble & Snap animation continuously (useful for splash/loaders). */
  loop?: boolean;
};

/**
 * Ergonic Isometric Fold brand mark (Cobalt Light palette + smooth Assemble & Snap animation).
 */
export function PlaneLogo({
  width = 48,
  height = 48,
  className,
  style,
  animated = true,
  loop = false,
  ...rest
}: PlaneLogoProps) {
  const modeClass = loop ? "ergonic-logo-loop" : animated ? "ergonic-logo-enter" : "ergonic-logo-static";

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={[modeClass, className].filter(Boolean).join(" ")}
      style={{ overflow: "visible", ...style }}
      {...rest}
    >
      <style>{`
        .ergonic-p-top,
        .ergonic-p-left,
        .ergonic-p-b1,
        .ergonic-p-b2,
        .ergonic-p-b3 {
          will-change: transform, opacity;
          transform-box: fill-box;
          transform-origin: center;
        }

        /* Single entrance animation */
        @keyframes ergonicSnapTop {
          0% { transform: translate3d(0, -8px, 0); opacity: 0; }
          68% { transform: translate3d(0, 0.8px, 0); opacity: 1; }
          100% { transform: translate3d(0, 0, 0); opacity: 1; }
        }
        @keyframes ergonicSnapLeft {
          0% { transform: translate3d(-7px, 4px, 0); opacity: 0; }
          68% { transform: translate3d(0.7px, -0.4px, 0); opacity: 1; }
          100% { transform: translate3d(0, 0, 0); opacity: 1; }
        }
        @keyframes ergonicSnapRight {
          0% { transform: translate3d(8px, -4.6px, 0); opacity: 0; }
          68% { transform: translate3d(-0.8px, 0.45px, 0); opacity: 1; }
          100% { transform: translate3d(0, 0, 0); opacity: 1; }
        }

        .ergonic-logo-enter .ergonic-p-top {
          animation: ergonicSnapTop 480ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .ergonic-logo-enter .ergonic-p-left {
          animation: ergonicSnapLeft 480ms cubic-bezier(0.22, 1, 0.36, 1) 45ms both;
        }
        .ergonic-logo-enter .ergonic-p-b1 {
          animation: ergonicSnapRight 480ms cubic-bezier(0.22, 1, 0.36, 1) 90ms both;
        }
        .ergonic-logo-enter .ergonic-p-b2 {
          animation: ergonicSnapRight 480ms cubic-bezier(0.22, 1, 0.36, 1) 140ms both;
        }
        .ergonic-logo-enter .ergonic-p-b3 {
          animation: ergonicSnapRight 480ms cubic-bezier(0.22, 1, 0.36, 1) 190ms both;
        }

        /* Continuous smooth loop for loaders/spinners (silent rest at 90%-100% prevents wrap flicker) */
        @keyframes ergonicLoopTop {
          0% { transform: translate3d(0, -8px, 0); opacity: 0; animation-timing-function: cubic-bezier(0.22, 1, 0.36, 1); }
          26% { transform: translate3d(0, 0.7px, 0); opacity: 1; animation-timing-function: ease-out; }
          34%, 70% { transform: translate3d(0, 0, 0); opacity: 1; animation-timing-function: cubic-bezier(0.4, 0, 1, 1); }
          88%, 100% { transform: translate3d(0, -8px, 0); opacity: 0; }
        }
        @keyframes ergonicLoopLeft {
          0%, 3% { transform: translate3d(-7px, 4px, 0); opacity: 0; animation-timing-function: cubic-bezier(0.22, 1, 0.36, 1); }
          29% { transform: translate3d(0.6px, -0.35px, 0); opacity: 1; animation-timing-function: ease-out; }
          37%, 70% { transform: translate3d(0, 0, 0); opacity: 1; animation-timing-function: cubic-bezier(0.4, 0, 1, 1); }
          88%, 100% { transform: translate3d(-7px, 4px, 0); opacity: 0; }
        }
        @keyframes ergonicLoopB1 {
          0%, 6% { transform: translate3d(8px, -4.6px, 0); opacity: 0; animation-timing-function: cubic-bezier(0.22, 1, 0.36, 1); }
          32% { transform: translate3d(-0.6px, 0.35px, 0); opacity: 1; animation-timing-function: ease-out; }
          40%, 70% { transform: translate3d(0, 0, 0); opacity: 1; animation-timing-function: cubic-bezier(0.4, 0, 1, 1); }
          89%, 100% { transform: translate3d(8px, -4.6px, 0); opacity: 0; }
        }
        @keyframes ergonicLoopB2 {
          0%, 10% { transform: translate3d(8px, -4.6px, 0); opacity: 0; animation-timing-function: cubic-bezier(0.22, 1, 0.36, 1); }
          36% { transform: translate3d(-0.6px, 0.35px, 0); opacity: 1; animation-timing-function: ease-out; }
          44%, 70% { transform: translate3d(0, 0, 0); opacity: 1; animation-timing-function: cubic-bezier(0.4, 0, 1, 1); }
          91%, 100% { transform: translate3d(8px, -4.6px, 0); opacity: 0; }
        }
        @keyframes ergonicLoopB3 {
          0%, 14% { transform: translate3d(8px, -4.6px, 0); opacity: 0; animation-timing-function: cubic-bezier(0.22, 1, 0.36, 1); }
          40% { transform: translate3d(-0.6px, 0.35px, 0); opacity: 1; animation-timing-function: ease-out; }
          48%, 70% { transform: translate3d(0, 0, 0); opacity: 1; animation-timing-function: cubic-bezier(0.4, 0, 1, 1); }
          93%, 100% { transform: translate3d(8px, -4.6px, 0); opacity: 0; }
        }

        .ergonic-logo-loop .ergonic-p-top { animation: ergonicLoopTop 2.4s infinite; }
        .ergonic-logo-loop .ergonic-p-left { animation: ergonicLoopLeft 2.4s infinite; }
        .ergonic-logo-loop .ergonic-p-b1 { animation: ergonicLoopB1 2.4s infinite; }
        .ergonic-logo-loop .ergonic-p-b2 { animation: ergonicLoopB2 2.4s infinite; }
        .ergonic-logo-loop .ergonic-p-b3 { animation: ergonicLoopB3 2.4s infinite; }

        /* Hover micro-interaction only when not looping */
        .ergonic-logo-static .ergonic-p-top,
        .ergonic-logo-static .ergonic-p-left,
        .ergonic-logo-static .ergonic-p-b1,
        .ergonic-logo-static .ergonic-p-b2,
        .ergonic-logo-static .ergonic-p-b3 {
          transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1);
        }
        .ergonic-logo-static:hover .ergonic-p-top { transform: translate3d(0, -1.8px, 0); }
        .ergonic-logo-static:hover .ergonic-p-left { transform: translate3d(-1.1px, 0.6px, 0); }
        .ergonic-logo-static:hover .ergonic-p-b1 { transform: translate3d(1.4px, -0.8px, 0); }
        .ergonic-logo-static:hover .ergonic-p-b2 { transform: translate3d(2.2px, -1.2px, 0); }
        .ergonic-logo-static:hover .ergonic-p-b3 { transform: translate3d(1.4px, -0.8px, 0); }
      `}</style>
      <rect width="48" height="48" rx="12" fill="#EFF6FF" />
      <rect x="0.6" y="0.6" width="46.8" height="46.8" rx="11.4" stroke="rgba(37,99,235,0.18)" strokeWidth="1.2" />
      <path className="ergonic-p-top" d="M24 8.5L37.5 16.3L24 24.1L10.5 16.3L24 8.5Z" fill="#60A5FA" />
      <path className="ergonic-p-left" d="M10.5 16.3L24 24.1V39.5L10.5 31.7V16.3Z" fill="#2563EB" />
      <path className="ergonic-p-b1" d="M24 24.1L37.5 16.3V20.5L24 28.3V24.1Z" fill="#1E3A8A" />
      <path className="ergonic-p-b2" d="M24 30.1L34.5 24.0V28.0L24 34.1V30.1Z" fill="#0EA5E9" />
      <path className="ergonic-p-b3" d="M24 35.5L37.5 27.7V31.7L24 39.5V35.5Z" fill="#1D4ED8" />
    </svg>
  );
}
