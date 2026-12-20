import { Locator } from "@playwright/test";

import { Locators } from "../locators";
import { BasePage } from "./basePage";

/**
 * Class representing the user Dashboard page.
 * Provides navigation, button actions, and verifications for dashboard content.
 */

export class MyDashboardPage<T extends Locators = Locators> extends BasePage<T> {
  // NAVIGATION ------------------------------------------------------------------------

  /**
   * Navigate to the "Communities" section from the dashboard.
   */
  async navigateToCommunities(): Promise<void> {
    await this.page.locator(this.locators.myDashboardPage.communitiesLink).click();
  }

  /**
   * Navigate directly to the "My Dashboard" page.
   */
  async navigateToMyDashboard() {
    await this.page.goto("/me/uploads");
  }

  /**
   * Opens the detail of the first record in the dashboard.
   */
  async firstRecordDetail() {
    await this.page.locator(this.locators.myDashboardPage.firstRecordDetail).click();
  }

  /**
   * Opens the first community card in the dashboard.
   */
  async navigateToFirstCommunity(): Promise<void> {
    await this.page.locator(this.locators.myDashboardPage.firstCommunityCard).click();
  }

  /**
   * Navigate to the "Requests" section of the dashboard.
   */
  async navigateToRequests(): Promise<void> {
    await this.page.locator(this.locators.myDashboardPage.requestsLink).click();
  }

  // BUTTONS ---------------------------------------------------------------------------

  /**
   * Clicks the edit button for the first record in the dashboard.
   */
  async clickEditButton() {
    await this.page
      .locator(this.locators.myDashboardPage.editFirstRecordButton)
      .click();
  }

  /**
   * Clicks the "Accept" button for a request at a given index.
   * @param index Index of the request (default 0).
   */
  async clickAcceptButton(index = 0) {
    await this.page.locator(this.locators.myDashboardPage.acceptButton(index)).click();
  }

  /**
   * Clicks the "Decline" button for a request at a given index.
   * @param index Index of the request (default 0).
   */
  async clickDeclineButton(index = 0) {
    await this.page.locator(this.locators.myDashboardPage.declineButton(index)).click();
  }

  /**
   * The "Decline" button of a request.
   * @param index Index of the request (default 0).
   */
  declineButton(index = 0): Locator {
    return this.visible(this.locators.myDashboardPage.declineButton(index));
  }

  /**
   * Confirms the accept action by clicking the confirmation button.
   */
  async clickAcceptButtonConfirm() {
    await this.page.locator(this.locators.myDashboardPage.acceptConfirmButton).click();
  }

  /**
   * Confirms the decline action by clicking the confirmation button.
   */
  async clickDeclineButtonConfirm() {
    await this.page.locator(this.locators.myDashboardPage.declineConfirmButton).click();
  }

  /**
   * Toggles the versions dropdown for a record.
   */
  async clickVersionsToggle() {
    await this.page.locator(this.locators.myDashboardPage.versionsToggle).click();
  }

  async acceptRequestAtIndex(index: number): Promise<void> {
    await this.page.locator(this.locators.myDashboardPage.acceptButton(index)).click();
    await this.page.locator(this.locators.myDashboardPage.acceptConfirmButton).click();
    await this.page.waitForLoadState("networkidle");
  }

  async declineRequestAtIndex(index: number): Promise<void> {
    await this.page.locator(this.locators.myDashboardPage.declineButton(index)).click();
    await this.page.locator(this.locators.myDashboardPage.declineConfirmButton).click();
    await this.page.waitForLoadState("networkidle");
  }

  // VERIFICATIONS -----------------------------------------------------------------------

  /** The "All done!" message shown when there are no open requests. */
  get allDoneMessage(): Locator {
    return this.visible(this.locators.myDashboardPage.allDoneMessage);
  }

  /** Label marking a record that has an unpublished new version. */
  get newVersionDraftLabel(): Locator {
    return this.visible(this.locators.myDashboardPage.newVersionDraftLabel);
  }

  /**
   * A record in the dashboard list, by title (use `toBeVisible` / `toHaveCount(0)`).
   * @param title Title as shown in the list.
   */
  recordTitle(title: string): Locator {
    return this.visible(this.locators.myDashboardPage.recordTitle(title));
  }

  /** The first record in the dashboard list. */
  get firstRecord(): Locator {
    return this.visible(this.locators.myDashboardPage.firstRecordDetail);
  }

  async getFirstRecordTitle(): Promise<string> {
    const first = this.page
      .locator(this.locators.myDashboardPage.firstRecordDetail)
      .first();
    const txt = await first.textContent();
    return txt?.trim() ?? "";
  }
}
