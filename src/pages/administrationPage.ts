import { Locator } from "@playwright/test";

import { Locators } from "../locators";
import { BasePage } from "./basePage";

/**
 * Page object representing the Administration page and its related functionality.
 * Provides methods for navigating, validating, and interacting with administration features like banners.
 * @template T - The locators type, defaults to Locators.
 */
export class AdministrationPage<T extends Locators = Locators> extends BasePage<T> {
  // NAVIGATION -------------------------------------------------------------------------

  /**
   * Navigate to the Administration page.
   * @returns The administration page instance to allow method chaining.
   */
  async openPage() {
    await this.page.goto("/administration");
    await this.validatePageLoaded();
  }

  /**
   * Navigate to the banners management section.
   * Clicks the banners section link and waits for the section to load.
   */
  async navigateToBannersSection() {
    const bannersSectionLink = this.page.locator(
      this.locators.administrationPage.bannersSectionLink
    );
    await bannersSectionLink.click();
    const bannersSectionHeader = this.page.locator(
      this.locators.administrationPage.bannersSectionHeader
    );
    await this.expect(bannersSectionHeader).toBeVisible();
  }

  /**
   * Navigate to the banner creation page.
   * Clicks the create banner button and waits for the creation form to load.
   */
  async navigateToBannersCreation() {
    const createBannerButton = this.page.locator(
      this.locators.administrationPage.createBannerLink
    );
    await createBannerButton.click();
    const bannerCreationHeader = this.page.locator(
      this.locators.administrationPage.createBannerHeader
    );
    await this.expect(bannerCreationHeader).toBeVisible();
  }

  // VALIDATION --------------------------------------------------------------------------

  /**
   * Validates that the administration page has loaded by checking for the page title.
   */
  async validatePageLoaded() {
    await super.validatePageLoaded();
    await this.page
      .locator(this.locators.administrationPage.dashboardHeader)
      .filter({ visible: true })
      .first()
      .waitFor();
  }

  /**
   * Validates that a banner with the specified message is in the search results.
   * @param message The banner message to search for.
   */
  async validateBannerIsPresent(message: string) {
    await this.expect(this.bannerRow(message)).toBeVisible();
  }

  /**
   * Validates that a banner is displayed on a specific site page.
   * @param message The banner message to look for.
   * @param urlPath The URL path to navigate to.
   */
  async validateBannerPresentOnSite(message: string, urlPath: string) {
    await this.page.goto(urlPath);
    await super.validatePageLoaded();
    await this.expect(this.bannerOnSite(message)).toBeVisible();
  }

  // BUTTONS -----------------------------------------------------------------------------

  /**
   * Clicks the submit button to create a new banner.
   */
  async clickSubmitCreateBanner() {
    const submitButton = this.page.locator(
      this.locators.administrationPage.createBannerSubmitButton
    );
    await submitButton.click();
  }

  async deleteBannerById(id: string) {
    const deleteButton = this.page
      .locator(this.locators.administrationPage.searchBannerRowById(id))
      .locator(this.locators.administrationPage.deleteBannerButton);
    await deleteButton.click();
    const confirmDeleteButton = this.page.locator(
      this.locators.administrationPage.confirmDeleteBannerButton
    );
    await confirmDeleteButton.click();
    await this.page.waitForLoadState("networkidle");
  }

  // FIELDS ------------------------------------------------------------------------------

  /**
   * Fills in the banner message field.
   * @param message The message text to enter in the banner message field.
   */
  async fillBannerMessage(message: string) {
    const messageFieldIframe = this.page.locator(
      this.locators.administrationPage.createBannerMessageInput
    );
    const messageTextArea = messageFieldIframe.contentFrame().locator("body"); // TinyMCE or HugeRTE editor body;
    await messageTextArea.fill(message);
  }

  /**
   * Fills in the banner URL path field.
   * @param urlPath The URL path where the banner should be displayed.
   */
  async fillBannerUrlPath(urlPath: string) {
    const urlPathField = this.page.locator(
      this.locators.administrationPage.createBannerUrlPathInput
    );
    await urlPathField.fill(urlPath);
  }

  // VERIFICATION ------------------------------------------------------------------------

  /**
   * A banner's row in the search results table.
   * @param message Text shown in the banner.
   */
  bannerRow(message: string): Locator {
    return this.page
      .locator(this.locators.administrationPage.bannersSearchResultsSection)
      .locator(this.locators.administrationPage.searchBannerRow(message))
      .first();
  }

  /**
   * A banner shown on the site.
   * @param message Text shown in the banner.
   */
  bannerOnSite(message: string): Locator {
    return this.visible(this.locators.administrationPage.findBannerOnSite(message));
  }

  /** The "no banners" placeholder in the search results. */
  get noBannersPlaceholder(): Locator {
    return this.page
      .locator(this.locators.administrationPage.bannersSearchResultsSection)
      .locator(this.locators.administrationPage.bannersSearchResultsPlaceholderText);
  }

  async waitForSubmission() {
    await this.page.waitForLoadState("networkidle");
    await this.expect(
      this.page.locator(this.locators.administrationPage.bannersSearchResultsSection)
    ).toBeVisible();
    await this.expect(
      this.page
        .locator(this.locators.administrationPage.bannersSearchResultsRows)
        .first()
    ).toBeVisible();
  }

  // FLOWS ------------------------------------------------------------------------------

  async deleteAllBanners() {
    const searchResults = this.page.locator(
      this.locators.administrationPage.bannersSearchResultsSection
    );
    let hasBanners =
      !(await this.noBannersPlaceholder.isVisible()) &&
      (await searchResults
        .locator(this.locators.administrationPage.bannersSearchResultsRows)
        .count()) > 0;
    while (hasBanners) {
      const bannerRow = searchResults
        .locator(this.locators.administrationPage.bannersSearchResultsRows)
        .first();
      const bannerId = await bannerRow.locator('td[data-label="Id"] > a').innerText();
      await this.deleteBannerById(bannerId);
      await searchResults
        .locator(this.locators.administrationPage.bannersSearchResultsLoader)
        .waitFor({ state: "hidden" });
      hasBanners =
        !(await this.noBannersPlaceholder.isVisible()) &&
        (await searchResults
          .locator(this.locators.administrationPage.bannersSearchResultsRows)
          .count()) > 0;
    }
  }

  // HELPERS ----------------------------------------------------------------------------

  async getBannerIdByMessage(message: string) {
    const bannerRow = this.page.locator(
      this.locators.administrationPage.searchBannerRow(message)
    );
    const bannerId = await bannerRow.locator('td[data-label="Id"] > a').innerText();
    return bannerId;
  }
}
