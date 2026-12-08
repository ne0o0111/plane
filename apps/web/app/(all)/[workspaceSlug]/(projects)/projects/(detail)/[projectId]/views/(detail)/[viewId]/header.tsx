/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { useCallback, useState } from "react";
import { observer } from "mobx-react";
import { useParams } from "next/navigation";

// plane imports
import {
  EIssueFilterType,
  ISSUE_DISPLAY_FILTERS_BY_PAGE,
  EUserPermissions,
  EUserPermissionsLevel,
} from "@plane/constants";
import { useTranslation } from "@plane/i18n";
import { Badge } from "@makeplane/propel/components/badge";
import { Button as PropelButton } from "@makeplane/propel/components/button";
import { Icon } from "@makeplane/propel/components/icon";
import { IconButton } from "@makeplane/propel/components/icon-button";
import { Tooltip } from "@makeplane/propel/components/tooltip";
import { Button } from "@makeplane/propel/elements/button";
import {
  AddOutline,
  AnalyticsOutline,
  LockOutline,
  PreferencesOutline,
  WorkItemsOutline,
} from "@makeplane/propel/icons";
import type { IIssueDisplayFilterOptions, IIssueDisplayProperties } from "@plane/types";
import { EIssuesStoreType } from "@plane/types";
import { Breadcrumbs } from "@plane/blocks/breadcrumb";
import { Header } from "@plane/blocks/layout";
import { getPublishViewLink } from "@plane/utils";
// components
import { WorkItemsModal } from "@/components/analytics/work-items/modal";
import { CommonProjectBreadcrumbs } from "@/components/breadcrumbs/common";
import { useProjectCrumbProps } from "@/components/breadcrumbs/use-project-crumb-props";
import { DisplayFiltersSelection, FiltersDropdown } from "@/components/issues/issue-layouts/filters";
import { WorkItemFiltersToggle } from "@/components/work-item-filters/filters-toggle";
// hooks
import { useCommandPalette } from "@/hooks/store/use-command-palette";
import { useIssues } from "@/hooks/store/use-issues";
import { useProject } from "@/hooks/store/use-project";
import { useProjectView } from "@/hooks/store/use-project-view";
import { useUserPermissions } from "@/hooks/store/user";
import { usePlatformOS } from "@/hooks/use-platform-os";

const TASK_ACCENT = "#2563EB";

export const ProjectViewIssuesHeader = observer(function ProjectViewIssuesHeader() {
  // router
  const { workspaceSlug, projectId, viewId: routerViewId } = useParams();
  const projectCrumb = useProjectCrumbProps(workspaceSlug?.toString(), projectId?.toString());
  const viewId = routerViewId ? routerViewId.toString() : undefined;
  // states
  const [analyticsModal, setAnalyticsModal] = useState(false);
  // plane hooks
  const { t } = useTranslation();
  const { isMobile } = usePlatformOS();
  // store hooks
  const {
    issues: { getGroupIssueCount },
    issuesFilter: { issueFilters, updateFilters },
  } = useIssues(EIssuesStoreType.PROJECT_VIEW);
  const { toggleCreateIssueModal } = useCommandPalette();
  const { allowPermissions } = useUserPermissions();

  const { currentProjectDetails, loader } = useProject();
  const { getViewById } = useProjectView();

  const activeLayout = issueFilters?.displayFilters?.layout;

  const handleDisplayFilters = useCallback(
    (updatedDisplayFilter: Partial<IIssueDisplayFilterOptions>) => {
      if (!workspaceSlug || !projectId || !viewId) return;
      updateFilters(
        workspaceSlug.toString(),
        projectId.toString(),
        EIssueFilterType.DISPLAY_FILTERS,
        updatedDisplayFilter,
        viewId.toString()
      );
    },
    [workspaceSlug, projectId, viewId, updateFilters]
  );

  const handleDisplayProperties = useCallback(
    (property: Partial<IIssueDisplayProperties>) => {
      if (!workspaceSlug || !projectId || !viewId) return;
      updateFilters(
        workspaceSlug.toString(),
        projectId.toString(),
        EIssueFilterType.DISPLAY_PROPERTIES,
        property,
        viewId.toString()
      );
    },
    [workspaceSlug, projectId, viewId, updateFilters]
  );

  const viewDetails = viewId ? getViewById(viewId.toString()) : null;
  const workItemsCount = getGroupIssueCount(undefined, undefined, false);
  const publishLink = getPublishViewLink(viewDetails?.anchor);

  const canUserCreateIssue = allowPermissions(
    [EUserPermissions.ADMIN, EUserPermissions.MEMBER],
    EUserPermissionsLevel.PROJECT
  );

  return (
    <Header>
      <WorkItemsModal
        isOpen={analyticsModal}
        onClose={() => setAnalyticsModal(false)}
        projectDetails={currentProjectDetails ?? undefined}
        isEpic={false}
      />
      <Header.LeftItem>
        <div className="flex items-center gap-2.5">
          <Breadcrumbs isLoading={loader === "init-loader"} className="flex-grow-0">
            <CommonProjectBreadcrumbs
              workspaceSlug={workspaceSlug?.toString()}
              projectId={projectId?.toString()}
              {...projectCrumb}
            />
            <Breadcrumbs.Item
              component={
                <Tooltip
                  label={
                    workItemsCount && workItemsCount > 0
                      ? `There are ${workItemsCount} ${workItemsCount > 1 ? "tasks" : "task"} in this view`
                      : "Tasks"
                  }
                  layout="stacked"
                  side="bottom"
                  disabled={isMobile}
                >
                  <span
                    aria-current="page"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 8,
                      height: 28,
                      padding: "0 10px 0 8px",
                      borderRadius: 4,
                      border: "1px solid #E2E8F0",
                      background: "#FFFFFF",
                      whiteSpace: "nowrap",
                      boxSizing: "border-box",
                    }}
                  >
                    <WorkItemsOutline className="h-3.5 w-3.5 shrink-0" style={{ color: TASK_ACCENT }} />
                    <span
                      style={{
                        color: "#1E293B",
                        fontSize: 13,
                        fontWeight: 600,
                        lineHeight: "16px",
                      }}
                    >
                      Tasks
                    </span>
                    {workItemsCount && workItemsCount > 0 ? (
                      <span
                        style={{
                          marginLeft: 2,
                          padding: "2px 6px",
                          borderRadius: 6,
                          background: "#EFF6FF",
                          color: "#2563EB",
                          fontSize: 11,
                          fontWeight: 700,
                          lineHeight: "14px",
                          fontVariantNumeric: "tabular-nums",
                        }}
                      >
                        {workItemsCount}
                      </span>
                    ) : null}
                  </span>
                </Tooltip>
              }
              isLast
            />
          </Breadcrumbs>
        </div>

        {viewDetails?.is_locked ? (
          <Badge variant="neutral" size="sm" startIcon={<Icon icon={LockOutline} />} label={t("common.locked")} />
        ) : null}
      </Header.LeftItem>

      <Header.RightItem>
        {viewDetails?.anchor && publishLink ? (
          <a href={publishLink} target="_blank" rel="noopener noreferrer" className="inline-flex shrink-0 items-center">
            <Badge
              variant="success"
              size="sm"
              startIcon={<span className="size-1.5 shrink-0 rounded-full bg-success-primary" />}
              label={t("common.live")}
            />
          </a>
        ) : null}
        <div className="hidden gap-2 md:flex">
          {viewId && <WorkItemFiltersToggle entityType={EIssuesStoreType.PROJECT_VIEW} entityId={viewId} />}
          {!viewDetails?.is_locked && (
            <FiltersDropdown
              miniIcon={<PreferencesOutline className="size-3.5" />}
              title={t("common.display")}
              placement="bottom-end"
            >
              <DisplayFiltersSelection
                layoutDisplayFiltersOptions={
                  activeLayout ? ISSUE_DISPLAY_FILTERS_BY_PAGE.issues.layoutOptions[activeLayout] : undefined
                }
                displayFilters={issueFilters?.displayFilters ?? {}}
                handleDisplayFiltersUpdate={handleDisplayFilters}
                displayProperties={issueFilters?.displayProperties ?? {}}
                handleDisplayPropertiesUpdate={handleDisplayProperties}
                cycleViewDisabled={!currentProjectDetails?.cycle_view}
                moduleViewDisabled={!currentProjectDetails?.module_view}
                hideGroupBy
              />
            </FiltersDropdown>
          )}
          {canUserCreateIssue ? (
            <>
              <div className="hidden md:flex @4xl:hidden">
                <IconButton
                  variant="secondary"
                  size="md"
                  icon={<Icon icon={AnalyticsOutline} />}
                  aria-label={t("common.analytics")}
                  onClick={() => setAnalyticsModal(true)}
                />
              </div>
              <div className="hidden @4xl:flex">
                <PropelButton
                  variant="secondary"
                  size="md"
                  stretch="auto"
                  label={t("common.analytics")}
                  onClick={() => setAnalyticsModal(true)}
                />
              </div>
            </>
          ) : null}
        </div>
        {canUserCreateIssue && (
          <>
            {/* the labelled button needs more room than a phone header has, so it is an icon button below md */}
            <div className="hidden md:block">
              <Button
                variant="primary"
                size="md"
                stretch="auto"
                type="button"
                onClick={() => {
                  toggleCreateIssueModal(true, EIssuesStoreType.PROJECT_VIEW);
                }}
              >
                <div className="block sm:hidden">{t("issue.label", { count: 1 })}</div>
                <div className="hidden sm:block">{t("issue.add.label")}</div>
              </Button>
            </div>
            <div className="md:hidden">
              <IconButton
                variant="primary"
                size="md"
                icon={<Icon icon={AddOutline} />}
                aria-label={t("issue.add.label")}
                onClick={() => {
                  toggleCreateIssueModal(true, EIssuesStoreType.PROJECT_VIEW);
                }}
              />
            </div>
          </>
        )}
      </Header.RightItem>
    </Header>
  );
});
