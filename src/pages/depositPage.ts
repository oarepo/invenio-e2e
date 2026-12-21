import { Locator, expect } from "@playwright/test";

import { dataFilePath } from "../config";
import type {
  ExpectedError as ErrorWithLocation,
  RecordForm,
} from "../fixtures/depositionData";
import { apiPath } from "../fixtures/model";
import type { FileObject } from "../types";
import { BasePage } from "./basePage";
import { PreviewPage } from "./previewPage";

/**
 * Represents the Deposit page in the application.
 * Provides methods to interact with fields, buttons, and verify system messages.
 */

export class DepositPage extends BasePage {
  // NAVIGATION ------------------------------------------------------------------------

  /**
   * Opens the Deposit page and validates that it has loaded.
   */

  /**
   * Opens the deposit form of an existing draft.
   * @param id Draft (record) id.
   */
  async openDraft(id: string): Promise<void> {
    await this.page.goto(`/uploads/${id}`);
    await this.validatePageLoaded();
  }

  /**
   * Opens the form of a new upload, optionally for a community (as its "New upload"
   * button does: the community is selected in the form).
   * @param communitySlug Slug of the community, if any.
   */
  async openNewUpload(communitySlug?: string): Promise<void> {
    const query = communitySlug
      ? `?community=${encodeURIComponent(communitySlug)}`
      : "";
    await this.page.goto(`${this.model.uiBaseUrl}/uploads/new${query}`);
    await this.validatePageLoaded();
  }

  async openPage(): Promise<void> {
    await this.page.goto("/");
    await this.validatePageLoaded();
  }

  // VALIDATION -------------------------------------------------------------------------

  /**
   * Validates that the Deposit page has loaded successfully.
   */
  async validatePageLoaded(): Promise<void> {
    await super.validatePageLoaded();
  }

  // FIELDS ------------------------------------------------------------------------------

  /**
   * Fills the Title field.
   * @param title Title text to enter.
   */
  async fillTitle(title: string): Promise<void> {
    await this.page.locator(this.locators.uploadPage.titleField).fill(title);
  }

  /**
   * Toggles the "Metadata-only record" checkbox.
   * @param checked True to check, false to uncheck.
   */
  async fillMetadataOnly(checked: boolean): Promise<void> {
    const checkbox = this.page.locator(this.locators.uploadPage.metadataOnlyCheckbox);

    const isChecked = await checkbox.locator('input[type="checkbox"]').isChecked();

    if (isChecked !== checked) {
      await checkbox.click();
    }
    await this.page.waitForTimeout(100);
  }

  /**
   * Uploads a file to the form. Can handle both file names (string) and file objects (buffer).
   * @param file Name of the file to upload or an object containing file details and buffer.
   */
  async uploadFile(file: string | FileObject): Promise<void> {
    if (typeof file !== "string") {
      await this.page.setInputFiles(this.locators.uploadPage.fileInput, file);
      return;
    }
    const filePath = dataFilePath("UploadFiles", file);
    await this.page.setInputFiles(this.locators.uploadPage.fileInput, filePath);
  }

  /**
   * Upload a file and confirm by clicking the "Upload" button in Uppy.
   * @param file Name of the file to upload
   */
  async uploadFileAndConfirm(file: string | FileObject): Promise<void> {
    await this.uploadFile(file);
    const filename = typeof file === "string" ? file : file.name;

    const uploadBtn = this.page.locator(this.locators.uploadPage.uploadFilesButton);
    const uploaded = this.page.locator(this.locators.uploadPage.uploadedFile(filename));

    // older versions need a confirmation click in Uppy; newer ones upload right away
    await expect(uploaded.or(uploadBtn).first()).toBeVisible({ timeout: 15000 });
    if (await uploadBtn.isVisible()) {
      await expect(uploadBtn).toBeEnabled({ timeout: 10000 });
      await uploadBtn.click();
    }
    await expect(uploaded.last()).toBeVisible({ timeout: 15000 });
    await this.page.evaluate(() => window.scrollTo(0, 0));
  }

  /**
   * Selects a Resource Type from the dropdown.
   * @param id Resource type id (vocabulary), e.g. "dataset".
   */
  async selectResourceType(id: string): Promise<void> {
    // the options carry only their label, in the page's language: get it from the
    // vocabulary API, fetched by the page so that it uses the same language
    const label = await this.page.evaluate(async (id) => {
      const response = await fetch(`/api/vocabularies/resourcetypes/${id}`, {
        headers: { Accept: "application/vnd.inveniordm.v1+json" },
      });
      return response.ok
        ? ((await response.json()) as { title_l10n: string }).title_l10n
        : "";
    }, id);
    if (!label) throw new Error(`Resource type "${id}" not found in the vocabulary`);

    const dropdown = this.page.locator(this.locators.uploadPage.resourceTypeDropdown);
    await dropdown.click();
    // a long vocabulary shows only some options: type the label to filter them
    const search = dropdown.locator("input.search");
    if (await search.count()) await search.fill(label);
    await dropdown
      .locator(this.locators.uploadPage.resourceTypeOptionText)
      .getByText(label, { exact: true })
      .first()
      .click();
  }

  /**
   * Fills the publication date field. Uses the current date if none is provided.
   * @param date Optional date to enter.
   */
  async fillPublicationDate(date?: string): Promise<void> {
    const dateToUse = date ?? new Date().toISOString().slice(0, 10); // YYYY-MM-DD
    await this.page
      .locator(this.locators.uploadPage.publicationDateField)
      .fill(dateToUse);
  }

  /**
   * Fills the creator’s family name in the Add Creator dialog.
   * @param name Family name to enter.
   */
  async fillCreatorFamilyName(name: string): Promise<void> {
    await this.page.locator(this.locators.uploadPage.familyNameField).fill(name);
  }

  /**
   * Fills the creator’s given name in the Add Creator dialog.
   * @param name Given name to enter.
   */
  async fillCreatorGivenName(name: string): Promise<void> {
    await this.page.locator(this.locators.uploadPage.givenNameField).fill(name);
  }

  /**
   * Sets the access level for files (files-only access).
   */
  async setFilesOnlyAccess(level: "restricted" | "public"): Promise<void> {
    await this.page.locator(this.locators.uploadPage.filesAccessButton(level)).click();
  }

  // BUTTONS -----------------------------------------------------------------------------

  /**
   * Clicks the Add Creator button.
   */
  async clickAddCreatorButton(): Promise<void> {
    await this.page.locator(this.locators.uploadPage.addCreatorButton).click();
  }

  /**
   * Clicks the Save button in the Add Creator dialog.
   */
  async clickAddCreatorSaveButton(): Promise<void> {
    await this.page
      .locator(this.locators.uploadPage.saveAddCreatorButton)
      .nth(1)
      .click();
  }

  /**
   * Clicks the Preview button and returns a new PreviewPage instance.
   * @returns Instance of the PreviewPage.
   */
  async clickPreview(): Promise<PreviewPage> {
    await this.page.locator(this.locators.uploadPage.previewButton).click();
    const previewPage = this.availablePages.previewPage;
    // Ensure the preview page is fully loaded before returning
    await previewPage.validatePageLoaded();
    return previewPage;
  }

  /**
   * Clicks the Save Draft button.
   */
  async clickSave(): Promise<void> {
    const saveDraftButton = this.page.locator(this.locators.uploadPage.saveDraftButton);
    // creates the draft (POST) or updates it (PUT)
    const api = apiPath(this.model).replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
    await this.clickAndWaitForApi(
      saveDraftButton,
      new RegExp(`^(POST ${api}|PUT ${api}/[^/]+/draft)$`)
    );
    await expect(saveDraftButton).not.toHaveClass(/loading/);
    // Scroll to top to see the error message if there is any
    await this.page.evaluate(() => window.scrollTo(0, 0));
  }

  /**
   * Clicks the Publish button.
   */
  async clickPublish(): Promise<void> {
    await this.page.locator(this.locators.uploadPage.publishButton).click();
  }

  /**
   * Confirms record publication in the confirmation dialog.
   */
  async confirmPublication(): Promise<void> {
    await this.page.locator(this.locators.uploadPage.confirmPublishButton).click();
    await this.page.waitForLoadState("networkidle");
  }

  /**
   * Submits a draft with a community: "Submit for review", or "Publish to community" when
   * the community lets the user publish directly. Use `clickPublish` for a draft without one.
   */
  async submitToCommunity(): Promise<void> {
    const { uploadPage } = this.locators;
    await this.page.locator(uploadPage.submitReviewButton).click();
    const confirm = this.page.locator(uploadPage.confirmSubmitReviewButton);
    await confirm.waitFor();
    const unticked = this.page.locator(uploadPage.submitReviewCheckbox);
    while ((await unticked.count()) > 0) await unticked.first().click();
    await this.clickAndWaitForApi(
      confirm,
      /^POST \/.*\/draft\/actions\/submit-review$/
    );
    // the form then leaves for the request or the published record
    await this.page.waitForURL((url) => !/\/uploads\//.test(url.pathname));
  }

  /**
   * Clicks the Edit button.
   */
  async clickEditButton(): Promise<void> {
    await this.page.locator(this.locators.uploadPage.editButton).click();
  }

  /**
   * Clicks the Delete button.
   */
  async clickDeleteButton(): Promise<void> {
    await this.page.locator(this.locators.uploadPage.deleteButton).click();
  }

  /**
   * Confirms record deletion.
   */
  async confirmDeletion(): Promise<void> {
    const formUrl = this.page.url();
    await this.page.locator(this.locators.uploadPage.confirmDeleteButton).click();
    // the form redirects once the draft is deleted; wait for that page, otherwise the
    // redirect interrupts the next navigation
    await this.page.waitForURL((url) => url.href !== formUrl, {
      waitUntil: "networkidle",
    });
  }

  // VERIFICATION ------------------------------------------------------------------------

  /**
   * Verifies that the Save Draft message appears.
   */
  async verifySaveDraftMessage(): Promise<void> {
    // "Record successfully saved." (info) or "Record saved with validation feedback" (warning)
    await expect(
      this.page.locator(this.locators.uploadPage.saveFeedback)
    ).toBeVisible();
  }

  /**
   * Verifies that the displayed error messages match the expected ones.
   * @param expectedErrors Array of expected errors, each containing a message and optional field.
   * @param onlyThese If true (default), verifies that only the expected messages are present.
   */
  async verifyErrorMessages(
    expectedErrors: ErrorWithLocation[],
    onlyThese: boolean = true
  ): Promise<void> {
    // the errors are rendered together with the message of the last save
    await this.verifySaveDraftMessage();
    /* field looks like: 
        <div>
          <something name="field_name"></>
          <div class="ui pointing above prompt label">error message</>
        </div>
    */
    const errorFieldsLocator = this.page.locator(
      this.locators.uploadPage.fieldWithError
    );
    // let's extract the field name and the error message
    const foundErrors: string[][] = [];
    const count = await errorFieldsLocator.count();
    for (let i = 0; i < count; i++) {
      const { fieldName, errorMessage } = await this._getErrorFieldAndMessage(
        errorFieldsLocator.nth(i)
      );
      if (fieldName && errorMessage) {
        foundErrors.push([fieldName, errorMessage]);
      }
    }

    if (expectedErrors.length === 0 && onlyThese) {
      // verify that no error messages are shown
      if (foundErrors.length > 0) {
        throw new Error(
          `Expected no error messages, but found: ${foundErrors
            .map(([f, m]) => `[${f}] ${m}`)
            .join(", ")}`
        );
      }
      return;
    }

    // now let's match expected erorrs with the actual ones. If we match an error,
    // we will remove it from the "errorMessages" array so that at the end we can see
    // if there are any unmatched errors
    const { unmatchedErrors, unmatchedErrorMessages } = this._matchErrorMessages(
      expectedErrors,
      foundErrors
    );

    if (unmatchedErrors.length > 0) {
      throw new Error(
        `Expected error messages not found: ${unmatchedErrors
          .map((e) => (e.field ? `[${e.field}] ${e.message}` : e.message.toString()))
          .join(", ")}`
      );
    }

    if (onlyThese && unmatchedErrorMessages.length > 0) {
      throw new Error(
        `Unexpected error messages found: ${unmatchedErrorMessages
          .map((e) => `[${e[0]}] ${e[1]}`)
          .join(", ")}`
      );
    }
  }

  /**
   * Matches expected errors with actual errors found on the page.
   * @param messages Array of expected error messages.
   * @param errorMessages Array of actual [fieldName, errorMessage] pairs.
   * @returns Object containing unmatched expected and actual error messages.
   */
  private _matchErrorMessages(
    messages: ErrorWithLocation[],
    errorMessages: string[][]
  ) {
    // make copy of the error messages
    errorMessages = errorMessages.slice();
    const unmatchedErrors: ErrorWithLocation[] = [];
    for (const expectedError of messages) {
      const { message, field } = expectedError;
      let matched = false;
      for (let i = 0; i < errorMessages.length; i++) {
        const [fieldName, errorMessage] = errorMessages[i];
        const fieldMatches = field ? field === fieldName : true;
        const messageMatches =
          typeof message === "string"
            ? message.trim() === errorMessage.trim()
            : message instanceof RegExp
              ? message.test(errorMessage.trim())
              : false;
        if (fieldMatches && messageMatches) {
          // matched, remove from the list
          errorMessages.splice(i, 1);
          matched = true;
          break;
        }
      }
      if (!matched) {
        unmatchedErrors.push(expectedError);
      }
    }
    return { unmatchedErrors, unmatchedErrorMessages: errorMessages };
  }

  /**
   * Extracts the field name and error message from a given field locator.
   * @param field Locator of a field with an error.
   * @returns Object containing the field name (if available) and the error message.
   */
  private async _getErrorFieldAndMessage(field: Locator) {
    const errorMessage = await field
      .locator(this.locators.uploadPage.errorMessageInsideField)
      .innerText({ timeout: 100 });

    try {
      return {
        errorMessage,
        fieldName: await field.locator("label[for]").first().getAttribute("for"),
      };
    } catch {
      // ignore
    }
    try {
      return {
        errorMessage,
        fieldName: await field
          .locator("input[name], textarea[name], select[name]")
          .first()
          .getAttribute("name"),
      };
    } catch {
      // ignore
    }
    return { errorMessage };
  }

  // FLOWS -------------------------------------------------------------------------------

  /**
   * Fills the given fields of the form (in the order of `RecordForm`) and uploads
   * the files.
   * @param form Content of the form; missing fields are left as they are.
   */
  async fill(form: RecordForm): Promise<void> {
    if (form.title !== undefined) await this.fillTitle(form.title);
    if (form.resourceType !== undefined)
      await this.selectResourceType(form.resourceType);
    for (const creator of form.creators ?? []) await this.addCreator(creator);
    if (form.metadataOnly !== undefined) await this.fillMetadataOnly(form.metadataOnly);
    for (const file of form.files ?? []) await this.uploadFileAndConfirm(file);
  }

  /**
   * Fills the form, saves the draft and checks that exactly the expected errors
   * (`form.errors`, none by default) are shown.
   * @param form Content of the form.
   */
  async fillAndSave(form: RecordForm): Promise<void> {
    await this.fill(form);
    await this.clickSave();
    await this.verifyErrorMessages(form.errors ?? []);
  }

  /**
   * Adds a new creator with given details.
   * @param data Object containing the creator details.
   * @param data.givenName Optional given name of the creator.
   * @param data.familyName Optional family name of the creator.
   */
  async addCreator(data: { givenName?: string; familyName?: string }) {
    await this.clickAddCreatorButton();
    if (data.familyName) {
      await this.fillCreatorFamilyName(data.familyName);
    }
    if (data.givenName) {
      await this.fillCreatorGivenName(data.givenName);
    }
    await this.clickAddCreatorSaveButton();
  }

  /**
   * Sets the record access level for the whole record (e.g. Restricted / Public).
   * This is the "Full record" access option (not files-only).
   */
  async setFullRecordAccess(level: "restricted" | "public"): Promise<void> {
    await this.page
      .locator(this.locators.uploadPage.fullRecordAccessButton(level))
      .click();
  }

  /**
   * Toggles "Apply an embargo" option.
   */
  async enableEmbargo(enabled: boolean): Promise<void> {
    const checkbox = this.page.locator(this.locators.uploadPage.embargoCheckbox);
    await checkbox.waitFor({ state: "visible" });

    const input = checkbox.locator('input[type="checkbox"]');
    const isChecked = await input.isChecked();

    if (isChecked !== enabled) {
      await checkbox.click();
    }
  }

  /**
   * Fills "Embargo until" with a relative date (e.g. +7 days).
   */
  async setEmbargoUntilDateRelative(offset: { days: number }): Promise<void> {
    const field = this.page.locator(this.locators.uploadPage.embargoUntilField);
    await field.waitFor({ state: "visible" });

    const date = new Date();
    date.setDate(date.getDate() + offset.days);

    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, "0");
    const dd = String(date.getDate()).padStart(2, "0");

    // Adjust formatting if your UI expects different format
    await field.fill(`${yyyy}-${mm}-${dd}`);
  }

  /**
   * Fills "Embargo reason".
   */
  async fillEmbargoReason(text: string): Promise<void> {
    const field = this.page.locator(this.locators.uploadPage.embargoReasonField);
    await field.fill(text);
  }

  /** Any validation error shown in the deposit form. */
  get validationErrors(): Locator {
    return this.visible(this.locators.uploadPage.validationErrors);
  }

  async confirmPublicationIfPresent(): Promise<void> {
    const confirmBtn = this.page.locator(this.locators.uploadPage.confirmPublishButton);
    if (
      await confirmBtn.waitFor({ timeout: 5000 }).then(
        () => true,
        () => false
      )
    ) {
      await confirmBtn.click();
      await this.page.waitForLoadState("networkidle");
    }
  }

  async deleteRecord(): Promise<void> {
    await this.clickDeleteButton();
    await this.confirmDeletion();
  }
}
