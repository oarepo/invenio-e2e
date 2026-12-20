import { expect } from "@playwright/test";

import { Locators } from "../locators";
import { BasePage } from "./basePage";

/**
 * Represents the Community Detail page.
 * Provides methods to interact with and verify elements of a specific community.
 */

export class CommunityDetailPage<T extends Locators = Locators> extends BasePage<T> {
  // NAVIGATION --------------------------------------------------------

  /**
   * Opens the community (its records) directly by slug.
   * @param slug Community slug (identifier).
   */
  async openPage(slug: string): Promise<void> {
    await this.page.goto(`/communities/${slug}`);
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

  /**
   * Navigates to the Settings section.
   */
  async navigateToSettingsSection() {
    await this.page.click(this.locators.communityDetailPage.settingsTab);
  }

  /**
   * Navigates to the Records section.
   */
  async navigateToRecordsSection() {
    await this.page.click(this.locators.communityDetailPage.recordsTab);
  }

  /**
   * Navigates to the Members section.
   */
  async navigateToMembersSection() {
    await this.page.click(this.locators.communityDetailPage.membersTab);
    await this.page.waitForLoadState("networkidle");
  }

  /**
   * Navigates to the Curation Policy section.
   */
  async navigateToCurationPolicySection() {
    await this.page.click(this.locators.communityDetailPage.curationPolicyTab);
  }

  /**
   * Navigates to the About section.
   */
  async navigateToAboutSection() {
    await this.page.click(this.locators.communityDetailPage.aboutTab);
  }

  /**
   * Navigates to the Privileges section within community settings.
   */
  async navigateToPrivilegesSection(): Promise<void> {
    await this.page.click(this.locators.communityDetailPage.privilegesTab);
  }

  async navigateToFirstRecord(): Promise<void> {
    await this.page
      .locator(this.locators.communityDetailPage.firstRecordLink)
      .first()
      .click();
    await this.page.waitForLoadState("networkidle");
  }

  async navigateToRequestsSection(): Promise<void> {
    await this.page.locator(this.locators.communityDetailPage.requestsTab).click();
    await this.page.waitForLoadState("networkidle");
  }

  async navigateToReviewPolicy(): Promise<void> {
    await this.page.click(this.locators.communityDetailPage.reviewPolicyTab);
    await this.page.waitForLoadState("networkidle");
  }

  async navigateToPages(): Promise<void> {
    await this.page.click(this.locators.communityDetailPage.pagesTab);
    await this.page.waitForLoadState("networkidle");
  }

  async navigateToClosedRequests(): Promise<void> {
    await this.page.click(this.locators.communityDetailPage.closedRequestsButton);
    await this.page.waitForLoadState("networkidle");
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
    console.log(`Updated community name to: ${editedName}`);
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
      console.log(`Filled delete confirmation input with: ${identifier}`);
    }
  }

  /**
   * Select a member role checkbox by index.
   * @param index Index of the role checkbox to select.
   */
  async selectRoleByIndex(index: number): Promise<void> {
    await this.page
      .locator(this.locators.communityDetailPage.roleCheckbox(index))
      .click();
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

  async openInvitationsTab(): Promise<void> {
    await this.page.locator(this.locators.communityDetailPage.invitationsTab).click();
    await this.page.waitForLoadState("networkidle");
  }

  async inviteMember(
    email: string,
    role: "Reader" | "Curator" | "Manager" | "Owner"
  ): Promise<void> {
    await this.clickInviteButton();

    const input = this.page.locator(
      this.locators.communityDetailPage.memberDropdownInput
    );
    await input.waitFor({ state: "visible" });
    await input.fill(email);

    const suggestion = this.page.locator(
      this.locators.communityDetailPage.memberSuggestion(email)
    );
    await suggestion.waitFor({ state: "visible" });
    await suggestion.click();
    // the (multi-select) user dropdown stays open and covers the roles: close it
    await this.page.locator('[role="dialog"] h2').last().click();

    await this.page
      .locator(this.locators.communityDetailPage.inviteRoleRadio(role))
      .click();

    await this.clickInviteButtonConfirmation();
    await this.page.waitForLoadState("networkidle");
  }

  async isInvitationPresent(email: string): Promise<boolean> {
    return this.isPresent(
      this.locators.communityDetailPage.invitationRowByEmail(email)
    );
  }

  async isYouLabelPresent(): Promise<boolean> {
    return this.isPresent(this.locators.communityDetailPage.youLabel);
  }

  async leaveCommunity(): Promise<void> {
    await this.page.locator(this.locators.communityDetailPage.leaveButton).click();
    const confirm = this.page.locator(
      this.locators.communityDetailPage.leaveConfirmButton
    );
    await confirm.waitFor({ state: "visible" });
    await confirm.click();
    await this.page.waitForLoadState("networkidle");
  }

  async isLeaveCommunityMessageVisible(): Promise<boolean> {
    return this.isPresent(this.locators.communityDetailPage.leaveCommunityMessage);
  }

  async isMemberPresent(email: string): Promise<boolean> {
    return (
      (await this.page
        .locator(this.locators.communityDetailPage.memberRowByEmail(email))
        .count()) > 0
    );
  }

  async removeMemberByEmail(email: string): Promise<void> {
    // fails if the member is not listed (instead of silently doing nothing)
    const removeBtn = this.page.locator(
      this.locators.communityDetailPage.memberRemoveButtonInRow(email)
    );
    await removeBtn.click();

    const confirm = this.page.locator(
      this.locators.communityDetailPage.removeConfirmButton
    );
    await confirm.waitFor({ state: "visible" });
    // the list is re-read from the search index, so wait for the server, not the row
    const removed = this.page.waitForResponse(
      (r) => r.request().method() === "DELETE" && r.url().endsWith("/members")
    );
    await confirm.click();
    expect((await removed).ok()).toBeTruthy();
  }

  async setMemberRole(
    email: string,
    role: "Reader" | "Curator" | "Manager" | "Owner"
  ): Promise<void> {
    const dropdown = this.page.locator(
      this.locators.communityDetailPage.memberRoleDropdownInRow(email)
    );
    await dropdown.waitFor({ state: "visible" });
    await dropdown.click();

    const option = this.page.locator(
      this.locators.communityDetailPage.memberRoleOption(role)
    );
    await option.waitFor({ state: "visible" });
    await option.click();

    await this.page.waitForLoadState("networkidle");
  }

  // BUTTONS -----------------------------------------------------------

  /**
   * Clicks the Save button.
   */
  async clickSaveButton() {
    await this.saveCommunity(this.locators.communityDetailPage.saveButton);
  }

  /** Clicks a settings "Save" button and waits until the server stored the community. */
  private async saveCommunity(button: string) {
    const saved = this.page.waitForResponse(
      (r) => r.request().method() === "PUT" && r.url().includes("/api/communities/")
    );
    await this.page.locator(button).click();
    await saved;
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
    await btn.waitFor({ state: "visible" });
    if (await btn.isEnabled()) await btn.click();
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
   * Confirm the invitation by clicking the Invite button in the dialog.
   */
  async clickInviteButtonConfirmation() {
    await this.page
      .locator(this.locators.communityDetailPage.inviteConfirmButton)
      .click();
  }

  /**
   * Saves changes in the Privileges section.
   */
  async clickSaveButtonPrivileges(): Promise<void> {
    await this.saveCommunity(this.locators.communityDetailPage.saveButtonPrivileges);
  }

  /**
   * Sets community visibility in the Privileges section.
   * @param visibility Visibility option to select ("Restricted", "Public", "Hidden").
   */
  async setCommunityVisibility(
    visibility: "Restricted" | "Public" | "Hidden"
  ): Promise<void> {
    await this.page
      .locator(this.locators.communityDetailPage.visibilityOption(visibility))
      .click();

    await this.page.waitForLoadState("networkidle");
  }

  /**
   * Toggles an access status checkbox in the community records filters.
   * @param status Access status name (e.g., "Embargoed", "Metadata-only", "Open").
   */
  async toggleAccessStatusCheckbox(status: string): Promise<void> {
    const checkbox = this.page.locator(
      this.locators.communityDetailPage.accessStatusCheckbox(status)
    );

    await checkbox.waitFor({ state: "visible" });
    await checkbox.click();
    await this.page.waitForLoadState("networkidle");
  }

  /**
   * Verifies that the results count label with the given number is visible.
   * @param expectedNumber Expected number shown in the results count label.
   * @returns True if visible, otherwise false.
   */
  async isNumberPresent(expectedNumber: number): Promise<boolean> {
    return this.isPresent(
      this.locators.communityDetailPage.resultsCount(expectedNumber)
    );
  }

  // ACTIONS -----------------------------------------------------------

  async acceptAndPublishFirstRequest(): Promise<void> {
    await this.page.click(this.locators.communityDetailPage.acceptAndPublishButton);
    await this.page
      .locator(this.locators.communityDetailPage.acceptAndPublishConfirmButton)
      .click();
    await this.page.waitForLoadState("networkidle");
  }

  async selectSubmissionReviewPolicyByIndex(index: number): Promise<void> {
    await this.page
      .locator(this.locators.communityDetailPage.submissionReviewPolicyRadio(index))
      .click();
  }

  async setMyMemberVisibility(visibility: "Public" | "Hidden"): Promise<void> {
    const dropdown = this.page.locator(
      this.locators.communityDetailPage.myVisibilityDropdown
    );
    await dropdown.waitFor({ state: "visible" });
    if ((await dropdown.getAttribute("aria-label")) === `Visibility ${visibility}`)
      return;
    const saved = this.page.waitForResponse(
      (r) => r.request().method() === "PUT" && r.url().endsWith("/members")
    );
    await dropdown.click();
    await this.page.getByRole("option", { name: visibility }).click();
    await saved;
  }

  async toggleFilterCheckbox(label: string): Promise<void> {
    await this.page
      .locator(this.locators.communityDetailPage.filterCheckbox(label))
      .click();
    await this.page.waitForLoadState("networkidle");
  }

  async toggleViewAllVersions(): Promise<void> {
    await this.page
      .locator(this.locators.communityDetailPage.viewAllVersionsSlider)
      .click();
    await this.page.waitForLoadState("networkidle");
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
    // Ensure we are on the Settings page where the name input exists
    await this.navigateToSettingsSection();

    const nameField = this.page.locator(
      this.locators.communityDetailPage.communityNameInput
    );

    await expect(nameField).toHaveValue(expectedName, { timeout: 15000 });
  }

  /**
   * Verifies that the record date tag label is visible on the community Records page.
   */
  async verifyDateTag(): Promise<void> {
    const label = this.page.locator(
      this.locators.communityDetailPage.recordDateTagLabel
    );
    await expect(label.first()).toBeVisible();
  }

  async hasMemberRole(email: string, role: string): Promise<boolean> {
    const row = this.page.locator(
      this.locators.communityDetailPage.memberRowByEmail(email)
    );
    const txt = (await row.textContent()) ?? "";
    return txt.includes(role);
  }

  async hasAnyClosedRequest(): Promise<boolean> {
    return this.isPresent(this.locators.communityDetailPage.closedRequestsResults);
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

  /**
   * Verifies that no records are visible in the community listing.
   * Used after logout when restricted records should not be listed.
   */
  async verifyRestrictedRecordNotPresent(): Promise<boolean> {
    const noMsg = this.page.locator(
      this.locators.communityDetailPage.communityNoRecordsMessage
    );
    if (await noMsg.isVisible().catch(() => false)) return true;

    const items = this.page.locator(
      this.locators.communityDetailPage.communityRecordsListItems
    );
    const count = await items.count();

    // If nothing is listed, consider it "not present"
    return count === 0;
  }
}
