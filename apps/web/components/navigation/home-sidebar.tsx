/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

"use client";

import { useEffect, useMemo, useState } from "react";
import { observer } from "mobx-react";
import { useParams, usePathname, useRouter } from "next/navigation";
import {
  CyclesOutline,
  IntakeOutline,
  ModuleOutline,
  PagesOutline,
  ViewsOutline,
  WorkItemsOutline,
} from "@makeplane/propel/icons";
import { EUserPermissions, EUserPermissionsLevel } from "@plane/constants";
import { ProjectActionsMenu } from "@/components/navigation/project-actions-menu";
import { useHomeSidebar } from "@/components/navigation/home-sidebar-context";
import { useProjectActions } from "@/components/navigation/use-project-actions";
import { LeaveProjectModal } from "@/components/project/leave-project-modal";
import { PublishProjectModal } from "@/components/project/publish-project/modal";
import { useCommandPalette } from "@/hooks/store/use-command-palette";
import { useProject } from "@/hooks/store/use-project";
import { useUser, useUserPermissions } from "@/hooks/store/user";
import { useWorkspace } from "@/hooks/store/use-workspace";

/**
 * Home sidebar mock (Figma 8005:995).
 * Header hover reveals Search / Filter / Collapse.
 * New → task; Inbox → notifications.
 * Space → Plane projects (lists); each project accordion → Tasks / Sprints / …
 */

const FONT = "Roboto, Helvetica, Arial, sans-serif";
const BG = "#f9f9f9";
const TEXT = "#646464";
const TEXT_DARK = "#202020";
const TEXT_MUTED = "#8d8d8d";
const TEXT_FAINT = "#838383";
const DIVIDER = "#e8e8e8";

function Icon({ src, size = 16 }: { src: string; size?: number }) {
  return (
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      style={{ display: "block", width: size, height: size, flexShrink: 0 }}
    />
  );
}

function HeaderIconButton({
  src,
  label,
  size = 16,
  onClick,
  title,
}: {
  src: string;
  label: string;
  size?: number;
  onClick?: () => void;
  title?: string;
}) {
  const [hovered, setHovered] = useState(false);
  return (
    <button
      type="button"
      aria-label={label}
      title={title ?? label}
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: 28,
        height: 28,
        padding: 0,
        border: "none",
        borderRadius: 7,
        background: hovered ? "rgba(0,0,0,0.06)" : "transparent",
        cursor: "pointer",
        flexShrink: 0,
        transition: "background 120ms ease",
      }}
    >
      <Icon src={src} size={size} />
    </button>
  );
}

/** Create menu trigger — "+" + chevron, always visible on the Home header. */
function CreateMenuButton() {
  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState(false);

  return (
    <button
      type="button"
      aria-label="Create"
      aria-haspopup="menu"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => {
        setHovered(false);
        setPressed(false);
      }}
      onMouseDown={() => setPressed(true)}
      onMouseUp={() => setPressed(false)}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 2,
        width: 44,
        height: 28,
        padding: 0,
        border: "none",
        borderRadius: 7,
        background: pressed ? "#f0f0f0" : hovered ? "#fafafa" : "#ffffff",
        boxShadow: hovered
          ? "0px 0px 1px 0px rgba(0,0,0,0.5), 0px 2px 4px 0px rgba(0,0,0,0.18), 0px 1px 2px -1px rgba(0,0,0,0.15)"
          : "0px 0px 1px 0px rgba(0,0,0,0.45), 0px 1px 3px 0px rgba(0,0,0,0.15), 0px 1px 2px -1px rgba(0,0,0,0.15)",
        cursor: "pointer",
        flexShrink: 0,
        transition: "background 120ms ease, box-shadow 120ms ease",
      }}
    >
      <Icon src="/icons/home-nav/create-plus.svg" />
      <Icon src="/icons/home-nav/create-chevron.svg" size={14} />
    </button>
  );
}

function ListIcon({ color = TEXT_FAINT }: { color?: string }) {
  return (
    <span
      aria-hidden
      style={{
        display: "block",
        width: 16,
        height: 16,
        flexShrink: 0,
        backgroundColor: color,
        WebkitMask: "url(/icons/home-nav/list.svg) center / contain no-repeat",
        mask: "url(/icons/home-nav/list.svg) center / contain no-repeat",
      }}
    />
  );
}

function Row(props: {
  icon?: React.ReactNode;
  label: string;
  labelColor?: string;
  suffix?: string;
  count?: string | number;
  active?: boolean;
  /** 0 = root, 1 = under Space, 2 = under project */
  indentLevel?: 0 | 1 | 2;
  /** @deprecated use indentLevel */
  indent?: boolean;
  showRail?: boolean;
  trailing?: React.ReactNode;
  onClick?: () => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}) {
  const {
    icon,
    label,
    labelColor = TEXT,
    suffix,
    count,
    active = false,
    indent = false,
    indentLevel: indentLevelProp,
    showRail = false,
    trailing,
    onClick,
    onMouseEnter,
    onMouseLeave,
  } = props;
  const indentLevel = indentLevelProp ?? (indent ? 1 : 0);
  const [hovered, setHovered] = useState(false);

  // Figma /: hover = rgba(0,0,0,0.06) pill, radius 7px — covers label + trailing as one surface
  const highlighted = active || hovered;
  const padLeft = indentLevel === 0 ? 0 : indentLevel === 1 ? 20 : 40;
  const railLeft = indentLevel === 2 ? 35.5 : 15.5;

  const content = (
    <>
      {icon}
      <span
        style={{
          flex: 1,
          minWidth: 0,
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
          fontFamily: FONT,
          fontSize: 14,
          fontWeight: 400,
          lineHeight: "16px",
          letterSpacing: "-0.154px",
          color: highlighted ? TEXT_DARK : labelColor,
        }}
      >
        {label}
        {suffix ? <span style={{ color: TEXT_MUTED, fontSize: 12, letterSpacing: 0 }}>{suffix}</span> : null}
      </span>
      {count != null ? (
        <span
          style={{
            fontFamily: FONT,
            fontSize: 12,
            lineHeight: "12px",
            color: highlighted ? TEXT_DARK : TEXT_FAINT,
            flexShrink: 0,
          }}
        >
          {count}
        </span>
      ) : null}
    </>
  );

  return (
    <div style={{ position: "relative", paddingLeft: padLeft }}>
      {showRail && indentLevel >= 1 && (
        <div
          style={{
            position: "absolute",
            left: 15.5,
            top: -2,
            width: 1,
            height: 32,
            background: DIVIDER,
          }}
        />
      )}
      {showRail && indentLevel === 2 && (
        <div
          style={{
            position: "absolute",
            left: railLeft,
            top: -2,
            width: 1,
            height: 32,
            background: DIVIDER,
          }}
        />
      )}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 0,
          height: 28,
          width: indentLevel === 0 ? "calc(100% - 16px)" : "calc(100% - 8px)",
          marginLeft: indentLevel === 0 ? 8 : 0,
          marginRight: 8,
          paddingLeft: indentLevel === 0 ? 8 : 6,
          paddingRight: trailing ? 2 : 8,
          borderRadius: 7,
          background: highlighted ? "rgba(0,0,0,0.06)" : "transparent",
          boxSizing: "border-box",
          transition: "background 80ms ease",
        }}
        onMouseEnter={() => {
          setHovered(true);
          onMouseEnter?.();
        }}
        onMouseLeave={() => {
          setHovered(false);
          onMouseLeave?.();
        }}
      >
        <button
          type="button"
          onClick={onClick}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            flex: 1,
            minWidth: 0,
            height: "100%",
            padding: 0,
            border: "none",
            background: "transparent",
            font: "inherit",
            textAlign: "left",
            cursor: onClick ? "pointer" : "default",
          }}
          aria-label={label}
        >
          {content}
        </button>
        {trailing ? <div style={{ flexShrink: 0, display: "flex", alignItems: "center" }}>{trailing}</div> : null}
      </div>
    </div>
  );
}

type ProjectNavItem = {
  key: string;
  name: string;
  href: string;
  icon: React.ElementType;
  shouldRender: boolean;
};

function NavGlyph({ icon: IconCmp, active }: { icon: React.ElementType; active?: boolean }) {
  return (
    <span
      style={{
        display: "flex",
        width: 16,
        height: 16,
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
        color: active ? TEXT_DARK : TEXT_FAINT,
      }}
    >
      <IconCmp className="size-4" />
    </span>
  );
}

/** Plane project as a List — accordion to Tasks / Sprints / … */
const SpaceProjectItem = observer(function SpaceProjectItem({
  projectId,
  workspaceSlug,
  index,
  indentLevel = 1,
  showRail = true,
  /** When false, stay collapsed even if the current route is inside this space (Favorites). */
  autoExpandOnRoute = true,
}: {
  projectId: string;
  workspaceSlug: string;
  index: number;
  indentLevel?: 0 | 1;
  showRail?: boolean;
  autoExpandOnRoute?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { getPartialProjectById, getProjectAnalyticsCountById } = useProject();
  const { allowPermissions } = useUserPermissions();
  const project = getPartialProjectById(projectId);
  const [isOpen, setIsOpen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const {
    publishModalOpen,
    leaveProjectModalOpen,
    handleLeaveProject,
    handleCopyText,
    handlePublishModal,
    handleLeaveProjectModal,
  } = useProjectActions({ workspaceSlug, projectId });

  const navItems = useMemo((): ProjectNavItem[] => {
    if (!project) return [];
    return [
      {
        key: "work_items",
        name: "Tasks",
        href: `/${workspaceSlug}/projects/${projectId}/issues`,
        icon: WorkItemsOutline,
        shouldRender: true,
      },
      {
        key: "cycles",
        name: "Sprints",
        href: `/${workspaceSlug}/projects/${projectId}/cycles`,
        icon: CyclesOutline,
        shouldRender: project.cycle_view ?? false,
      },
      {
        key: "modules",
        name: "Epics",
        href: `/${workspaceSlug}/projects/${projectId}/modules`,
        icon: ModuleOutline,
        shouldRender: project.module_view ?? false,
      },
      {
        key: "views",
        name: "Views",
        href: `/${workspaceSlug}/projects/${projectId}/views`,
        icon: ViewsOutline,
        shouldRender: project.issue_views_view ?? false,
      },
      {
        key: "pages",
        name: "Docs",
        href: `/${workspaceSlug}/projects/${projectId}/pages`,
        icon: PagesOutline,
        shouldRender: project.page_view ?? false,
      },
      {
        key: "intake",
        name: "Intake",
        href: `/${workspaceSlug}/projects/${projectId}/intake`,
        icon: IntakeOutline,
        shouldRender: project.inbox_view ?? false,
      },
    ].filter((item) => item.shouldRender);
  }, [project, workspaceSlug, projectId]);

  useEffect(() => {
    if (!autoExpandOnRoute) return;
    if (pathname.includes(`/projects/${projectId}`)) setIsOpen(true);
  }, [pathname, projectId, autoExpandOnRoute]);

  if (!project) return null;

  const isAdmin = allowPermissions([EUserPermissions.ADMIN], EUserPermissionsLevel.PROJECT, workspaceSlug, project.id);
  const isAuthorized = allowPermissions(
    [EUserPermissions.ADMIN, EUserPermissions.MEMBER],
    EUserPermissionsLevel.PROJECT,
    workspaceSlug,
    project.id
  );

  const onProjectPath = pathname.includes(`/projects/${projectId}`);
  const isOnTaskViewTab = Boolean(pathname.match(new RegExp(`/projects/${projectId}/views/[^/]+`)));
  const onNavChild = navItems.some((item) => pathname.includes(item.href)) || isOnTaskViewTab;
  const isActive = onProjectPath && !onNavChild;
  const count = getProjectAnalyticsCountById(projectId)?.total_issues;
  const iconColor = isActive || isOpen ? TEXT_DARK : LIST_ICON_COLORS[index % LIST_ICON_COLORS.length];
  const showActions = hovered || menuOpen;

  return (
    <div>
      <PublishProjectModal isOpen={publishModalOpen} projectId={projectId} onClose={() => handlePublishModal(false)} />
      <LeaveProjectModal
        project={project}
        isOpen={leaveProjectModalOpen}
        onClose={() => handleLeaveProjectModal(false)}
      />
      <Row
        indentLevel={indentLevel}
        showRail={showRail}
        active={isActive}
        icon={
          hovered || menuOpen ? (
            <span
              aria-hidden
              style={{
                display: "flex",
                width: 16,
                height: 16,
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
                transform: isOpen ? "none" : "rotate(-90deg)",
                transition: "transform 140ms ease",
              }}
            >
              <Icon src="/icons/home-nav/chevron.svg" size={14} />
            </span>
          ) : (
            <ListIcon color={iconColor} />
          )
        }
        label={project.name}
        count={showActions ? undefined : count}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onClick={() => setIsOpen((open) => !open)}
        trailing={
          <div
            style={{
              opacity: showActions ? 1 : 0,
              pointerEvents: showActions ? "auto" : "none",
              transition: "opacity 120ms ease",
            }}
          >
            <ProjectActionsMenu
              workspaceSlug={workspaceSlug}
              project={project}
              isAdmin={isAdmin}
              isAuthorized={isAuthorized}
              onCopyText={handleCopyText}
              onLeaveProject={handleLeaveProject}
              onPublishModal={() => handlePublishModal(true)}
              onOpenChange={setMenuOpen}
            />
          </div>
        }
      />
      {isOpen
        ? navItems.map((item) => {
            const active =
              item.key === "work_items"
                ? pathname.includes(item.href) || isOnTaskViewTab
                : item.key === "views"
                  ? pathname.includes(item.href) && !isOnTaskViewTab
                  : pathname.includes(item.href);
            return (
              <Row
                key={item.key}
                indentLevel={(indentLevel + 1) as 1 | 2}
                showRail={showRail}
                active={active}
                icon={<NavGlyph icon={item.icon} active={active} />}
                label={item.name}
                onClick={() => router.push(`${item.href}/`)}
              />
            );
          })
        : null}
    </div>
  );
});

function SectionLabel({
  label,
  action,
  onActionClick,
}: {
  label: string;
  action?: React.ReactNode;
  onActionClick?: () => void;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        height: 24,
        margin: "0 8px",
        paddingLeft: 5,
        paddingRight: 4,
      }}
    >
      <span
        style={{
          fontFamily: FONT,
          fontSize: 12,
          fontWeight: 500,
          lineHeight: "16px",
          color: TEXT,
          flex: 1,
        }}
      >
        {label}
      </span>
      {action ? (
        onActionClick ? (
          <button
            type="button"
            aria-label={`Add ${label}`}
            onClick={onActionClick}
            style={{
              display: "flex",
              padding: 0,
              border: "none",
              background: "transparent",
              cursor: "pointer",
            }}
          >
            {action}
          </button>
        ) : (
          action
        )
      ) : null}
    </div>
  );
}

const LIST_ICON_COLORS = ["#838383", "#29C56A", "#3E8BFF", "#F5A623", "#E06C75", "#C678DD"];

/**  Space parent; nested rows are Plane projects (lists). */
const FavoritesTree = observer(function FavoritesTree({ workspaceSlug }: { workspaceSlug: string }) {
  const { favoriteProjectIds } = useProject();
  if (favoriteProjectIds.length === 0) return null;

  return (
    <div style={{ marginBottom: 8 }}>
      <SectionLabel label="Favorites" />
      {favoriteProjectIds.map((projectId, index) => (
        <SpaceProjectItem
          key={`fav-${projectId}`}
          projectId={projectId}
          workspaceSlug={workspaceSlug}
          index={index}
          indentLevel={0}
          showRail={false}
          autoExpandOnRoute={false}
        />
      ))}
    </div>
  );
});

const SpaceTree = observer(function SpaceTree({ workspaceSlug }: { workspaceSlug: string }) {
  const pathname = usePathname();
  const { joinedProjectIds, fetchProjectAnalyticsCount } = useProject();
  const [isOpen, setIsOpen] = useState(true);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (!workspaceSlug) return;
    void fetchProjectAnalyticsCount(workspaceSlug, { fields: "total_issues" });
  }, [workspaceSlug, fetchProjectAnalyticsCount]);

  // Keep accordion open when navigating into a nested project
  useEffect(() => {
    if (joinedProjectIds.some((id) => pathname.includes(`/projects/${id}`))) {
      setIsOpen(true);
    }
  }, [pathname, joinedProjectIds]);

  return (
    <div onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}>
      <Row
        icon={
          hovered ? (
            <span
              aria-hidden
              style={{
                display: "flex",
                width: 20,
                height: 20,
                borderRadius: 5,
                background: "rgba(0,0,0,0.06)",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
                transform: isOpen ? "none" : "rotate(-90deg)",
                transition: "transform 140ms ease",
              }}
            >
              <Icon src="/icons/home-nav/chevron.svg" size={14} />
            </span>
          ) : (
            <span
              style={{
                display: "flex",
                width: 20,
                height: 20,
                borderRadius: 5,
                background: "#6049e7",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 12,
                fontWeight: 700,
                color: "#fff",
                flexShrink: 0,
              }}
            >
              S
            </span>
          )
        }
        label="Space"
        onClick={() => setIsOpen((open) => !open)}
      />

      {isOpen
        ? joinedProjectIds.map((projectId, index) => (
            <SpaceProjectItem key={projectId} projectId={projectId} workspaceSlug={workspaceSlug} index={index} />
          ))
        : null}
    </div>
  );
});

export const HomeSidebar = observer(function HomeSidebar() {
  const [headerHovered, setHeaderHovered] = useState(false);
  const { setCollapsed } = useHomeSidebar();
  const { toggleCreateIssueModal, toggleCreateProjectModal } = useCommandPalette();
  const { data: currentUser } = useUser();
  const { workspaceSlug } = useParams();
  const pathname = usePathname();
  const router = useRouter();
  const slug = workspaceSlug?.toString() ?? "";
  const { currentWorkspace } = useWorkspace();
  const workspaceName = currentWorkspace?.name ?? slug;
  const yourWorkHref = currentUser?.id ? `/${slug}/profile/${currentUser.id}/` : undefined;
  const isOnYourWork =
    !!currentUser?.id && pathname.includes(`/profile/${currentUser.id}`) && !pathname.includes("/activity");

  return (
    <aside
      aria-label="Home sidebar"
      style={{
        position: "relative",
        display: "flex",
        flexDirection: "column",
        // Figma cu-nav-sidebar-container: 256px (255 content + divider strip)
        width: 256,
        minWidth: 256,
        maxWidth: 256,
        height: "100%",
        background: BG,
        fontFamily: FONT,
        overflow: "hidden",
        flexShrink: 0,
      }}
    >
      {/* Right edge separator vs Plane content */}
      <div
        aria-hidden
        style={{
          position: "absolute",
          top: 0,
          right: 0,
          width: 1,
          height: "100%",
          background: DIVIDER,
          pointerEvents: "none",
          zIndex: 1,
        }}
      />
      {/* Header — hover reveals Search / Filter / Collapse */}
      <div
        onMouseEnter={() => setHeaderHovered(true)}
        onMouseLeave={() => setHeaderHovered(false)}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          height: 40,
          padding: "0 8px 0 12px",
          flexShrink: 0,
          background: BG,
          gap: 8,
        }}
      >
        <span
          style={{
            fontSize: 16,
            fontWeight: 600,
            lineHeight: "20px",
            letterSpacing: "-0.32px",
            color: TEXT_DARK,
            flexShrink: 0,
          }}
        >
          Home
        </span>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-end",
            marginLeft: "auto",
            minWidth: 0,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              overflow: "hidden",
              maxWidth: headerHovered ? 92 : 0,
              opacity: headerHovered ? 1 : 0,
              transform: headerHovered ? "translateX(0)" : "translateX(10px)",
              transition:
                "max-width 220ms cubic-bezier(0.32, 0.72, 0, 1), opacity 180ms cubic-bezier(0.32, 0.72, 0, 1), transform 220ms cubic-bezier(0.32, 0.72, 0, 1)",
              pointerEvents: headerHovered ? "auto" : "none",
            }}
          >
            <HeaderIconButton src="/icons/home-nav/search.svg" label="Search" />
            <HeaderIconButton src="/icons/home-nav/filter.svg" label="Filter" />
            <HeaderIconButton
              src="/icons/home-nav/collapse.svg"
              label="Collapse sidebar"
              title="Close sidebar ⌘\\"
              onClick={() => setCollapsed(true)}
            />
          </div>
          <CreateMenuButton />
        </div>
      </div>

      {/* Scrollable tree */}
      <div style={{ flex: 1, overflowY: "auto", overflowX: "hidden", paddingTop: 8, paddingBottom: 20 }}>
        <Row icon={<Icon src="/icons/home-nav/new.svg" />} label="New" onClick={() => toggleCreateIssueModal(true)} />
        <Row
          icon={<Icon src="/icons/home-nav/inbox.svg" />}
          label="Inbox"
          onClick={() => {
            if (slug) router.push(`/${slug}/notifications/`);
          }}
        />
        <Row icon={<Icon src="/icons/home-nav/assigned-comments.svg" />} label="Assigned Comments" />
        <Row icon={<Icon src="/icons/home-nav/meetings.svg" />} label="Meetings" />
        <Row
          icon={<Icon src="/icons/home-nav/my-tasks.svg" />}
          label="Your work"
          active={isOnYourWork}
          onClick={() => {
            if (yourWorkHref) router.push(yourWorkHref);
          }}
        />

        <div style={{ height: 1, background: DIVIDER, margin: "12px 12px 8px" }} />

        {slug ? <FavoritesTree workspaceSlug={slug} /> : null}

        <SectionLabel
          label="Spaces"
          onActionClick={() => toggleCreateProjectModal(true)}
          action={
            <span
              style={{
                display: "flex",
                width: 20,
                height: 20,
                borderRadius: 5,
                background: "rgba(0,0,0,0.06)",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Icon src="/icons/home-nav/plus-sm.svg" />
            </span>
          }
        />

        <Row
          icon={
            <span
              style={{
                display: "flex",
                width: 20,
                height: 20,
                borderRadius: 5,
                background: "#fff",
                border: `1px solid ${DIVIDER}`,
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <img
                src="/icons/home-nav/all-tasks.svg"
                alt=""
                width={14}
                height={20}
                style={{ display: "block", width: 14, height: 20 }}
              />
            </span>
          }
          label="All Tasks"
          suffix={workspaceName ? ` - ${workspaceName}` : undefined}
          active={pathname.includes("/workspace-views/all-issues")}
          onClick={() => {
            if (slug) router.push(`/${slug}/workspace-views/all-issues/`);
          }}
        />

        {slug ? <SpaceTree workspaceSlug={slug} /> : null}

        <Row icon={<Icon src="/icons/home-nav/more-muted.svg" />} label="More" labelColor={TEXT_FAINT} />
        <Row
          icon={<Icon src="/icons/home-nav/plus.svg" />}
          label="New Space"
          labelColor={TEXT_MUTED}
          onClick={() => toggleCreateProjectModal(true)}
        />
      </div>
    </aside>
  );
});
