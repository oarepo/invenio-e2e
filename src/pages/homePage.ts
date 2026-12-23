import { Locator } from "@playwright/test";

import { BasePage } from "./basePage";
import { DepositPage } from "./depositPage";
import { SearchPage } from "./searchPage";

/**
 * Represents the Home Page.
 * Provides navigation, validation, and quick access to search or content creation.
 */

export class HomePage extends BasePage {
  // NAVIGATION -------------------------------------------------------------------------

  /**
   * Navigate to the Home page.
   * @returns The home page instance to allow method chaining.
   */
  async openPage(): Promise<void> {
    await this.page.goto("/");
    await this.validatePageLoaded();
  }

  // VALIDATION --------------------------------------------------------------------------

  /**
   * Validates that the home page has loaded by checking for the search field.
   */
  async validatePageLoaded(): Promise<void> {
    await super.validatePageLoaded();
    await this.page.waitForSelector(this.locators.homePage.searchField);
  }

  // FIELDS ------------------------------------------------------------------------------

  /**
   * Fills the search field with a given query.
   * @param query Text string to be entered into the search input field.
   */
  async fillSearchField(query: string): Promise<void> {
    const searchInput = this.page.locator(this.locators.homePage.searchField);
    await searchInput.fill(query);
    await this.expect(searchInput).toHaveValue(query);
  }

  // BUTTONS -----------------------------------------------------------------------------

  /**
   * Submits the search query and navigates to the Search Page.
   * @returns Instance of {@link SearchPage} after search is completed.
   */
  async submitSearch(): Promise<SearchPage> {
    const submitButton = this.page.locator(this.locators.homePage.searchButton);
    await submitButton.click();
    const nextPage = this.availablePages.searchPage;
    await nextPage.validatePageLoaded();
    return nextPage;
  }

  /**
   * Navigates to the Communities page by clicking the header link.
   */
  async goToCommunitiesPage(): Promise<void> {
    const communitiesLink = this.page
      .locator(this.locators.header.communitiesLink)
      .first();

    await Promise.all([
      this.page.waitForURL(/\/communities\/?(\?.*)?$/),
      communitiesLink.click(),
    ]);

    await this.page.waitForSelector(this.locators.communitiesPage.pageTitle);
  }

  /**
   * Clicks on the Quick Create drop-down.
   */
  async clickQuickCreateButton(): Promise<void> {
    const quickCreateBtn = this.page.locator(this.locators.homePage.quickCreateButton);
    await quickCreateBtn.click();
  }

  // FLOWS -------------------------------------------------------------------------------

  /**
   * Performs a search operation by filling the search field and submitting it.
   * @param query Text string to search for.
   * @returns Instance of {@link SearchPage} after the search is performed.
   */
  async performSearch(query: string): Promise<SearchPage> {
    await this.fillSearchField(query);
    return await this.submitSearch();
  }

  /**
   * Opens the Quick Create menu and selects "New community".
   */
  async selectNewCommunity(): Promise<void> {
    await this.clickQuickCreateButton();
    const newCommunityItem = this.page.locator(
      this.locators.homePage.newCommunityMenuItem
    );
    await newCommunityItem.click();
  }

  /**
   * Opens the Quick Create menu and selects "New upload".
   * @returns Instance of {@link DepositPage} after navigating to the upload creation page.
   */
  async selectNewUpload(): Promise<DepositPage> {
    await this.clickQuickCreateButton();
    const newUploadItem = this.page.locator(
      this.locators.homePage.newUploadMenuItem(`${this.model.uiBaseUrl}/uploads/new`)
    );
    await newUploadItem.click();

    const depositPage = this.availablePages.depositPage;
    await depositPage.validatePageLoaded();
    return depositPage;
  }

  /**
   * Steps through the featured communities carousel (one slide at a time) until the
   * community's slide is shown.
   * @param slug Community slug (identifier) of the featured community.
   * @returns The community's link in the carousel (use `toBeVisible`).
   */
  async showFeaturedCommunity(slug: string): Promise<Locator> {
    const { homePage } = this.locators;
    const slide = this.page.locator(homePage.featuredCommunity(slug));
    // ponytail: up to 20 featured communities; more need a page of their own
    for (let i = 0; i < 20 && !(await slide.isVisible()); i++) {
      await this.page.locator(homePage.featuredNextButton).click();
      await slide.waitFor({ timeout: 1_000 }).catch(() => undefined);
    }
    return slide;
  }
}
