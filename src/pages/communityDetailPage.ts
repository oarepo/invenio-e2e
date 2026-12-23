import { Locator, expect } from "@playwright/test";

import { BasePage } from "./basePage";

/** Community sections that have their own URL (`/communities/<slug>/<section>`). */
export type CommunitySection =
  | "about"
  | "browse"
  | "browse/subcommunities"
  | "curation-policy"
  | "invitations"
  | "members"
  | "membership-requests"
  | "requests"
  | "settings"
  | "settings/collections"
  | "settings/pages"
  | "settings/privileges"
  | "settings/submission-policy";

/**
 * Represents the Community Detail page.
 * Provides methods to interact with and verify elements of a specific community.
 */

export class CommunityDetailPage extends BasePage {
  // NAVIGATION --------------------------------------------------------

  /**
   * Opens the community, or one of its sections, directly by URL.
   * @param slug Community slug (identifier).
   * @param section Section path below the community, e.g. "members" or "settings/privileges".
   */
  async openPage(slug: string, section?: CommunitySection): Promise<void> {
    await this.page.goto(`/communities/${slug}${section ? `/${section}` : ""}`);
    await this.page.waitForLoadState("networkidle");
  }

  /**
   * Opens the community and tells whether the current user can see it.
   * @param slug Community slug (identifier).
   * @returns True if the community page loaded successfully.
   */
  async isAccessible(slug: string): Promise<boolean> {
    const response = await this.page.goto(`/communities/${slug}`);
    await this.page.waitForLoadState("networkidle");
    // anonymous users are redirected to the (200 OK) login page
    return (
      (response?.ok() ?? false) &&
      !new URL(this.page.url()).pathname.startsWith("/login")
    );
  }

  /** Shows the closed requests (or invitations) of the open list. */
  async navigateToClosedRequests(): Promise<void> {
    // the filter is rendered twice (mobile and desktop): click the visible one
    await this.visible(this.locators.communityDetailPage.closedRequestsButton).click();
  }

  // FIELDS ------------------------------------------------------------

  /**
   * Edits the community name by appending '_EDITED'.
   * @returns The updated community name.
   */
  async editCommunityName(): Promise<string> {
    const nameField = this.page.locator(
      this.locators.communityDetailPage.communityNameInput
    );
    await nameField.waitFor({ state: "visible" });
    const currentName = await nameField.inputValue();
    const editedName = `${currentName}_EDITED`;
    await nameField.fill(editedName);
    return editedName;
  }

  /**
   * Fill the delete confirmation input with the community's identifier.
   */
  async fillDeleteConfirmationInput() {
    const identifier = await this.page
      .locator(this.locators.communityDetailPage.deleteIdentifierLabel)
      .textContent();
    if (identifier) {
      await this.page
        .locator(this.locators.communityDetailPage.deleteIdentifierInput)
        .fill(identifier);
    }
  }

  /**
   * Fill the Curation Policy editor with the provided text.
   * @param text Text to fill into the editor.
   */
  async fillCurationPolicy(text: string) {
    const iframe = this.page.frameLocator(
      this.locators.communityDetailPage.curationPolicyIframe
    );
    const body = iframe.locator("body");
    await body.fill(text);
  }

  /**
   * Fill the About page editor with the provided text.
   * @param text Text to fill into the editor.
   */
  async fillAboutPage(text: string) {
    const iframe = this.page.frameLocator(
      this.locators.communityDetailPage.aboutPageIframe
    );
    const body = iframe.locator("body");
    await body.fill(text);
  }

  /**
   * Get the current community header name text.
   * @returns The community name as a string.
   */
  async getCommunityHeaderName(): Promise<string> {
    const text = await this.page
      .locator(this.locators.communityDetailPage.headerCommunityName)
      .textContent();
    return text?.trim() ?? "";
  }

  /**
   * Invites a user from the members page.
   * @param email Email of the invited user.
   * @param role Community role id (see `communityRoles`).
   */
  async inviteMember(email: string, role: string): Promise<void> {
    await this.clickInviteButton();

    const input = this.page.locator(
      this.locators.communityDetailPage.memberDropdownInput
    );
    await input.fill(email);

    const suggestion = this.page.locator(
      this.locators.communityDetailPage.memberSuggestion(email)
    );
    await suggestion.click();
    // the (multi-select) user dropdown stays open and covers the roles: close it
    await this.page.locator(this.locators.global.dialogHeading).click();

    await this.page
      .locator(this.locators.communityDetailPage.inviteRoleRadio(role))
      .click();

    await this.clickAndWaitForApi(
      this.page.locator(this.locators.communityDetailPage.inviteConfirmButton),
      /^POST \/api\/communities\/[^/]+\/invitations$/
    );
  }

  /**
   * Row of an invitation in the invitations list (open or closed).
   * @param name Name (or email) of the invited user.
   */
  invitationRow(name: string): Locator {
    return this.visible(this.locators.communityDetailPage.invitationRow(name));
  }

  /**
   * Changes the role of a pending invitation in the invitations list.
   * @param name Name of the invited user.
   * @param role Community role id (see `communityRoles`).
   */
  async setInvitationRole(name: string, role: string): Promise<void> {
    const locators = this.locators.communityDetailPage;
    // the options have no ids: they are in the order of the roles the page lists
    const roles = JSON.parse(
      (await this.page
        .locator(locators.rolesCanInvite)
        .first()
        .getAttribute("data-communities-roles-can-invite")) ?? "{}"
    ) as { user?: { name: string }[] };
    const index = (roles.user ?? []).findIndex((r) => r.name === role);
    this.expect(index, `role ${role} should be offered`).toBeGreaterThanOrEqual(0);
    const row = this.invitationRow(name);
    await row.locator(locators.invitationRoleDropdown).click();
    await this.clickAndWaitForApi(
      row.locator(locators.invitationRoleOption).nth(index),
      /^PUT \/api\/communities\/[^/]+\/invitations$/
    );
  }

  /**
   * Cancels a pending invitation in the invitations list.
   * @param name Name of the invited user.
   */
  async cancelInvitation(name: string): Promise<void> {
    await this.invitationRow(name)
      .locator(this.locators.communityDetailPage.invitationCancelButton)
      .click();
    // the same confirmation dialog as a request's cancel action
    await this.clickAndWaitForApi(
      this.page.locator(this.locators.myDashboardPage.requestActionConfirmButton),
      /^POST \/api\/requests\/[^/]+\/actions\/cancel$/
    );
  }

  /** The "You" label next to the current user in the members list. */
  get youLabel(): Locator {
    return this.visible(this.locators.communityDetailPage.youLabel);
  }

  async leaveCommunity(): Promise<void> {
    await this.page.locator(this.locators.communityDetailPage.leaveButton).click();
    const confirm = this.page.locator(
      this.locators.communityDetailPage.leaveConfirmButton
    );
    await this.clickAndWaitForApi(
      confirm,
      /^DELETE \/api\/communities\/[^/]+\/members$/
    );
  }

  /** The confirmation message shown after leaving the community. */
  get leaveCommunityMessage(): Locator {
    return this.visible(this.locators.communityDetailPage.leaveCommunityMessage);
  }

  /**
   * Row of a member in the members list.
   * @param name Name (or email) of the member.
   */
  memberRow(name: string): Locator {
    return this.visible(this.locators.communityDetailPage.memberRow(name));
  }

  /**
   * A request in the community's requests list.
   * @param title Text in the request's title (the record's title).
   */
  requestItem(title: string): Locator {
    return this.page.locator(this.locators.communityDetailPage.requestItem(title));
  }

  /** The members list once loaded (check it before checking that a member is absent). */
  get membersLoaded(): Locator {
    return this.visible(this.locators.communityDetailPage.membersLoaded);
  }

  /**
   * Removes a member from the community.
   * @param nameOrEmail Member's full name (as listed) or email.
   */
  async removeMember(nameOrEmail: string): Promise<void> {
    // fails if the member is not listed (instead of silently doing nothing)
    const removeBtn = this.page.locator(
      this.locators.communityDetailPage.memberRemoveButtonInRow(nameOrEmail)
    );
    await removeBtn.click();

    const confirm = this.page.locator(
      this.locators.communityDetailPage.removeConfirmButton
    );
    // the list is re-read from the search index, so wait for the server, not the row
    await this.clickAndWaitForApi(
      confirm,
      /^DELETE \/api\/communities\/[^/]+\/members$/
    );
  }

  // BUTTONS -----------------------------------------------------------

  /**
   * Clicks the Save button.
   */
  async clickSaveButton() {
    await this.saveCommunity(this.locators.communityDetailPage.saveButton);
  }

  /**
   * Clicks a settings "Save" button and waits until the server stored the community.
   * The profile (`/settings`) and pages (`/settings/pages`) forms reload the page after
   * saving; wait for that too, otherwise the reload interrupts the next navigation.
   * @param button Selector of the Save button.
   */
  private async saveCommunity(button: string) {
    const reloads = /\/settings(\/pages)?\/?$/.test(new URL(this.page.url()).pathname);
    const reloaded = reloads ? this.page.waitForEvent("load") : undefined;
    await this.clickAndWaitForApi(
      this.page.locator(button),
      /^PUT \/api\/communities\/[^/]+$/
    );
    await reloaded;
  }

  /**
   * Clicks the Delete Community button.
   */
  async clickDeleteCommunityButton() {
    await this.page
      .locator(this.locators.communityDetailPage.deleteCommunityButton)
      .click();
  }

  /**
   * Click the Permanently Delete button to confirm deletion.
   */
  async clickPermanentlyDeleteButton() {
    const btn = this.page.locator(
      this.locators.communityDetailPage.permanentlyDeleteButton
    );
    const settingsUrl = this.page.url();
    await btn.click();
    // the dialog redirects (to the communities list) once the community is deleted;
    // let that page finish loading - navigating away while its requests are still
    // in flight can leave the next page hanging on the (single-process) dev server
    await this.page.waitForURL((url) => url.href !== settingsUrl, {
      waitUntil: "networkidle",
    });
  }

  /**
   * Confirms deletion of community members in the delete dialog.
   */
  async clickMembersConfirmCheckbox(): Promise<void> {
    await this.page
      .locator(this.locators.communityDetailPage.deleteMembersCheckbox)
      .click();
  }

  /**
   * Confirms deletion of community records in the delete dialog.
   */
  async clickRecordsConfirmCheckbox(): Promise<void> {
    await this.page
      .locator(this.locators.communityDetailPage.deleteRecordsCheckbox)
      .click();
  }

  /**
   * Confirms deletion of community slug in the delete dialog.
   */
  async clickSlugConfirmCheckbox(): Promise<void> {
    await this.page
      .locator(this.locators.communityDetailPage.deleteSlugCheckbox)
      .click();
  }

  /**
   * Click the Invite button to open the invite dialog.
   */
  async clickInviteButton(): Promise<void> {
    await this.page.click(this.locators.communityDetailPage.inviteButton);
  }

  /**
   * Saves changes in the Privileges section.
   */
  async clickSaveButtonPrivileges(): Promise<void> {
    await this.saveCommunity(this.locators.communityDetailPage.saveButtonPrivileges);
  }

  /**
   * Sets community visibility in the Privileges section.
   * @param visibility Visibility option to select.
   */
  async setCommunityVisibility(visibility: "public" | "restricted"): Promise<void> {
    await this.page
      .locator(this.locators.communityDetailPage.visibilityOption(visibility))
      .click();
  }

  /**
   * Toggles an access status checkbox in the community records filters.
   * @param status Access status id ("open", "embargoed", "restricted", "metadata-only").
   */
  async toggleAccessStatusCheckbox(status: string): Promise<void> {
    const checkbox = this.page.locator(
      this.locators.communityDetailPage.filterCheckbox(status)
    );

    await checkbox.click();
  }

  /**
   * The results list, if it has exactly `count` results.
   * @param count Expected number of results.
   */
  resultsCount(count: number): Locator {
    return this.visible(this.locators.communityDetailPage.resultsCount(count));
  }

  // ACTIONS -----------------------------------------------------------

  /**
   * Accepts and publishes a submission from the community's requests list.
   * @param title Text in the request's title (the record's title).
   */
  async acceptAndPublishRequest(title: string): Promise<void> {
    await this.page.click(
      this.locators.communityDetailPage.acceptAndPublishButton(title)
    );
    await this.clickAndWaitForApi(
      this.page.locator(
        this.locators.communityDetailPage.acceptAndPublishConfirmButton
      ),
      /^POST \/api\/requests\/[^/]+\/actions\/accept$/
    );
  }

  async selectSubmissionReviewPolicyByIndex(index: number): Promise<void> {
    await this.page
      .locator(this.locators.communityDetailPage.submissionReviewPolicyRadio(index))
      .click();
  }

  async setMyMemberVisibility(visibility: "public" | "hidden"): Promise<void> {
    const dropdown = this.page.locator(
      this.locators.communityDetailPage.myVisibilityDropdown
    );
    await dropdown.waitFor({ state: "visible" });
    const option = this.page.locator(
      this.locators.communityDetailPage.myVisibilityOption(visibility)
    );
    if ((await option.getAttribute("aria-checked")) === "true") return;
    await dropdown.click();
    await this.clickAndWaitForApi(option, /^PUT \/api\/communities\/[^/]+\/members$/);
  }

  /**
   * Toggles a facet checkbox of the records search.
   * @param key The facet value, e.g. "image" (resource type).
   */
  async toggleFilterCheckbox(key: string): Promise<void> {
    await this.page
      .locator(this.locators.communityDetailPage.filterCheckbox(key))
      .click();
  }

  async toggleViewAllVersions(): Promise<void> {
    await this.page
      .locator(this.locators.communityDetailPage.viewAllVersionsSlider)
      .click();
  }

  // MEMBERSHIP REQUESTS -----------------------------------------------

  /**
   * Asks to join the open community ("Request Membership"); ends on the request's page.
   * Needs `COMMUNITIES_ALLOW_MEMBERSHIP_REQUESTS` (set by `invenio-e2e-run-server`) and
   * a community whose member policy is open.
   * @param message Message to the community's managers.
   */
  async requestMembership(message: string): Promise<void> {
    const { communityDetailPage } = this.locators;
    await this.page.locator(communityDetailPage.requestMembershipButton).click();
    await this.page.locator(communityDetailPage.membershipMessageField).fill(message);
    await this.clickAndWaitForApi(
      this.page.locator(communityDetailPage.membershipSubmitButton),
      /^POST \/api\/communities\/[^/]+\/membership-requests$/
    );
    await this.page.waitForURL(/\/requests\/[^/]+$/);
  }

  /**
   * A request in Members → Membership Requests (use `toBeVisible`).
   * @param name Full name of the user who asks.
   */
  membershipRequestRow(name: string): Locator {
    return this.page.locator(
      this.locators.communityDetailPage.membershipRequestRow(name)
    );
  }

  /**
   * Accepts or declines a request in Members → Membership Requests.
   * @param name Full name of the user who asks.
   * @param action "accept" or "decline".
   */
  async decideMembershipRequest(
    name: string,
    action: "accept" | "decline"
  ): Promise<void> {
    const { communityDetailPage, myDashboardPage } = this.locators;
    await this.membershipRequestRow(name)
      .locator(communityDetailPage.membershipRequestButton(action))
      .click();
    // the confirmation dialog is invenio-requests', as in the dashboard
    await this.clickAndWaitForApi(
      this.page.locator(
        action === "accept"
          ? myDashboardPage.acceptConfirmButton
          : myDashboardPage.declineConfirmButton
      ),
      new RegExp(`^POST /api/requests/[^/]+/actions/${action}$`)
    );
  }

  // COLLECTIONS -------------------------------------------------------

  /**
   * Creates a section (collection tree) on `/settings/collections`.
   * @param slug Community slug (identifier).
   * @param title Section name as shown in its header.
   * @param treeSlug Identifier of the section.
   */
  async createCollectionTree(
    slug: string,
    title: string,
    treeSlug: string
  ): Promise<void> {
    const loc = this.locators.communityDetailPage;
    await this.openPage(slug, "settings/collections");
    await this.page.locator(loc.newCollectionTreeButton).click();
    await this.saveCollectionDialog(title, treeSlug, "collection-trees");
  }

  /**
   * Creates a collection in a section on `/settings/collections` (the open page).
   * @param treeTitle Title of the section.
   * @param title Collection name as shown in the list.
   * @param collectionSlug Identifier of the collection.
   * @param query Search query that selects the collection's records.
   */
  async createCollection(
    treeTitle: string,
    title: string,
    collectionSlug: string,
    query: string
  ): Promise<void> {
    const loc = this.locators.communityDetailPage;
    const section = this.page.locator(loc.collectionTreeSection(treeTitle));
    await section.locator(loc.newCollectionButton).click();
    await this.page.locator(loc.collectionQueryField).fill(query);
    await this.saveCollectionDialog(
      title,
      collectionSlug,
      "collection-trees/[^/]+/collections"
    );
  }

  private async saveCollectionDialog(title: string, slug: string, path: string) {
    const loc = this.locators.communityDetailPage;
    await this.page.locator(loc.collectionTitleField).fill(title);
    await this.page.locator(loc.collectionSlugField).fill(slug);
    await this.clickAndWaitForApi(
      this.page.locator(loc.collectionSaveButton),
      new RegExp(`^POST /api/communities/[^/]+/${path}$`)
    );
  }

  /**
   * Reopens `/settings/collections`, where sections load collapsed, expands the
   * section and returns the collection (use `toBeVisible`).
   * @param slug Community slug (identifier).
   * @param treeTitle Title of the section.
   * @param title Collection name as shown in the list.
   */
  async showCollectionInSettings(
    slug: string,
    treeTitle: string,
    title: string
  ): Promise<Locator> {
    const loc = this.locators.communityDetailPage;
    await this.openPage(slug, "settings/collections");
    await this.page
      .locator(loc.collectionTreeSection(treeTitle))
      .locator(loc.collectionTreeToggle)
      .click();
    return this.page.locator(loc.collectionSettingsItem(title));
  }

  /**
   * A collection link on the community's browse page (open it with
   * `openPage(slug, "browse")`; use `toBeVisible`).
   * @param treeSlug Identifier of the section.
   * @param collectionSlug Identifier of the collection.
   */
  collectionLink(treeSlug: string, collectionSlug: string): Locator {
    return this.page.locator(
      this.locators.communityDetailPage.collectionLink(treeSlug, collectionSlug)
    );
  }

  /**
   * A record in the results of the open collection page (use `toBeVisible`).
   * @param recordId Identifier of the record.
   */
  collectionRecord(recordId: string): Locator {
    return this.page
      .locator(this.locators.communityDetailPage.collectionRecord(recordId))
      .first();
  }

  // SUBCOMMUNITIES ----------------------------------------------------

  /**
   * Creates a new community as a subcommunity of a parent. The request to join is
   * accepted at once if the user owns the parent too.
   * @param parentSlug Identifier of the parent community.
   * @param name Name of the new community.
   * @param slug Identifier of the new community.
   */
  async createSubcommunity(
    parentSlug: string,
    name: string,
    slug: string
  ): Promise<void> {
    const { communityDetailPage } = this.locators;
    // by URL: only oarepo has an "Add sub-community" button in the community header
    await this.page.goto(`/communities/${parentSlug}/subcommunities/new`);
    await this.page.locator(communityDetailPage.subcommunityNameField).fill(name);
    await this.page.locator(communityDetailPage.subcommunityIdentifierField).fill(slug);
    await this.submitSubcommunityForm();
  }

  /**
   * Requests that an existing community of the user joins a parent community.
   * @param parentSlug Identifier of the parent community.
   * @param slug Identifier of the community that joins.
   */
  async requestToJoinParent(parentSlug: string, slug: string): Promise<void> {
    const { communityDetailPage } = this.locators;
    await this.page.goto(`/communities/${parentSlug}/subcommunities/new`);
    await this.page.locator(communityDetailPage.existingCommunityRadio).click();
    const picker = this.page.locator(communityDetailPage.existingCommunityPicker);
    await picker.locator("input.search").fill(slug);
    await picker.locator('[role="option"]').filter({ hasText: slug }).click();
    await this.submitSubcommunityForm();
  }

  private async submitSubcommunityForm(): Promise<void> {
    await this.clickAndWaitForApi(
      this.page.locator(this.locators.communityDetailPage.subcommunitySubmitButton),
      /^POST \/api\/communities\/[^/]+\/actions\/join-request$/
    );
    // the form then redirects to the request page: wait for it, or the redirect
    // interrupts the caller's next page.goto
    await this.page.waitForURL(/\/communities\/[^/]+\/requests\/[^/?#]+/);
  }

  /**
   * Opens the parent's browse page and returns the subcommunity's card (use
   * `toBeVisible`). The list is search based: reopen until the card is in.
   * @param parentSlug Identifier of the parent community.
   * @param slug Identifier of the subcommunity.
   */
  async showSubcommunity(parentSlug: string, slug: string): Promise<Locator> {
    const card = this.page.locator(
      this.locators.communityDetailPage.subcommunityCard(slug)
    );
    await expect(async () => {
      await this.page.goto(`/communities/${parentSlug}/browse`);
      await expect(card).toBeVisible({ timeout: 2_000 });
    }).toPass();
    return card;
  }

  /**
   * A subcommunity in the parent's list of subcommunities (open it with
   * `openPage(parentSlug, "browse/subcommunities")`; use `toBeVisible`).
   * @param slug Identifier of the subcommunity.
   */
  subcommunityItem(slug: string): Locator {
    return this.page.locator(this.locators.communityDetailPage.subcommunityItem(slug));
  }

  /**
   * The "Part of <parent>" link in the header of the open subcommunity.
   * @param parentSlug Identifier of the parent community.
   */
  parentCommunityLink(parentSlug: string): Locator {
    return this.page.locator(
      this.locators.communityDetailPage.parentCommunityLink(parentSlug)
    );
  }

  // VERIFICATION ------------------------------------------------------

  /**
   * Verifies that the community name matches the expected value.
   * @param expectedName Expected community name to verify.
   */
  async verifyCommunityName(expectedName: string) {
    const locator = this.page.locator(
      this.locators.communityDetailPage.headerCommunityName
    );
    await expect(locator).toHaveText(expectedName);
  }

  /**
   * Verify that the community name contains the expected value (useful after edits).
   * @param expectedName Expected text within the community name.
   */
  async verifyUpdatedCommunityName(expectedName: string): Promise<void> {
    // reload the Settings page to see the saved value
    await this.page.reload();

    const nameField = this.page.locator(
      this.locators.communityDetailPage.communityNameInput
    );

    await expect(nameField).toHaveValue(expectedName, { timeout: 15000 });
  }

  /** First item in the (closed) requests results. */
  get requestResults(): Locator {
    return this.visible(this.locators.communityDetailPage.closedRequestsResults);
  }

  async getCurationPolicyText(): Promise<string> {
    return (
      (
        await this.page
          .locator(this.locators.communityDetailPage.curationPolicyText)
          .textContent()
      )?.trim() ?? ""
    );
  }

  async getAboutText(): Promise<string> {
    return (
      (
        await this.page
          .locator(this.locators.communityDetailPage.aboutText)
          .textContent()
      )?.trim() ?? ""
    );
  }

  /** The "no records" message of an empty community. */
  get noRecordsMessage(): Locator {
    return this.visible(this.locators.communityDetailPage.communityNoRecordsMessage);
  }
}
