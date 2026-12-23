import { Locator } from "@playwright/test";

import { BasePage } from "./basePage";

/**
 * Represents the Record Detail (Landing) page.
 * Provides navigation, actions (edit/new version/export/share), and verifications
 * for versions, access-status labels, citation section, and file preview UI.
 */
export class RecordDetailPage extends BasePage {
  /**
   * Opens the landing page of a record directly by id.
   * @param id Id (PID) of the published record.
   * @param token Token of a share link (`createShareLink`), if any.
   */
  async openPage(id: string, token?: string): Promise<void> {
    const query = token ? `?token=${encodeURIComponent(token)}` : "";
    await this.page.goto(`${this.model.uiBaseUrl}/records/${id}${query}`);
    await this.page.waitForLoadState("networkidle");
  }

  /**
   * Opens the landing page of a record and tells whether the current user may see it.
   * @param id Id (PID) of the published record.
   * @returns False for an error page (403/404) or a redirect to the login page.
   */
  async isAccessible(id: string): Promise<boolean> {
    const response = await this.page.goto(`${this.model.uiBaseUrl}/records/${id}`);
    return (
      (response?.ok() ?? false) &&
      !new URL(this.page.url()).pathname.startsWith("/login")
    );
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
   * The citation style keys, in the dropdown's order (the options carry only their
   * translated labels).
   * @returns Keys, e.g. ["apa", "harvard-cite-them-right", …].
   */
  private async citationStyleKeys(): Promise<string[]> {
    const styles = await this.page
      .locator(this.locators.recordDetailPage.citationStyles)
      .getAttribute("data-styles");
    return (JSON.parse(styles ?? "[]") as [string, string][]).map(([key]) => key);
  }

  /**
   * Returns the selected citation style (Citation dropdown).
   * @returns Its key, e.g. "harvard-cite-them-right".
   */
  async getSelectedStyle(): Promise<string> {
    const options = this.page.locator(
      this.locators.recordDetailPage.citationStyleOption(0)
    );
    await options.waitFor({ state: "attached" });
    const checked = await this.page
      .locator(this.locators.recordDetailPage.citationSelectedOption)
      .evaluate((option) => Array.from(option.parentElement!.children).indexOf(option));
    return (await this.citationStyleKeys())[checked];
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
   * A file in the record's files table.
   * @param filename E.g. "Anon.jpg".
   * @returns Its table row, with the size and download links.
   */
  fileRow(filename: string): Locator {
    return this.page.locator(this.locators.recordDetailPage.fileRow(filename));
  }

  /**
   * Clicks the "New version" button on the record management panel.
   */
  async clickNewVersion(): Promise<void> {
    const btn = this.page.locator(this.locators.recordDetailPage.newVersionButton);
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
   * @param format Format key, the end of its export URL path ("json", "json-ld", "dcat-ap", …).
   */
  async selectFileFormat(format: string): Promise<void> {
    // the options carry only their (translated) labels: find the position of the format
    const formats = await this.page
      .locator(this.locators.recordDetailPage.exportFormats)
      .getAttribute("data-formats");
    const index = (JSON.parse(formats ?? "[]") as { export_url: string }[]).findIndex(
      // compare the path only: oarepo appends "?preview=0|1"
      (f) =>
        new URL(f.export_url, this.page.url()).pathname.endsWith(`/export/${format}`)
    );
    if (index < 0) throw new Error(`Export format "${format}" not found`);

    await this.clickExportSelection();
    await this.page
      .locator(this.locators.recordDetailPage.exportFormatOption(index))
      .click();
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
   * @param style Citation style key (e.g. "harvard-cite-them-right", "apa", "ieee").
   */
  async selectCitationStyle(style: string): Promise<void> {
    if ((await this.getSelectedStyle()) === style) return;
    const index = (await this.citationStyleKeys()).indexOf(style);
    if (index < 0) throw new Error(`Citation style "${style}" not found`);

    await this.page
      .locator(this.locators.recordDetailPage.citationStyleDropdown)
      .click();
    // the citation text is replaced once the `?style=` request returns
    const loaded = this.page.waitForResponse((r) => r.url().includes(`style=${style}`));
    await this.page
      .locator(this.locators.recordDetailPage.citationStyleOption(index))
      .click();
    await loaded;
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
    await this.page.locator(this.locators.global.dialogHeading).click();
  }

  /**
   * Sets the share permission radio option in the "Add people" panel.
   * @param permission Permission id.
   */
  async setSharePermission(
    permission: "view" | "preview" | "edit" | "manage"
  ): Promise<void> {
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
    await this.clickAndWaitForApi(btn, /^POST \/api\/records\/[^/]+\/access\/grants$/);
  }

  /**
   * Allows (or disallows) access requests in the Share dialog's settings and saves them.
   * @param allow Which requests: from logged-in users, from guests.
   * @param allow.users Requests from logged-in users.
   * @param allow.guests Requests from guests (confirmed by email).
   */
  async allowAccessRequests(allow: { users: boolean; guests: boolean }): Promise<void> {
    const { recordDetailPage } = this.locators;
    await this.page.locator(recordDetailPage.shareTab("cog")).click();
    for (const [name, value] of [
      ["allow_user_requests", allow.users],
      ["allow_guest_requests", allow.guests],
    ] as const) {
      const checkbox = this.page.locator(recordDetailPage.shareSettingCheckbox(name));
      if ((await checkbox.locator("input").isChecked()) !== value)
        await checkbox.locator("label").click();
    }
    await this.clickAndWaitForApi(
      this.page.locator(recordDetailPage.shareSettingsSaveButton),
      /^PUT \/api\/records\/[^/]+\/access$/
    );
  }

  /**
   * Creates a share link that lets anyone with it view the record (its restricted files
   * too), in the Share dialog's links tab.
   * @returns The link's token, for `openPage(id, token)` ("Copy link" only copies it
   * to the clipboard).
   */
  async createShareLink(): Promise<string> {
    const { recordDetailPage } = this.locators;
    await this.page.locator(recordDetailPage.shareTab("linkify")).click();
    const created = this.page.waitForResponse(
      (r) =>
        r.request().method() === "POST" &&
        /\/api\/records\/[^/]+\/access\/links$/.test(new URL(r.url()).pathname)
    );
    await this.page.locator(recordDetailPage.shareCreateLinkButton).click();
    const response = await created;
    this.expect(response.ok(), `create link: ${response.status()}`).toBeTruthy();
    return ((await response.json()) as { token: string }).token;
  }

  /**
   * Requests access to the record's restricted files with the landing page's form.
   * @param request What the form asks: a message, and from guests their email and name.
   * @param request.message The message to the owner.
   * @param request.email A guest's email address.
   * @param request.fullName A guest's full name.
   */
  async requestAccess(request: {
    message: string;
    email?: string;
    fullName?: string;
  }): Promise<void> {
    const { recordDetailPage } = this.locators;
    const field = (name: string) =>
      this.page.locator(recordDetailPage.accessRequestField(name));
    if (request.email !== undefined) await field("email").fill(request.email);
    if (request.fullName !== undefined) await field("full_name").fill(request.fullName);
    await field("message").fill(request.message);
    await this.page.locator(recordDetailPage.accessRequestConsent).click();
    // without a CSRF cookie (a new visitor) the form's first POST fails and is retried
    const sent = this.page.waitForResponse(
      async (r) =>
        r.request().method() === "POST" &&
        /\/api\/records\/[^/]+\/access\/request$/.test(new URL(r.url()).pathname) &&
        (r.ok() || !/csrf/i.test(await r.text()))
    );
    await this.page.locator(recordDetailPage.accessRequestButton).click();
    const response = await sent;
    // no body in the message: InvenioRDM 14 navigates away after the request
    this.expect(response.ok(), `request access: ${response.status()}`).toBeTruthy();
  }

  // VERIFICATION ------------------------------------------------------------------------

  /** The dialog a guest gets after requesting access, asking to confirm the email. */
  get accessRequestEmailDialog(): Locator {
    return this.page.locator(this.locators.recordDetailPage.accessRequestEmailDialog);
  }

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
   * A user's row in the share list.
   * @param name Name (or email) of the user.
   */
  shareRow(name: string): Locator {
    return this.visible(this.locators.recordDetailPage.shareRow(name));
  }
}
