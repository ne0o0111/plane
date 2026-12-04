/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

// components
import { Outlet } from "react-router";
import { AppHeader } from "@/components/core/app-header";
import { ContentWrapper } from "@/components/core/content-wrapper";
import { IssuesGroupToolbar } from "@/components/issues/group-toolbar";
import { IssuesViewsBar } from "@/components/issues/views-bar";
import { ProjectIssuesHeader } from "./header";
import { ProjectIssuesMobileHeader } from "./mobile-header";

export default function ProjectIssuesLayout() {
  return (
    <>
      <AppHeader header={<ProjectIssuesHeader />} mobileHeader={<ProjectIssuesMobileHeader />} />
      <IssuesViewsBar />
      <IssuesGroupToolbar />
      <ContentWrapper>
        <Outlet />
      </ContentWrapper>
    </>
  );
}
