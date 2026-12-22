import { Locator } from "@playwright/test";

import { BasePage } from "./basePage";

/**
 * Class representing the user Dashboard page.
 * Provides navigation, button actions, and verifications for dashboard content.
 */

export class MyDashboardPage extends BasePage {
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

  /**
   * Opens a tab of the dashboard, optionally searching in it with its search field.
   * @param tab "uploads", "communities" or "requests".
   * @param query Search query, typed into the tab's search field.
   */
  async openTab(
    tab: "uploads" | "communities" | "requests",
    query?: string
  ): Promise<void> {
    await this.page.goto(`/me/${tab}`);
    if (query === undefined) return;
    const field = this.visible(this.locators.myDashboardPage.searchField);
    await field.fill(query);
    await field.press("Enter");
    await this.page.waitForURL(/[?&]q=/);
  }

  /** Shows the closed requests of the requests tab. */
  async showClosedRequests(): Promise<void> {
    await this.visible(this.locators.myDashboardPage.closedRequestsButton).click();
  }

  // BUTTONS ---------------------------------------------------------------------------

  /**
   * Toggles the versions dropdown for a record.
   */
  async clickVersionsToggle() {
    await this.page.locator(this.locators.myDashboardPage.versionsToggle).click();
  }

  /**
   * Accepts a request in the requests list.
   * @param title Text in the request's title, e.g. the community's title.
   */
  async acceptRequest(title: string): Promise<void> {
    await this.page
      .locator(this.locators.myDashboardPage.requestItem(title))
      .locator(this.locators.myDashboardPage.acceptButton)
      .click();
    await this.clickAndWaitForApi(
      this.page.locator(this.locators.myDashboardPage.acceptConfirmButton),
      /^POST \/api\/requests\/[^/]+\/actions\/accept$/
    );
  }

  /**
   * Declines a request in the requests list.
   * @param title Text in the request's title, e.g. the community's title.
   */
  async declineRequest(title: string): Promise<void> {
    await this.page
      .locator(this.locators.myDashboardPage.requestItem(title))
      .locator(this.locators.myDashboardPage.declineButton)
      .click();
    await this.clickAndWaitForApi(
      this.page.locator(this.locators.myDashboardPage.declineConfirmButton),
      /^POST \/api\/requests\/[^/]+\/actions\/decline$/
    );
  }

  // REQUEST DETAIL ----------------------------------------------------------------------

  /**
   * Opens a request's page.
   * @param id Id of the request, e.g. from its API response.
   */
  async openRequest(id: string): Promise<void> {
    await this.page.goto(`/me/requests/${id}`);
  }

  /**
   * Posts a comment on the open request.
   * @param text Plain text of the comment.
   */
  async commentOnRequest(text: string): Promise<void> {
    const { myDashboardPage } = this.locators;
    // typed, not filled: the comment button is enabled on key events
    await this.page
      .frameLocator(myDashboardPage.requestCommentEditor)
      .locator("body")
      .pressSequentially(text);
    await this.clickAndWaitForApi(
      this.page.locator(myDashboardPage.requestCommentButton),
      /^POST \/api\/requests\/[^/]+\/comments$/
    );
  }

  /**
   * Declines or cancels the open request.
   * @param action "decline" (the receiver) or "cancel" (the creator).
   * @param comment Optional comment, posted with the action.
   */
  async closeRequest(action: "decline" | "cancel", comment?: string): Promise<void> {
    const { myDashboardPage } = this.locators;
    await this.page.locator(myDashboardPage.requestActionButton(action)).click();
    if (comment)
      await this.page
        .frameLocator(myDashboardPage.requestActionEditor)
        .locator("body")
        .pressSequentially(comment);
    // the request page reloads itself after an action (invenio-requests); a navigation
    // started before that reload (e.g. as another user) never finishes loading
    const reloaded = this.page.waitForEvent("load");
    await this.clickAndWaitForApi(
      this.page.locator(myDashboardPage.requestActionConfirmButton),
      new RegExp(`^POST /api/requests/[^/]+/actions/${action}$`)
    );
    await reloaded;
  }

  /**
   * A comment in the open request's timeline (use `toBeVisible`).
   * @param text A part of the comment's text.
   */
  requestComment(text: string): Locator {
    return this.page.locator(this.locators.myDashboardPage.requestComment(text));
  }

  // VERIFICATIONS -----------------------------------------------------------------------

  /**
   * A request in the requests list (use `toBeVisible` / `toHaveCount(0)`).
   * @param title Text in the request's title, e.g. the community's title.
   */
  request(title: string): Locator {
    return this.page.locator(this.locators.myDashboardPage.requestItem(title));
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
