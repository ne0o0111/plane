/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

"use client";

import { useCallback, useMemo } from "react";
import { observer } from "mobx-react";
import { useParams } from "react-router";
// plane imports
import { Menu, MenuContent, MenuRadioGroup, MenuRadioItem, MenuTrigger } from "@makeplane/propel/components/menu";
import { EIssueFilterType, ISSUE_DISPLAY_FILTERS_BY_PAGE, ISSUE_GROUP_BY_OPTIONS } from "@plane/constants";
import { useTranslation } from "@plane/i18n";
import type { IIssueDisplayFilterOptions, TIssueGroupByOptions } from "@plane/types";
import { EIssuesStoreType } from "@plane/types";
// helpers
import { useGroupByOptions } from "@/components/issues/issue-layouts/utils";
// hooks
import { useIssues } from "@/hooks/store/use-issues";
import { useProject } from "@/hooks/store/use-project";
import { useProjectView } from "@/hooks/store/use-project-view";

const FONT = "Roboto, Helvetica, Arial, sans-serif";
const ACTIVE_BG = "rgba(95, 72, 234, 0.1)";
const ACTIVE_BORDER = "rgba(95, 72, 234, 0.2)";
const ACTIVE_TEXT = "#5f48ea";
const INACTIVE_BG = "#ffffff";
const INACTIVE_BORDER = "rgba(228, 228, 231, 0.9)";
const INACTIVE_TEXT = "#3f3f46";
const EMPTY_GROUP_BY_OPTIONS: TIssueGroupByOptions[] = [];
const EMPTY_EXTRA_OPTIONS: string[] = [];

function GroupLayersIcon({ color }: { color: string }) {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden style={{ display: "block", flexShrink: 0 }}>
      <path
        d="M8 2.25 2.25 5.35 8 8.45l5.75-3.1L8 2.25Z"
        stroke={color}
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M2.25 8.2 8 11.3l5.75-3.1"
        stroke={color}
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M2.25 11.05 8 14.15l5.75-3.1"
        stroke={color}
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SubtasksIcon({ color }: { color: string }) {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden style={{ display: "block", flexShrink: 0 }}>
      <circle cx="4.5" cy="4.25" r="1.75" stroke={color} strokeWidth="1.3" />
      <circle cx="11.5" cy="11.75" r="1.75" stroke={color} strokeWidth="1.3" />
      <path
        d="M4.5 6v2.75A3 3 0 0 0 7.5 11.75h2.25"
        stroke={color}
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const pillStyle = (active: boolean, disabled: boolean): React.CSSProperties => ({
  display: "inline-flex",
  alignItems: "center",
  gap: 6,
  height: 28,
  padding: "0 12px",
  borderRadius: 6,
  border: `1px solid ${active ? ACTIVE_BORDER : INACTIVE_BORDER}`,
  background: active ? ACTIVE_BG : INACTIVE_BG,
  color: active ? ACTIVE_TEXT : INACTIVE_TEXT,
  fontFamily: FONT,
  fontSize: 12.5,
  fontWeight: 500,
  lineHeight: "16px",
  whiteSpace: "nowrap",
  cursor: disabled ? "not-allowed" : "pointer",
  opacity: disabled ? 0.55 : 1,
  boxSizing: "border-box",
  transition: "background 120ms ease, border-color 120ms ease, color 120ms ease",
});

export const IssuesGroupToolbar = observer(function IssuesGroupToolbar() {
  const { workspaceSlug, projectId, viewId } = useParams();
  const { t } = useTranslation();

  const slug = workspaceSlug?.toString();
  const pid = projectId?.toString();
  const currentViewId = viewId?.toString();
  const storeType = currentViewId ? EIssuesStoreType.PROJECT_VIEW : EIssuesStoreType.PROJECT;

  const {
    issuesFilter: { issueFilters, updateFilters },
  } = useIssues(storeType);
  const { currentProjectDetails } = useProject();
  const { getViewById } = useProjectView();

  const viewDetails = currentViewId ? getViewById(currentViewId) : null;
  const isLocked = Boolean(viewDetails?.is_locked);

  const displayFilters = issueFilters?.displayFilters;
  const activeLayout = displayFilters?.layout;
  const layoutOptions = activeLayout ? ISSUE_DISPLAY_FILTERS_BY_PAGE.issues.layoutOptions[activeLayout] : undefined;

  const cycleViewDisabled = !currentProjectDetails?.cycle_view;
  const moduleViewDisabled = !currentProjectDetails?.module_view;

  const ignoreGroupedFilters = useMemo(() => {
    const ignored: Partial<TIssueGroupByOptions>[] = [];
    if (cycleViewDisabled) ignored.push("cycle");
    if (moduleViewDisabled) ignored.push("module");
    return ignored;
  }, [cycleViewDisabled, moduleViewDisabled]);

  const rawGroupByOptions = layoutOptions?.display_filters?.group_by ?? EMPTY_GROUP_BY_OPTIONS;
  const rawSubGroupByOptions = layoutOptions?.display_filters?.sub_group_by ?? EMPTY_GROUP_BY_OPTIONS;
  const enabledExtraOptions = layoutOptions?.extra_options?.values ?? EMPTY_EXTRA_OPTIONS;

  const selectedGroupBy = displayFilters?.group_by ?? null;
  const selectedSubGroupBy = displayFilters?.sub_group_by ?? null;
  const showSubIssues = Boolean(displayFilters?.sub_issue);

  const groupByOptions = useGroupByOptions(rawGroupByOptions).filter((option) => {
    if (activeLayout === "kanban" && selectedSubGroupBy !== null && option.key === selectedSubGroupBy) return false;
    return !ignoreGroupedFilters.includes(option.key);
  });

  const subGroupByOptions = useMemo(
    () =>
      ISSUE_GROUP_BY_OPTIONS.filter((option) => {
        if (!rawSubGroupByOptions.includes(option.key)) return false;
        if (selectedGroupBy !== null && option.key === selectedGroupBy) return false;
        return !ignoreGroupedFilters.includes(option.key);
      }),
    [rawSubGroupByOptions, selectedGroupBy, ignoreGroupedFilters]
  );

  const showGroupBy = rawGroupByOptions.length > 0;
  const showSubGroupBy = rawSubGroupByOptions.length > 0 && selectedGroupBy !== null && activeLayout === "kanban";
  const showSubtasks = Boolean(layoutOptions?.extra_options?.access) && enabledExtraOptions.includes("sub_issue");

  const handleDisplayFiltersUpdate = useCallback(
    (updated: Partial<IIssueDisplayFilterOptions>) => {
      if (!slug || !pid || isLocked) return;
      if (currentViewId) {
        void updateFilters(slug, pid, EIssueFilterType.DISPLAY_FILTERS, updated, currentViewId);
      } else {
        void updateFilters(slug, pid, EIssueFilterType.DISPLAY_FILTERS, updated);
      }
    },
    [slug, pid, currentViewId, isLocked, updateFilters]
  );

  if (!displayFilters || (!showGroupBy && !showSubtasks)) return null;

  const selectedGroupOption = groupByOptions.find((opt) => opt.key === selectedGroupBy);
  const isGroupActive = selectedGroupBy !== null;
  const groupPillLabel =
    isGroupActive && selectedGroupOption ? `Group: ${t(selectedGroupOption.titleTranslationKey)}` : "Group";

  const selectedSubGroupOption = subGroupByOptions.find((opt) => opt.key === selectedSubGroupBy);
  const isSubGroupActive = selectedSubGroupBy !== null;
  const subGroupPillLabel =
    isSubGroupActive && selectedSubGroupOption
      ? `Sub-group: ${t(selectedSubGroupOption.titleTranslationKey)}`
      : "Sub-group";

  return (
    <div
      className="hidden md:flex"
      style={{
        alignItems: "center",
        gap: 8,
        minHeight: 44,
        padding: "10px 16px",
        background: "#ffffff",
        borderBottom: "1px solid rgba(228, 228, 231, 0.8)",
        fontFamily: FONT,
        boxSizing: "border-box",
      }}
    >
      {showGroupBy && (
        <Menu>
          <MenuTrigger
            disabled={isLocked}
            render={
              <button type="button" disabled={isLocked} style={pillStyle(isGroupActive, isLocked)}>
                <GroupLayersIcon color={isGroupActive ? ACTIVE_TEXT : INACTIVE_TEXT} />
                <span>{groupPillLabel}</span>
              </button>
            }
          />
          <MenuContent side="bottom" align="start">
            <MenuRadioGroup
              value={selectedGroupBy}
              onValueChange={(value: TIssueGroupByOptions) => handleDisplayFiltersUpdate({ group_by: value })}
            >
              {groupByOptions.map((groupBy) => (
                <MenuRadioItem key={groupBy.key ?? "none"} value={groupBy.key} label={t(groupBy.titleTranslationKey)} />
              ))}
            </MenuRadioGroup>
          </MenuContent>
        </Menu>
      )}

      {showSubGroupBy && (
        <Menu>
          <MenuTrigger
            disabled={isLocked}
            render={
              <button type="button" disabled={isLocked} style={pillStyle(isSubGroupActive, isLocked)}>
                <GroupLayersIcon color={isSubGroupActive ? ACTIVE_TEXT : INACTIVE_TEXT} />
                <span>{subGroupPillLabel}</span>
              </button>
            }
          />
          <MenuContent side="bottom" align="start">
            <MenuRadioGroup
              value={selectedSubGroupBy}
              onValueChange={(value: TIssueGroupByOptions) => handleDisplayFiltersUpdate({ sub_group_by: value })}
            >
              {subGroupByOptions.map((subGroupBy) => (
                <MenuRadioItem
                  key={subGroupBy.key ?? "none"}
                  value={subGroupBy.key}
                  label={t(subGroupBy.titleTranslationKey)}
                />
              ))}
            </MenuRadioGroup>
          </MenuContent>
        </Menu>
      )}

      {showSubtasks && (
        <button
          type="button"
          disabled={isLocked}
          aria-pressed={showSubIssues}
          onClick={() => handleDisplayFiltersUpdate({ sub_issue: !showSubIssues })}
          style={pillStyle(showSubIssues, isLocked)}
        >
          <SubtasksIcon color={showSubIssues ? ACTIVE_TEXT : INACTIVE_TEXT} />
          <span>Subtasks</span>
        </button>
      )}
    </div>
  );
});
