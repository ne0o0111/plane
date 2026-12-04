# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

"""Project view options contract tests: access (Private/Public), lock/unlock
(Protect view), member collaboration on public views, and sort_order ordering."""

from uuid import uuid4

import pytest
from rest_framework import status
from rest_framework.test import APIClient

from plane.db.models import IssueView, Project, ProjectMember, User, WorkspaceMember


def _user(prefix):
    suffix = uuid4().hex[:8]
    return User.objects.create(email=f"{prefix}-{suffix}@plane.so", username=f"{prefix}_{suffix}")


def _project_with_owner(workspace, identifier, owner):
    project = Project.objects.create(name=f"{identifier} project", identifier=identifier, workspace=workspace)
    ProjectMember.objects.create(workspace=workspace, project=project, member=owner, role=20)
    return project


@pytest.mark.contract
class TestProjectViewOptions:
    @pytest.mark.django_db
    def test_owner_can_lock_and_unlock_project_view(self, session_client, workspace, create_user):
        project = _project_with_owner(workspace, "LCK", create_user)
        view = IssueView.objects.create(
            name="Board", query={}, project=project, workspace=workspace, owned_by=create_user
        )
        url = f"/api/workspaces/{workspace.slug}/projects/{project.id}/views/{view.id}/"

        lock_res = session_client.patch(url, {"is_locked": True}, format="json")
        assert lock_res.status_code == status.HTTP_200_OK
        view.refresh_from_db()
        assert view.is_locked is True

        blocked_res = session_client.patch(url, {"name": "Blocked Rename"}, format="json")
        assert blocked_res.status_code == status.HTTP_400_BAD_REQUEST
        view.refresh_from_db()
        assert view.name == "Board"

        unlock_res = session_client.patch(url, {"is_locked": False}, format="json")
        assert unlock_res.status_code == status.HTTP_200_OK
        view.refresh_from_db()
        assert view.is_locked is False

    @pytest.mark.django_db
    def test_owner_can_toggle_private_access_and_non_owner_cannot_edit_private(
        self, session_client, workspace, create_user
    ):
        owner = _user("viewowner")
        WorkspaceMember.objects.create(workspace=workspace, member=owner, role=15)
        project = _project_with_owner(workspace, "PRV", owner)
        # create_user is a regular project member (role=15)
        ProjectMember.objects.create(workspace=workspace, project=project, member=create_user, role=15)

        view = IssueView.objects.create(
            name="Shared List", query={}, project=project, workspace=workspace, owned_by=owner, access=1
        )
        url = f"/api/workspaces/{workspace.slug}/projects/{project.id}/views/{view.id}/"

        # Member can update unlocked public view (e.g. autosave display_filters / rename)
        edit_res = session_client.patch(url, {"name": "Team List"}, format="json")
        assert edit_res.status_code == status.HTTP_200_OK
        view.refresh_from_db()
        assert view.name == "Team List"

        # Non-owner non-admin cannot lock or change access
        forbid_lock = session_client.patch(url, {"is_locked": True}, format="json")
        assert forbid_lock.status_code == status.HTTP_403_FORBIDDEN

        forbid_access = session_client.patch(url, {"access": 0}, format="json")
        assert forbid_access.status_code == status.HTTP_403_FORBIDDEN

        # Owner switches view to private; non-owner member can no longer edit it
        owner_client = APIClient()
        owner_client.force_authenticate(user=owner)
        priv_res = owner_client.patch(url, {"access": 0}, format="json")
        assert priv_res.status_code == status.HTTP_200_OK

        denied_edit = session_client.patch(url, {"name": "Intrude"}, format="json")
        assert denied_edit.status_code == status.HTTP_403_FORBIDDEN

    @pytest.mark.django_db
    def test_views_list_returns_in_sort_order(self, session_client, workspace, create_user):
        project = _project_with_owner(workspace, "ORD", create_user)
        v1 = IssueView.objects.create(name="Zeta", query={}, project=project, workspace=workspace, owned_by=create_user)
        v2 = IssueView.objects.create(
            name="Alpha", query={}, project=project, workspace=workspace, owned_by=create_user
        )

        res = session_client.get(f"/api/workspaces/{workspace.slug}/projects/{project.id}/views/")
        assert res.status_code == status.HTTP_200_OK
        ids = [item["id"] for item in res.json()]
        assert ids == [str(v1.id), str(v2.id)]

    @pytest.mark.django_db
    def test_project_admin_can_lock_and_unlock_public_view_created_by_member(
        self, session_client, workspace, create_user
    ):
        member = _user("viewcreator")
        WorkspaceMember.objects.create(workspace=workspace, member=member, role=15)
        project = _project_with_owner(workspace, "ADM", create_user)
        ProjectMember.objects.create(workspace=workspace, project=project, member=member, role=15)

        view = IssueView.objects.create(
            name="Member View", query={}, project=project, workspace=workspace, owned_by=member, access=1
        )
        url = f"/api/workspaces/{workspace.slug}/projects/{project.id}/views/{view.id}/"

        # create_user is project admin (role=20)
        lock_res = session_client.patch(url, {"is_locked": True}, format="json")
        assert lock_res.status_code == status.HTTP_200_OK
        view.refresh_from_db()
        assert view.is_locked is True

        unlock_res = session_client.patch(url, {"is_locked": False}, format="json")
        assert unlock_res.status_code == status.HTTP_200_OK
        view.refresh_from_db()
        assert view.is_locked is False
