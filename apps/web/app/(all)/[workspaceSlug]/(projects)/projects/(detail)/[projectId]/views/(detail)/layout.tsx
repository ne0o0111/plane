/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { Outlet } from "react-router";
import { AppHeader } from "@/components/core/app-header";
import { ContentWrapper } from "@/components/core/content-wrapper";
import { IssuesGroupToolbar } from "@/components/issues/group-toolbar";
import { IssuesViewsBar } from "@/components/issues/views-bar";
// local components
import { ProjectViewIssuesHeader } from "./[viewId]/header";

export default function ProjectViewIssuesLayout() {
  return (
    <>
      <AppHeader header={<ProjectViewIssuesHeader />} />
      <IssuesViewsBar />
      <IssuesGroupToolbar />
      <ContentWrapper>
        <Outlet />
      </ContentWrapper>
    </>
  );
}
