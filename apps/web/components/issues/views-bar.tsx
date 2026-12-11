/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { MouseEvent as ReactMouseEvent } from "react";
import { cloneDeep, sortBy } from "lodash-es";
import { observer } from "mobx-react";
import { useLocation, useNavigate, useParams } from "react-router";
// plane imports
import { setToast } from "@plane/blocks/toast";
import { EIssueFilterType, EUserPermissions, EUserPermissionsLevel } from "@plane/constants";
import type { IProjectView, IProjectViewsBarPreferences } from "@plane/types";
import { EIssueLayoutTypes, EIssuesStoreType, EViewAccess } from "@plane/types";
import { copyUrlToClipboard, getComputedDisplayFilters, getComputedDisplayProperties } from "@plane/utils";
// components
import { AddViewMenu } from "@/components/issues/add-view-menu";
import type { TViewOptionsPermissions, TViewOptionsState } from "@/components/issues/view-options-menu";
import { ViewOptionsMenu } from "@/components/issues/view-options-menu";
import { CreateUpdateProjectViewModal } from "@/components/views/modal";
// hooks
import { useIssues } from "@/hooks/store/use-issues";
import { useMember } from "@/hooks/store/use-member";
import { useProjectView } from "@/hooks/store/use-project-view";
import { useUser, useUserPermissions } from "@/hooks/store/user";

/**
 * Views tab strip — ClickUp-style persistent project views bar.
 * Base tab is Board (kanban) on `/projects/:projectId/issues/`.
 * `+ View` creates persisted `IssueView` records on `/projects/:projectId/views/:viewId/`
 * so views remain across navigation, reloads, and sessions.
 */

const FONT = "Roboto, Helvetica, Arial, sans-serif";
const TEXT = "#71717a";
const TEXT_ACTIVE = "#18181b";
const DIVIDER = "#e4e4e7";
const UNDERLINE = "#18181b";

/** View types that map to Plane layouts and can be added from the picker */
const WORKING_VIEW_TYPES = ["list", "board", "calendar", "table", "timeline"] as const;
type TWorkingViewType = (typeof WORKING_VIEW_TYPES)[number];

const VIEW_TYPE_TO_LAYOUT: Record<TWorkingViewType, EIssueLayoutTypes> = {
  list: EIssueLayoutTypes.LIST,
  board: EIssueLayoutTypes.KANBAN,
  calendar: EIssueLayoutTypes.CALENDAR,
  table: EIssueLayoutTypes.SPREADSHEET,
  timeline: EIssueLayoutTypes.GANTT,
};

const LAYOUT_TO_VIEW_TYPE: Record<EIssueLayoutTypes, TWorkingViewType> = {
  [EIssueLayoutTypes.LIST]: "list",
  [EIssueLayoutTypes.KANBAN]: "board",
  [EIssueLayoutTypes.CALENDAR]: "calendar",
  [EIssueLayoutTypes.SPREADSHEET]: "table",
  [EIssueLayoutTypes.GANTT]: "timeline",
};

const VIEW_TYPE_LABELS: Record<TWorkingViewType, string> = {
  list: "List",
  board: "Board",
  calendar: "Calendar",
  table: "Table",
  timeline: "Timeline",
};

const VIEW_TYPE_ICON_SRC: Record<TWorkingViewType, string> = {
  list: "/icons/views/view-list.svg",
  board: "/icons/views/view-board.svg",
  calendar: "/icons/views/view-calendar.svg",
  table: "/icons/views/view-table.svg",
  timeline: "/icons/views/view-timeline.svg",
};

function layoutToViewType(layout: string | null | undefined): TWorkingViewType {
  if (!layout) return "list";
  if (layout in LAYOUT_TO_VIEW_TYPE) {
    return LAYOUT_TO_VIEW_TYPE[layout as EIssueLayoutTypes];
  }
  return "list";
}

function isWorkingViewType(id: string): id is TWorkingViewType {
  return (WORKING_VIEW_TYPES as readonly string[]).includes(id);
}

function getUniqueViewName(baseLabel: string, existingNames: string[]): string {
  const taken = new Set(existingNames.map((name) => name.trim().toLowerCase()));
  if (!taken.has(baseLabel.toLowerCase())) return baseLabel;
  let suffix = 2;
  while (taken.has(`${baseLabel} ${suffix}`.toLowerCase())) {
    suffix += 1;
  }
  return `${baseLabel} ${suffix}`;
}

type TViewTab = {
  id: string;
  label: string;
  viewType: TWorkingViewType;
  pinned: boolean;
  isPrivate: boolean;
  isLocked: boolean;
  isBase: boolean;
  view?: IProjectView;
};

const DEFAULT_BOARD_TAB_ID = "board-default";
const EMPTY_PROJECT_VIEWS: IProjectView[] = [];

type TLocationState = {
  fromViewsBar?: boolean;
} | null;

function ViewIcon({ viewType }: { viewType: TWorkingViewType }) {
  return (
    <span style={{ display: "block", width: 18, height: 18, flexShrink: 0 }}>
      <img src={VIEW_TYPE_ICON_SRC[viewType]} alt="" width={18} height={18} style={{ display: "block" }} />
    </span>
  );
}

export const IssuesViewsBar = observer(function IssuesViewsBar() {
  const { workspaceSlug, projectId, viewId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const {
    issuesFilter: { issueFilters: projectIssueFilters, updateFilters: updateProjectFilters },
  } = useIssues(EIssuesStoreType.PROJECT);
  const {
    issuesFilter: { getIssueFilters: getProjectViewIssueFilters },
  } = useIssues(EIssuesStoreType.PROJECT_VIEW);

  const {
    fetchedMap,
    fetchViews,
    getOrderedProjectViews,
    getViewById,
    createView,
    updateView,
    deleteView,
    getLastActiveView,
    setLastActiveView,
  } = useProjectView();

  const {
    project: { getProjectUserProperties, fetchProjectUserProperties, updateProjectUserProperties },
  } = useMember();
  const { data: currentUser } = useUser();
  const { allowPermissions } = useUserPermissions();

  const [addViewOpen, setAddViewOpen] = useState(false);
  const [isCreatingView, setIsCreatingView] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [optionsTabId, setOptionsTabId] = useState<string | null>(null);
  const [renamingTabId, setRenamingTabId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [customizeModalViewId, setCustomizeModalViewId] = useState<string | null>(null);
  const [draggingTabId, setDraggingTabId] = useState<string | null>(null);
  const [draftOrder, setDraftOrder] = useState<string[] | null>(null);

  const addViewRef = useRef<HTMLButtonElement>(null);
  const tabRefs = useRef<Record<string, HTMLElement | null>>({});
  const tabLeftsRef = useRef<Record<string, number>>({});
  const didDragRef = useRef(false);
  const optionsAnchorRef = useRef<HTMLElement | null>(null);
  const renameInputRef = useRef<HTMLInputElement | null>(null);
  const isCommittingRenameRef = useRef(false);
  const appliedDefaultBoardProjectRef = useRef<string | null>(null);
  const resolvedEntryProjectRef = useRef<string | null>(null);

  const slug = workspaceSlug?.toString() ?? "";
  const pid = projectId?.toString() ?? "";
  const currentViewId = viewId?.toString();
  const activeId = currentViewId ?? DEFAULT_BOARD_TAB_ID;

  const userProps = pid ? getProjectUserProperties(pid) : null;
  const viewsBarPrefs = userProps?.preferences?.views_bar;
  const projectViews = pid ? getOrderedProjectViews(pid) : EMPTY_PROJECT_VIEWS;
  const viewsLoaded = pid ? Boolean(fetchedMap[pid]) : false;

  // Ensure views & user preferences are fetched if entering directly
  useEffect(() => {
    if (!slug || !pid) return;
    if (!fetchedMap[pid]) {
      void fetchViews(slug, pid);
    }
    if (currentUser?.id && !userProps) {
      void fetchProjectUserProperties(slug, pid);
    }
  }, [slug, pid, fetchedMap, fetchViews, currentUser?.id, userProps, fetchProjectUserProperties]);

  // Reset transient UI popovers when switching projects
  useEffect(() => {
    setAddViewOpen(false);
    setOptionsOpen(false);
    setOptionsTabId(null);
    setRenamingTabId(null);
    setCustomizeModalViewId(null);
    setDraggingTabId(null);
    setDraftOrder(null);
  }, [pid]);

  // Focus inline rename input when activated
  useEffect(() => {
    if (!renamingTabId) return;
    const frame = requestAnimationFrame(() => {
      renameInputRef.current?.focus();
      renameInputRef.current?.select();
    });
    return () => cancelAnimationFrame(frame);
  }, [renamingTabId]);

  const tabs: TViewTab[] = useMemo(() => {
    const baseTab: TViewTab = {
      id: DEFAULT_BOARD_TAB_ID,
      label: viewsBarPrefs?.base_tab_label?.trim() || "Board",
      viewType: "board",
      pinned: Boolean(viewsBarPrefs?.base_tab_pinned),
      isPrivate: false,
      isLocked: Boolean(viewsBarPrefs?.base_tab_protected),
      isBase: true,
    };

    const savedTabs: TViewTab[] = projectViews.map((view) => {
      const viewType = layoutToViewType(view.display_filters?.layout);
      return {
        id: view.id,
        label: view.name?.trim() || VIEW_TYPE_LABELS[viewType],
        viewType,
        pinned: Boolean(view.logo_props?.pinned),
        isPrivate: view.access === EViewAccess.PRIVATE,
        isLocked: Boolean(view.is_locked),
        isBase: false,
        view,
      };
    });

    const order = viewsBarPrefs?.tab_order ?? [];
    const rank = (id: string) => {
      const index = order.indexOf(id);
      return index === -1 ? Number.MAX_SAFE_INTEGER : index;
    };
    const combined = sortBy([baseTab, ...savedTabs], (t) => rank(t.id));
    const pinnedTabs = combined.filter((t) => t.pinned);
    const unpinnedTabs = combined.filter((t) => !t.pinned);
    return [...pinnedTabs, ...unpinnedTabs];
  }, [
    projectViews,
    viewsBarPrefs?.base_tab_label,
    viewsBarPrefs?.base_tab_pinned,
    viewsBarPrefs?.base_tab_protected,
    viewsBarPrefs?.tab_order,
  ]);

  const displayedTabs = useMemo(() => {
    if (!draftOrder) return tabs;
    const byId = new Map(tabs.map((t) => [t.id, t]));
    const ordered = draftOrder.map((id) => byId.get(id)).filter((t): t is TViewTab => Boolean(t));
    const missing = tabs.filter((t) => !draftOrder.includes(t.id));
    return [...ordered, ...missing];
  }, [tabs, draftOrder]);

  const captureTabLefts = useCallback(() => {
    const next: Record<string, number> = {};
    for (const [id, el] of Object.entries(tabRefs.current)) {
      if (el) next[id] = el.getBoundingClientRect().left;
    }
    tabLeftsRef.current = next;
  }, []);

  // FLIP: sibling tabs slide into the gap while dragging (ClickUp-style)
  useLayoutEffect(() => {
    if (!draggingTabId) return;
    const prev = tabLeftsRef.current;
    for (const [id, el] of Object.entries(tabRefs.current)) {
      if (!el) continue;
      const from = prev[id];
      if (from === undefined) continue;
      const dx = from - el.getBoundingClientRect().left;
      if (!dx) continue;
      el.style.transition = "none";
      el.style.transform = `translateX(${dx}px)`;
      // force reflow then animate to rest
      void el.offsetWidth;
      el.style.transition = "transform 180ms ease";
      el.style.transform = "";
    }
    captureTabLefts();
  }, [draftOrder, draggingTabId, captureTabLefts]);

  // Track active view when directly on `/views/:viewId`
  useEffect(() => {
    if (!pid || !currentViewId) return;
    setLastActiveView(pid, currentViewId);
  }, [pid, currentViewId, setLastActiveView]);

  // Reset entry-redirect guard when leaving `/issues` or switching project
  useEffect(() => {
    if (currentViewId) {
      resolvedEntryProjectRef.current = pid;
    }
  }, [currentViewId, pid]);

  const explicitBoardNavigation = Boolean((location.state as TLocationState)?.fromViewsBar);

  const pendingRedirectViewId = useMemo(() => {
    if (!slug || !pid || currentViewId || explicitBoardNavigation) return undefined;
    if (!viewsLoaded || !currentUser?.id || !userProps) return undefined;
    const configuredDefault = viewsBarPrefs?.default_view_id;
    const candidateId =
      configuredDefault !== undefined && configuredDefault !== null ? configuredDefault : getLastActiveView(pid);
    if (!candidateId || candidateId === DEFAULT_BOARD_TAB_ID) return undefined;
    return projectViews.some((v) => v.id === candidateId) ? candidateId : undefined;
  }, [
    slug,
    pid,
    currentViewId,
    explicitBoardNavigation,
    viewsLoaded,
    currentUser?.id,
    userProps,
    viewsBarPrefs?.default_view_id,
    getLastActiveView,
    projectViews,
  ]);

  const displayedActiveId = pendingRedirectViewId ?? activeId;

  // When entering `/projects/:projectId/issues/` from sidebar/outside, restore Default View or last active view tab
  useEffect(() => {
    if (!slug || !pid || currentViewId) return;
    if (explicitBoardNavigation) {
      resolvedEntryProjectRef.current = pid;
      return;
    }
    if (resolvedEntryProjectRef.current === pid) return;
    if (!viewsLoaded || !currentUser?.id || !userProps) return;

    resolvedEntryProjectRef.current = pid;

    if (pendingRedirectViewId) {
      navigate(`/${slug}/projects/${pid}/views/${pendingRedirectViewId}/`, { replace: true });
    }
  }, [
    slug,
    pid,
    currentViewId,
    explicitBoardNavigation,
    viewsLoaded,
    currentUser?.id,
    userProps,
    pendingRedirectViewId,
    navigate,
  ]);

  // Base Board tab (`/issues` without `viewId`) defaults its layout to Kanban
  useEffect(() => {
    if (!slug || !pid || currentViewId || pendingRedirectViewId) return;
    if (appliedDefaultBoardProjectRef.current === pid) return;
    if (!projectIssueFilters?.displayFilters) return;
    appliedDefaultBoardProjectRef.current = pid;
    if (projectIssueFilters.displayFilters.layout !== EIssueLayoutTypes.KANBAN) {
      void updateProjectFilters(slug, pid, EIssueFilterType.DISPLAY_FILTERS, {
        layout: EIssueLayoutTypes.KANBAN,
      });
    }
  }, [slug, pid, currentViewId, pendingRedirectViewId, projectIssueFilters?.displayFilters, updateProjectFilters]);

  const updateViewsBarPreferences = useCallback(
    async (patch: Partial<IProjectViewsBarPreferences>) => {
      if (!slug || !pid) return;
      const existingPrefs = userProps?.preferences;
      const nextViewsBar: IProjectViewsBarPreferences = {
        ...existingPrefs?.views_bar,
        ...patch,
      };
      await updateProjectUserProperties(slug, pid, {
        preferences: {
          pages: existingPrefs?.pages || { block_display: true },
          navigation: existingPrefs?.navigation || { default_tab: "work_items", hide_in_more_menu: [] },
          ...existingPrefs,
          views_bar: nextViewsBar,
        },
      });
    },
    [slug, pid, userProps?.preferences, updateProjectUserProperties]
  );

  const closeOptions = useCallback(() => {
    setOptionsOpen(false);
    setOptionsTabId(null);
    optionsAnchorRef.current = null;
  }, []);

  const openTabOptions = (tab: TViewTab) => {
    setAddViewOpen(false);
    if (optionsOpen && optionsTabId === tab.id) {
      closeOptions();
      return;
    }
    optionsAnchorRef.current = tabRefs.current[tab.id] ?? null;
    setOptionsTabId(tab.id);
    setOptionsOpen(true);
  };

  const handleSelectTab = (tab: TViewTab) => {
    if (renamingTabId === tab.id) return;
    if (didDragRef.current) {
      didDragRef.current = false;
      return;
    }

    // Click the active tab again → toggle options menu (same as right-click)
    if (activeId === tab.id) {
      openTabOptions(tab);
      return;
    }

    closeOptions();
    setAddViewOpen(false);
    if (!slug || !pid) return;

    if (tab.isBase) {
      setLastActiveView(pid, DEFAULT_BOARD_TAB_ID);
      navigate(`/${slug}/projects/${pid}/issues/`, { state: { fromViewsBar: true } });
    } else {
      setLastActiveView(pid, tab.id);
      navigate(`/${slug}/projects/${pid}/views/${tab.id}/`);
    }
  };

  const handleTabContextMenu = (e: ReactMouseEvent, tab: TViewTab) => {
    e.preventDefault();
    e.stopPropagation();
    if (renamingTabId === tab.id) return;
    openTabOptions(tab);
  };

  const persistDraftOrder = () => {
    if (!draftOrder) return;
    const current = tabs.map((t) => t.id);
    const same = current.length === draftOrder.length && current.every((id, i) => id === draftOrder[i]);
    if (!same) {
      updateViewsBarPreferences({ tab_order: draftOrder }).catch(() => {
        setToast({ type: "error", title: "Error!", message: "Could not save tab order." });
      });
    }
    setDraftOrder(null);
    setDraggingTabId(null);
  };

  const handleAddView = async (viewTypeId: string) => {
    if (!isWorkingViewType(viewTypeId) || !slug || !pid || isCreatingView) {
      setAddViewOpen(false);
      return;
    }

    const baseLabel = VIEW_TYPE_LABELS[viewTypeId];
    const name = getUniqueViewName(
      baseLabel,
      tabs.map((t) => t.label)
    );
    const layout = VIEW_TYPE_TO_LAYOUT[viewTypeId];
    const displayFilters = getComputedDisplayFilters({
      layout,
      ...(layout === EIssueLayoutTypes.KANBAN ? { group_by: "state", show_empty_groups: true } : {}),
    });

    setIsCreatingView(true);
    setAddViewOpen(false);
    try {
      const created = await createView(slug, pid, {
        name,
        description: "",
        access: EViewAccess.PUBLIC,
        display_filters: displayFilters,
        display_properties: getComputedDisplayProperties(),
        rich_filters: {},
      });
      setLastActiveView(pid, created.id);
      navigate(`/${slug}/projects/${pid}/views/${created.id}/`);
    } catch {
      setToast({
        type: "error",
        title: "Error!",
        message: "Could not create view. Please try again.",
      });
    } finally {
      setIsCreatingView(false);
    }
  };

  const commitRename = async (tab: TViewTab) => {
    if (isCommittingRenameRef.current) return;
    isCommittingRenameRef.current = true;
    const trimmed = renameDraft.trim();
    setRenamingTabId(null);
    try {
      if (!trimmed || trimmed === tab.label || !slug || !pid) return;
      if (tab.isBase) {
        await updateViewsBarPreferences({ base_tab_label: trimmed });
      } else if (tab.view) {
        await updateView(slug, pid, tab.id, { name: trimmed });
      }
    } catch {
      setToast({
        type: "error",
        title: "Error!",
        message: "Could not rename view.",
      });
    } finally {
      isCommittingRenameRef.current = false;
    }
  };

  const optionsTab = tabs.find((t) => t.id === optionsTabId);

  const isAdmin = Boolean(
    slug && pid && allowPermissions([EUserPermissions.ADMIN], EUserPermissionsLevel.PROJECT, slug, pid)
  );
  const isMemberOrAdmin = Boolean(
    slug &&
    pid &&
    allowPermissions([EUserPermissions.ADMIN, EUserPermissions.MEMBER], EUserPermissionsLevel.PROJECT, slug, pid)
  );

  const optionsState: TViewOptionsState = useMemo(() => {
    if (!optionsTab) {
      return {
        pin: false,
        privateView: false,
        protect: false,
        autosave: true,
        defaultView: false,
      };
    }
    const autosaveMap = viewsBarPrefs?.autosave;
    const autosave = autosaveMap?.[optionsTab.id] !== false;
    return {
      pin: optionsTab.pinned,
      privateView: optionsTab.isPrivate,
      protect: optionsTab.isLocked,
      autosave,
      defaultView: viewsBarPrefs?.default_view_id === optionsTab.id,
    };
  }, [optionsTab, viewsBarPrefs?.autosave, viewsBarPrefs?.default_view_id]);

  const optionsPermissions: TViewOptionsPermissions = useMemo(() => {
    if (!optionsTab) {
      return {
        canRename: false,
        canCustomize: false,
        canTogglePin: false,
        canTogglePrivate: false,
        canToggleProtect: false,
        canDuplicate: false,
        canDelete: false,
      };
    }
    if (optionsTab.isBase) {
      return {
        canRename: !optionsTab.isLocked,
        canCustomize: false,
        canTogglePin: true,
        canTogglePrivate: false,
        canToggleProtect: true,
        canDuplicate: true,
        canDelete: false,
      };
    }
    const view = optionsTab.view;
    const isOwner = Boolean(currentUser?.id && view?.owned_by === currentUser.id);
    const canEditContent = !optionsTab.isLocked && (optionsTab.isPrivate ? isOwner : isOwner || isMemberOrAdmin);
    const canManageAccess = isOwner || isAdmin;

    return {
      canRename: canEditContent,
      canCustomize: canEditContent,
      canTogglePin: canEditContent,
      canTogglePrivate: !optionsTab.isLocked && canManageAccess,
      canToggleProtect: canManageAccess,
      canDuplicate: true,
      canDelete: !optionsTab.isLocked && canManageAccess,
    };
  }, [optionsTab, currentUser?.id, isMemberOrAdmin, isAdmin]);

  const handleCopyLink = async () => {
    if (!optionsTab || !slug || !pid) return;
    const relativeLink = optionsTab.isBase
      ? `${slug}/projects/${pid}/issues`
      : `${slug}/projects/${pid}/views/${optionsTab.id}`;
    await copyUrlToClipboard(relativeLink);
    setToast({
      type: "success",
      title: "Link copied!",
      message: "View link copied to clipboard.",
    });
  };

  const handleDuplicate = async () => {
    if (!optionsTab || !slug || !pid) return;
    const duplicateName = getUniqueViewName(
      `${optionsTab.label} (copy)`,
      tabs.map((t) => t.label)
    );
    try {
      const liveViewFilters = optionsTab.isBase ? undefined : getProjectViewIssueFilters(optionsTab.id);
      const sourceDisplayFilters = optionsTab.isBase
        ? cloneDeep(
            projectIssueFilters?.displayFilters ??
              getComputedDisplayFilters({ layout: EIssueLayoutTypes.KANBAN, group_by: "state" })
          )
        : cloneDeep(liveViewFilters?.displayFilters ?? optionsTab.view?.display_filters ?? getComputedDisplayFilters());
      const sourceDisplayProperties = optionsTab.isBase
        ? cloneDeep(projectIssueFilters?.displayProperties ?? getComputedDisplayProperties())
        : cloneDeep(
            liveViewFilters?.displayProperties ?? optionsTab.view?.display_properties ?? getComputedDisplayProperties()
          );
      const sourceRichFilters = optionsTab.isBase
        ? cloneDeep(projectIssueFilters?.richFilters ?? {})
        : cloneDeep(liveViewFilters?.richFilters ?? optionsTab.view?.rich_filters ?? {});

      const duplicated = await createView(slug, pid, {
        name: duplicateName,
        description: optionsTab.view?.description ?? "",
        access: optionsTab.isPrivate ? EViewAccess.PRIVATE : EViewAccess.PUBLIC,
        display_filters: sourceDisplayFilters,
        display_properties: sourceDisplayProperties,
        rich_filters: sourceRichFilters,
      });
      setLastActiveView(pid, duplicated.id);
      navigate(`/${slug}/projects/${pid}/views/${duplicated.id}/`);
      setToast({
        type: "success",
        title: "View duplicated",
        message: `Created "${duplicated.name}".`,
      });
    } catch {
      setToast({
        type: "error",
        title: "Error!",
        message: "Could not duplicate view.",
      });
    }
  };

  const handleDelete = async () => {
    if (!optionsTab || optionsTab.isBase || !slug || !pid) return;
    const deletingId = optionsTab.id;
    const deletingName = optionsTab.label;
    const currentIndex = tabs.findIndex((t) => t.id === deletingId);
    const remainingTabs = tabs.filter((t) => t.id !== deletingId);
    const fallbackTab = remainingTabs[Math.max(0, currentIndex - 1)] ?? remainingTabs[0] ?? undefined;

    try {
      await deleteView(slug, pid, deletingId);
      if (viewsBarPrefs?.default_view_id === deletingId) {
        void updateViewsBarPreferences({ default_view_id: null });
      }
      if (activeId === deletingId) {
        if (!fallbackTab || fallbackTab.isBase) {
          setLastActiveView(pid, DEFAULT_BOARD_TAB_ID);
          navigate(`/${slug}/projects/${pid}/issues/`, { replace: true, state: { fromViewsBar: true } });
        } else {
          setLastActiveView(pid, fallbackTab.id);
          navigate(`/${slug}/projects/${pid}/views/${fallbackTab.id}/`, { replace: true });
        }
      }
      setToast({
        type: "success",
        title: "View deleted",
        message: `"${deletingName}" has been removed.`,
      });
    } catch {
      setToast({
        type: "error",
        title: "Error!",
        message: "Could not delete view.",
      });
    }
  };

  return (
    <div
      className="hidden md:block"
      style={{
        fontFamily: FONT,
        background: "#ffffff",
        borderBottom: "1px solid rgba(228, 228, 231, 0.8)",
        height: 48,
        paddingLeft: 16,
        paddingRight: 16,
        boxSizing: "border-box",
      }}
      role="tablist"
      aria-label="Views"
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          height: "100%",
          gap: 4,
          overflowX: "auto",
          overflowY: "hidden",
        }}
      >
        {displayedTabs.map((tab) => {
          const isActive = displayedActiveId === tab.id;
          const isRenaming = renamingTabId === tab.id;
          const isDragging = draggingTabId === tab.id;

          if (isRenaming) {
            return (
              <div
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[tab.id] = el;
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  height: "100%",
                  paddingLeft: 10,
                  paddingRight: 10,
                  borderBottom: `2px solid ${UNDERLINE}`,
                  flexShrink: 0,
                  boxSizing: "border-box",
                }}
              >
                <ViewIcon viewType={tab.viewType} />
                <input
                  ref={renameInputRef}
                  type="text"
                  value={renameDraft}
                  maxLength={255}
                  aria-label="View name"
                  onChange={(e) => setRenameDraft(e.target.value)}
                  onBlur={() => {
                    void commitRename(tab);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void commitRename(tab);
                    } else if (e.key === "Escape") {
                      e.preventDefault();
                      setRenamingTabId(null);
                    }
                  }}
                  style={{
                    width: Math.max(64, Math.min(200, renameDraft.length * 7.5 + 16)),
                    height: 22,
                    padding: "0 4px",
                    border: "1px solid #cbd5e1",
                    borderRadius: 4,
                    outline: "none",
                    fontFamily: FONT,
                    fontSize: 14,
                    fontWeight: 500,
                    color: TEXT_ACTIVE,
                    background: "#ffffff",
                  }}
                />
              </div>
            );
          }

          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[tab.id] = el;
              }}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-haspopup="menu"
              aria-expanded={optionsOpen && optionsTabId === tab.id ? true : undefined}
              data-prevent-outside-click
              draggable={!isRenaming}
              onClick={() => handleSelectTab(tab)}
              onContextMenu={(e) => handleTabContextMenu(e, tab)}
              onDragStart={(e) => {
                e.dataTransfer.effectAllowed = "move";
                e.dataTransfer.setData("text/plain", tab.id);
                closeOptions();
                didDragRef.current = false;
                captureTabLefts();
                setDraggingTabId(tab.id);
                setDraftOrder(displayedTabs.map((t) => t.id));
              }}
              onDragOver={(e) => {
                if (!draggingTabId || !draftOrder) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";
                const from = draftOrder.indexOf(draggingTabId);
                const to = draftOrder.indexOf(tab.id);
                if (from === -1 || to === -1 || from === to) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const mid = rect.left + rect.width / 2;
                if (from < to && e.clientX < mid) return;
                if (from > to && e.clientX > mid) return;
                didDragRef.current = true;
                captureTabLefts();
                setDraftOrder((prev) => {
                  if (!prev) return prev;
                  const next = [...prev];
                  next.splice(to, 0, ...next.splice(from, 1));
                  return next;
                });
              }}
              onDrop={(e) => {
                e.preventDefault();
                persistDraftOrder();
              }}
              onDragEnd={() => {
                persistDraftOrder();
              }}
              style={{
                position: "relative",
                zIndex: isDragging ? 2 : 1,
                opacity: isDragging ? 0.55 : 1,
                boxShadow: isDragging ? "0 4px 12px rgba(0,0,0,0.12)" : "none",
                borderRadius: isDragging ? 6 : 0,
                background: isDragging ? "#ffffff" : "transparent",
                display: "flex",
                alignItems: "center",
                gap: 8,
                height: "100%",
                paddingLeft: 10,
                paddingRight: 10,
                border: "none",
                cursor: isDragging ? "grabbing" : "pointer",
                color: isActive ? TEXT_ACTIVE : TEXT,
                fontFamily: FONT,
                fontSize: 14,
                fontWeight: 500,
                lineHeight: "20px",
                whiteSpace: "nowrap",
                flexShrink: 0,
                boxSizing: "border-box",
              }}
            >
              <ViewIcon viewType={tab.viewType} />
              <span>{tab.label}</span>
              {isActive ? (
                <span
                  aria-hidden
                  style={{
                    position: "absolute",
                    bottom: 0,
                    left: 4,
                    right: 4,
                    height: 2,
                    background: UNDERLINE,
                    borderRadius: "999px 999px 0 0",
                  }}
                />
              ) : null}
              {tab.isPrivate ? (
                <img
                  src="/icons/views/lock.svg"
                  alt="Private"
                  title="Private view"
                  width={12}
                  height={12}
                  style={{ display: "block", opacity: 0.65, flexShrink: 0 }}
                />
              ) : null}
              {tab.pinned ? (
                <img
                  src="/icons/views/pin.svg"
                  alt="Pinned"
                  title="Pinned view"
                  width={12}
                  height={12}
                  style={{ display: "block", opacity: 0.65, flexShrink: 0 }}
                />
              ) : null}
            </button>
          );
        })}

        <div
          aria-hidden
          style={{
            width: 1,
            height: 16,
            background: DIVIDER,
            marginLeft: 6,
            marginRight: 6,
            flexShrink: 0,
            alignSelf: "center",
          }}
        />

        <button
          ref={addViewRef}
          type="button"
          disabled={isCreatingView}
          aria-haspopup="dialog"
          aria-expanded={addViewOpen}
          data-prevent-outside-click
          onClick={() => {
            closeOptions();
            setAddViewOpen((v) => !v);
          }}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            height: 32,
            paddingLeft: 10,
            paddingRight: 10,
            border: "none",
            borderRadius: 6,
            background: "transparent",
            cursor: isCreatingView ? "wait" : "pointer",
            color: TEXT,
            fontFamily: FONT,
            fontSize: 14,
            fontWeight: 500,
            lineHeight: "20px",
            whiteSpace: "nowrap",
            flexShrink: 0,
            opacity: isCreatingView ? 0.6 : 1,
            boxSizing: "border-box",
          }}
        >
          <img
            src="/icons/views/plus.svg"
            alt=""
            width={18}
            height={18}
            style={{
              display: "block",
              transition: "transform 200ms ease",
              transform: addViewOpen ? "rotate(45deg)" : "rotate(0deg)",
            }}
          />
          <span>View</span>
        </button>
      </div>

      <AddViewMenu
        open={addViewOpen}
        onClose={() => setAddViewOpen(false)}
        onSelect={(typeId) => {
          void handleAddView(typeId);
        }}
        anchorRef={addViewRef}
      />

      <ViewOptionsMenu
        open={optionsOpen && Boolean(optionsTab)}
        onClose={closeOptions}
        anchorRef={optionsAnchorRef}
        viewLabel={optionsTab?.label}
        state={optionsState}
        permissions={optionsPermissions}
        onRename={() => {
          if (!optionsTab) return;
          setRenameDraft(optionsTab.label);
          setRenamingTabId(optionsTab.id);
        }}
        onCopyLink={() => {
          void handleCopyLink();
        }}
        onCustomize={() => {
          if (optionsTab?.view) {
            setCustomizeModalViewId(optionsTab.id);
          }
        }}
        onTogglePin={(next) => {
          if (!optionsTab || !slug || !pid) return;
          if (optionsTab.isBase) {
            void updateViewsBarPreferences({ base_tab_pinned: next });
          } else if (optionsTab.view) {
            void updateView(slug, pid, optionsTab.id, {
              logo_props: {
                in_use: optionsTab.view.logo_props?.in_use ?? "icon",
                ...optionsTab.view.logo_props,
                pinned: next,
              },
            }).catch(() => {
              setToast({ type: "error", title: "Error!", message: "Could not update pin state." });
            });
          }
        }}
        onTogglePrivate={(next) => {
          if (!optionsTab || optionsTab.isBase || !slug || !pid) return;
          void updateView(slug, pid, optionsTab.id, {
            access: next ? EViewAccess.PRIVATE : EViewAccess.PUBLIC,
          }).catch(() => {
            setToast({ type: "error", title: "Error!", message: "Could not update view privacy." });
          });
        }}
        onToggleProtect={(next) => {
          if (!optionsTab || !slug || !pid) return;
          if (optionsTab.isBase) {
            void updateViewsBarPreferences({ base_tab_protected: next });
          } else {
            void updateView(slug, pid, optionsTab.id, {
              is_locked: next,
            }).catch(() => {
              setToast({ type: "error", title: "Error!", message: "Could not update view protection." });
            });
          }
        }}
        onToggleAutosave={(next) => {
          if (!optionsTab) return;
          void updateViewsBarPreferences({
            autosave: {
              ...viewsBarPrefs?.autosave,
              [optionsTab.id]: next,
            },
          });
        }}
        onToggleDefaultView={(next) => {
          if (!optionsTab) return;
          void updateViewsBarPreferences({
            default_view_id: next ? optionsTab.id : null,
          });
        }}
        onDuplicate={() => {
          void handleDuplicate();
        }}
        onDelete={() => {
          void handleDelete();
        }}
      />

      {slug && pid && customizeModalViewId && getViewById(customizeModalViewId) ? (
        <CreateUpdateProjectViewModal
          isOpen={Boolean(customizeModalViewId)}
          onClose={() => setCustomizeModalViewId(null)}
          workspaceSlug={slug}
          projectId={pid}
          data={getViewById(customizeModalViewId)}
        />
      ) : null}
    </div>
  );
});
