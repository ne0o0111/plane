/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import * as React from "react";
import { PlaneLogo } from "./plane-logo";

export type PlaneLockupProps = React.ComponentPropsWithoutRef<"span"> & {
  width?: string | number;
  height?: string | number;
  color?: string;
  animated?: boolean;
  loop?: boolean;
};

/** Product lockup: Ergonic Isometric Fold mark + wordmark. */
export function PlaneLockup({
  height = 24,
  className,
  color = "currentColor",
  style,
  width: _width,
  animated = true,
  loop = false,
  ...rest
}: PlaneLockupProps) {
  const h = typeof height === "string" ? Number.parseFloat(height) || 24 : height;

  return (
    <span
      className={className}
      {...rest}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: Math.max(7, Math.round(h * 0.35)),
        color,
        height: h,
        lineHeight: 1,
        ...style,
      }}
    >
      <PlaneLogo
        height={h}
        width={h}
        animated={animated}
        loop={loop}
        className="shrink-0"
        style={{ display: "block" }}
      />
      <span
        style={{
          fontSize: Math.round(h * 0.85),
          fontWeight: 700,
          letterSpacing: "-0.03em",
          whiteSpace: "nowrap",
          color: "inherit",
        }}
      >
        ergonic
      </span>
    </span>
  );
}
