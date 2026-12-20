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
   * Toggles the versions dropdown for a record.
   */
  async clickVersionsToggle() {
    await this.page.locator(this.locators.myDashboardPage.versionsToggle).click();
  }

  async acceptRequestAtIndex(index: number): Promise<void> {
    await this.page.locator(this.locators.myDashboardPage.acceptButton(index)).click();
    await this.clickAndWaitForApi(
      this.page.locator(this.locators.myDashboardPage.acceptConfirmButton),
      /^POST \/api\/requests\/[^/]+\/actions\/accept$/
    );
  }

  async declineRequestAtIndex(index: number): Promise<void> {
    await this.page.locator(this.locators.myDashboardPage.declineButton(index)).click();
    await this.clickAndWaitForApi(
      this.page.locator(this.locators.myDashboardPage.declineConfirmButton),
      /^POST \/api\/requests\/[^/]+\/actions\/decline$/
    );
  }

  // VERIFICATIONS -----------------------------------------------------------------------

  /** The "All done!" message shown when there are no open requests. */
  get allDoneMessage(): Locator {
    return this.visible(this.locators.myDashboardPage.allDoneMessage);
  }

  /**
   * A record in the dashboard list, by title (use `toBeVisible` / `toHaveCount(0)`).
   * @param title Title as shown in the list.
   */
  recordTitle(title: string): Locator {
    return this.visible(this.locators.myDashboardPage.recordTitle(title));
  }

  /** The uploads list once loaded (check it before checking that a record is absent). */
  get uploadsLoaded(): Locator {
    return this.visible(this.locators.myDashboardPage.uploadsLoaded);
  }

  /** The first record in the dashboard list. */
  get firstRecord(): Locator {
    return this.visible(this.locators.myDashboardPage.firstRecordDetail);
  }
}
