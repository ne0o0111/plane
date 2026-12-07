/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { useNavigate, useParams } from "react-router";
import { EmptyStateDetailed } from "@plane/blocks/empty-state";
import { PageHead } from "@/components/core/page-title";

const FEATURES: Record<string, { name: string; assetKey: "page" | "dashboard"; description: string }> = {
  docs: {
    name: "Docs",
    assetKey: "page",
    description: "Notes and docs for the workspace are not ready yet.",
  },
  dashboards: {
    name: "Dashboards",
    assetKey: "dashboard",
    description: "Charts and progress for the workspace are not ready yet.",
  },
};

const FALLBACK = {
  name: "Coming soon",
  assetKey: "page" as const,
  description: "This part of Ergonic is not ready yet.",
};

export default function ComingSoonPage() {
  const { feature, workspaceSlug } = useParams();
  const navigate = useNavigate();
  const item = FEATURES[feature ?? ""] ?? FALLBACK;

  return (
    <>
      <PageHead title={item === FALLBACK ? "Coming soon" : `${item.name} · Coming soon`} />
      <EmptyStateDetailed
        align="center"
        assetKey={item.assetKey}
        assetClassName="size-40"
        title={item.name}
        description={item.description}
        actions={[
          {
            label: "Back to Home",
            variant: "primary",
            onClick: () => navigate(workspaceSlug ? `/${workspaceSlug}` : "/"),
          },
        ]}
      />
    </>
  );
}
