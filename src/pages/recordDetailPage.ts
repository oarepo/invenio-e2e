import { Locator } from "@playwright/test";

import { Locators } from "../locators";
import { BasePage } from "./basePage";

/**
 * Represents the Record Detail (Landing) page.
 * Provides navigation, actions (edit/new version/export/share), and verifications
 * for versions, access-status labels, citation section, and file preview UI.
 */
export class RecordDetailPage<T extends Locators = Locators> extends BasePage<T> {
  /**
   * Opens the landing page of a record directly by id.
   * @param id Id (PID) of the published record.
   */
  async openPage(id: string): Promise<void> {
    await this.page.goto(`/records/${id}`);
    await this.page.waitForLoadState("networkidle");
  }

  // NAVIGATION --------------------------------------------------------------------------

  /**
   * Navigates to Version v1 from the Versions section.
   */
  async clickVersionV1(): Promise<void> {
    const link = this.page.locator(this.locators.recordDetailPage.versionV1Link);
    await link.click();
  }

  // FIELDS ------------------------------------------------------------------------------

  /**
   * Returns the record title text.
   * @returns Record title as a trimmed string.
   */
  async getRecordTitle(): Promise<string> {
    const title = this.page.locator(this.locators.recordDetailPage.recordTitle);
    await title.waitFor({ state: "visible" });

    const text = await title.textContent();
    if (!text) throw new Error("Record title element is empty or not found.");
    return text.trim();
  }

  /**
   * Returns the citation text from the Citation section.
   * @returns Citation text as a trimmed string (empty if missing).
   */
  async getCitationText(): Promise<string> {
    const locator = this.page.locator(this.locators.recordDetailPage.citationText);
    const text = await locator.first().textContent();
    return text?.trim() ?? "";
  }

  /**
   * Returns currently selected citation style label (Citation dropdown).
   * @returns Selected style label.
   */
  async getSelectedStyle(): Promise<string> {
    const locator = this.page.locator(
      this.locators.recordDetailPage.citationSelectedStyle
    );
    await locator.waitFor({ state: "visible" });
    return (await locator.innerText()).trim();
  }

  // BUTTONS -----------------------------------------------------------------------------

  /**
   * Clicks the "Edit" button on the record management panel.
   */
  async clickEdit(): Promise<void> {
    const btn = this.page.locator(this.locators.recordDetailPage.editButton);
    await btn.click();
  }

  /** The "Edit" button in the record management panel. */
  get editButton(): Locator {
    return this.visible(this.locators.recordDetailPage.editButton);
  }

  /**
   * Clicks the "New version" button on the record management panel.
   */
  async clickNewVersion(): Promise<void> {
    const btn = this.page.locator(this.locators.recordDetailPage.newVersionButton);
    await btn.click();
  }

  /**
   * Clicks the "Share" button on the record management panel.
   */
  async clickShare(): Promise<void> {
    const btn = this.page.locator(this.locators.recordDetailPage.shareButton);
    await btn.click();
  }

  /**
   * Opens the "Export selection" dropdown (Export section).
   */
  async clickExportSelection(): Promise<void> {
    const dropdown = this.page.locator(
      this.locators.recordDetailPage.exportSelectionDropdown
    );
    await dropdown.click();
  }

  /**
   * Selects a file format in Export selection dropdown.
   * @param format Option label (e.g. "JSON", "JSON-LD", "DCAT", "DataCite JSON").
   */
  async selectFileFormat(format: string): Promise<void> {
    await this.clickExportSelection();

    const option = this.page.locator(
      this.locators.recordDetailPage.exportFormatOption(format)
    );
    await option.click();
  }

  /**
   * Clicks "Export" button and returns a Playwright download promise.
   */
  async clickExportButton() {
    const btn = this.page.locator(this.locators.recordDetailPage.exportButton);

    const downloadPromise = this.page.waitForEvent("download");
    await btn.click();

    return downloadPromise;
  }

  /**
   * Clicks the "Download all" button (archive link).
   */
  async clickDownloadAll(): Promise<void> {
    const btn = this.page.locator(this.locators.recordDetailPage.downloadAllButton);
    await btn.click();
  }

  /**
   * Clicks "Preview" button for the file preview (if present).
   */
  async clickPreview(): Promise<void> {
    const btn = this.page.locator(this.locators.recordDetailPage.previewButton);
    await btn.click();
  }

  /**
   * Clicks "Download" button for a file (if present).
   */
  async clickDownload(): Promise<void> {
    const btn = this.page.locator(this.locators.recordDetailPage.downloadButton);
    await btn.click();
  }

  /**
   * Selects citation style in Citation dropdown.
   * @param style Citation style label (e.g. "Harvard", "APA", "IEEE").
   */
  async selectCitationStyle(style: string): Promise<void> {
    const dropdown = this.page.locator(".ui.selection.dropdown.citation-dropdown");
    if ((await this.getSelectedStyle()) === style) return;
    await dropdown.click();

    const option = this.page.locator(
      this.locators.recordDetailPage.citationStyleOption(style)
    );
    // the citation text is replaced once the `?style=` request returns
    const loaded = this.page.waitForResponse((r) => r.url().includes("style="));
    await option.click();
    await loaded;

    // Verify selection is shown
    const selected = this.page.locator(
      this.locators.recordDetailPage.citationSelectedStyle
    );
    await this.expect(selected).toHaveText(new RegExp(`^${style}$`));
  }

  /**
   * Opens the Share dialog from the record management panel.
   */
  async openShareDialog(): Promise<void> {
    const btn = this.page.locator(this.locators.recordDetailPage.shareButton);
    await btn.click();
  }

  /**
   * Opens the "Add people" section inside the Share dialog.
   */
  async openAddPeople(): Promise<void> {
    const btn = this.page.locator(this.locators.recordDetailPage.addPeopleButton);
    await btn.click();
  }

  /**
   * Adds a user into the Share dialog by email (type into input and pick suggestion).
   * @param email
   */
  async addUserToShare(email: string): Promise<void> {
    const input = this.page.locator(this.locators.recordDetailPage.shareUserInput);
    await input.fill(email);

    const suggestion = this.page.locator(
      this.locators.recordDetailPage.shareUserSuggestion(email)
    );

    await suggestion.click();
    // the (multi-select) user dropdown stays open and covers the options: close it
    await this.page.locator('[role="dialog"] h2').last().click();
  }

  /**
   * Sets the share permission radio option in the "Add people" panel.
   * Keep it string-based, do not use numeric indexes (less flaky).
   * @param permission Permission label (e.g. "Can view", "Can edit").
   */
  async setSharePermission(permission: "Can view" | "Can edit"): Promise<void> {
    const radio = this.page.locator(
      this.locators.recordDetailPage.sharePermissionRadio(permission)
    );
    await radio.click();
  }

  /**
   * Confirms adding the selected user into the share list (clicks "Add" button).
   */
  async confirmShareAdd(): Promise<void> {
    const btn = this.page.locator(this.locators.recordDetailPage.shareAddButton);
    await btn.click(); // waits until enabled

    // Optional: wait for the share list to update
    await this.page.waitForLoadState("networkidle");
  }

  // VERIFICATION ------------------------------------------------------------------------

  /** The active "Version v2" item in the Versions section. */
  get versionV2ActiveLabel(): Locator {
    return this.visible(this.locators.recordDetailPage.versionV2ActiveLabel);
  }

  /** The "Version v1" label on the v1 landing page. */
  get versionV1HeaderLabel(): Locator {
    return this.visible(this.locators.recordDetailPage.versionV1HeaderLabel);
  }

  /** The "Embargoed" access label. */
  get embargoedLabel(): Locator {
    return this.visible(this.locators.recordDetailPage.embargoedLabel);
  }

  /** The embargo section of the access status box. */
  get embargoedStatusSection(): Locator {
    return this.visible(this.locators.recordDetailPage.embargoedStatusSection);
  }

  /** The "Restricted" access label. */
  get restrictedLabel(): Locator {
    return this.visible(this.locators.recordDetailPage.restrictedLabel);
  }

  /** The record access status box. */
  get recordAccessStatusSection(): Locator {
    return this.visible(this.locators.recordDetailPage.recordAccessStatusSection);
  }

  /** The "files are restricted" message. */
  get restrictedFilesMessage(): Locator {
    return this.visible(this.locators.recordDetailPage.restrictedFilesMessage);
  }

  /** Accordion panel that holds the file preview. */
  get filesPreviewContainer(): Locator {
    return this.visible(this.locators.recordDetailPage.filesPreviewContainer);
  }

  /** Iframe that renders the previewed file. */
  get filesPreviewIframe(): Locator {
    return this.visible(this.locators.recordDetailPage.filesPreviewIframe);
  }

  /**
   * Validates citation format using a provided RegExp.
   * @param citation Citation string to validate.
   * @param regex Regular expression to validate against.
   */
  validateCitationFormat(citation: string, regex: RegExp): boolean {
    return regex.test(citation);
  }

  /**
   * A user suggestion in the share dialog.
   * @param email Email (or name) of the user.
   */
  shareUserSuggestion(email: string): Locator {
    return this.visible(this.locators.recordDetailPage.shareUserSuggestion(email));
  }

  /**
   * A user's row in the share list.
   * @param name Name (or email) of the user.
   */
  shareRow(name: string): Locator {
    return this.visible(this.locators.recordDetailPage.shareRowByEmail(name));
  }

  /**
   * The permission cell of a user in the share list (use `toContainText("Can edit")`).
   * @param name Name (or email) of the user.
   */
  sharePermission(name: string): Locator {
    return this.visible(this.locators.recordDetailPage.sharePermissionByEmail(name));
  }

  /** Panel with the Edit / New version / Share buttons. */
  get managementMenu(): Locator {
    return this.visible(this.locators.communityDetailPage.recordManagementMenu);
  }

  /** Label shown while the record waits for community review. */
  get submittedForReviewLabel(): Locator {
    return this.visible(this.locators.recordDetailPage.submittedForReviewLabel);
  }
}
