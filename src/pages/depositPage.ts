import { Locator, expect } from "@playwright/test";

import { dataFilePath } from "../config";
import type {
  AdditionalText,
  Contributor,
  Creator,
  DateEntry,
  ExpectedError as ErrorWithLocation,
  FieldValue,
  Funding,
  Identifier,
  RdmRecordForm,
  RecordForm,
  RelatedIdentifier,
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
   * Imports the files of the previous version into a new version's draft.
   */
  async importPreviousFiles(): Promise<void> {
    const button = this.page.locator(this.locators.uploadPage.importFilesButton);
    await button.click();
    // the button disappears once the files are linked
    await expect(button).toHaveCount(0);
  }

  /**
   * An uploaded (or imported) file of the draft.
   * @param filename E.g. "Anon.jpg".
   * @returns The file's row.
   */
  uploadedFile(filename: string): Locator {
    return this.page.locator(this.locators.uploadPage.uploadedFile(filename));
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
   * Fills the given fields of the form (in the order of `RdmRecordForm`) and uploads
   * the files. A model with another metadata schema overrides it and reads `form` as
   * its own type.
   * @param form Content of the form, an `RdmRecordForm`; missing fields are left as they are.
   */
  async fill(form: RecordForm): Promise<void> {
    const f = form as RdmRecordForm;
    if (f.title !== undefined) await this.fillTitle(f.title);
    if (f.resourceType !== undefined) await this.selectResourceType(f.resourceType);
    for (const [i, title] of (f.additionalTitles ?? []).entries())
      await this.addAdditionalTitle(i, title);
    for (const creator of f.creators ?? []) await this.addCreator(creator);
    if (f.description !== undefined) await this.fillDescription(f.description);
    for (const [i, description] of (f.additionalDescriptions ?? []).entries())
      await this.addAdditionalDescription(i, description);
    for (const contributor of f.contributors ?? [])
      await this.addContributor(contributor);
    if (f.publisher !== undefined)
      await this.fillField("metadata.publisher", f.publisher);
    if (f.version !== undefined) await this.fillField("metadata.version", f.version);
    if (f.languages?.length) await this.fillField("metadata.languages", f.languages);
    for (const subject of f.subjects ?? []) await this.addSubject(subject);
    for (const license of f.licenses ?? []) await this.addLicense(license);
    if (f.copyright !== undefined)
      await this.fillField("metadata.copyright", f.copyright);
    for (const [i, date] of (f.dates ?? []).entries()) await this.addDate(i, date);
    for (const [i, identifier] of (f.identifiers ?? []).entries())
      await this.addIdentifier(i, identifier);
    for (const funding of f.funding ?? []) await this.addFunding(funding);
    for (const [i, related] of (f.relatedIdentifiers ?? []).entries())
      await this.addRelatedIdentifier(i, related);
    for (const [i, reference] of (f.references ?? []).entries())
      await this.addReference(i, reference);
    if (f.metadataOnly !== undefined) await this.fillMetadataOnly(f.metadataOnly);
    for (const file of f.files ?? []) await this.uploadFileAndConfirm(file);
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
  async addCreator(data: Partial<Creator>) {
    await this.clickAddCreatorButton();
    if (data.familyName) {
      await this.fillCreatorFamilyName(data.familyName);
    }
    if (data.givenName) {
      await this.fillCreatorGivenName(data.givenName);
    }
    for (const affiliation of data.affiliations ?? [])
      await this.selectOption(
        this.locators.uploadPage.dropdown("affiliations"),
        affiliation
      );
    await this.clickAddCreatorSaveButton();
  }

  // OPTIONAL METADATA FIELDS ------------------------------------------------------------
  // One step per field (overridable, e.g. to open the tab the field is on). Entries of
  // list fields are added in the order given, `index` is their position in the form.

  /**
   * Types the description into its rich text editor.
   * @param text Plain text, without markup.
   */
  async fillDescription(text: string): Promise<void> {
    await this.fillEditor("metadata.description", text);
  }

  /**
   * Adds an additional title.
   * @param index Position of the title in the form.
   * @param entry The title, its type and language.
   */
  async addAdditionalTitle(index: number, entry: AdditionalText): Promise<void> {
    const path = `metadata.additional_titles.${index}`;
    await this.addRow("metadata.additional_titles", "Add titles", `${path}.title`);
    await this.fillField(`${path}.title`, entry.text);
    await this.fillField(`${path}.type`, entry.type);
    if (entry.language) await this.fillField(`${path}.lang`, entry.language);
  }

  /**
   * Adds an additional description.
   * @param index Position of the description in the form.
   * @param entry The description, its type and language.
   */
  async addAdditionalDescription(index: number, entry: AdditionalText): Promise<void> {
    const path = `metadata.additional_descriptions.${index}`;
    // the row's input with an id: the description itself is a rich text editor
    await this.addRow(
      "metadata.additional_descriptions",
      "Add description",
      `${path}.lang`
    );
    await this.fillEditor(`${path}.description`, entry.text);
    await this.fillField(`${path}.type`, entry.type);
    if (entry.language) await this.fillField(`${path}.lang`, entry.language);
  }

  /**
   * Adds a contributor in the "Add contributor" dialog.
   * @param contributor The contributor, with role and affiliations.
   */
  async addContributor(contributor: Contributor): Promise<void> {
    const { uploadPage } = this.locators;
    await this.openModal(this.page.locator(uploadPage.addContributorButton));
    await this.fillCreatorFamilyName(contributor.familyName);
    await this.fillCreatorGivenName(contributor.givenName);
    for (const affiliation of contributor.affiliations ?? [])
      await this.selectOption(uploadPage.dropdown("affiliations"), affiliation);
    await this.selectOption(uploadPage.dropdown("role"), contributor.role);
    await this.page.locator(uploadPage.modalButton("Save")).click();
    await expect(this.page.locator(uploadPage.modal)).toHaveCount(0);
  }

  /**
   * Fills a simple field by its Formik path: types a text into its input, or selects the
   * option(s) of its dropdown by label. For the steps of any metadata schema; override it
   * for fields with other widgets (`oneOf` type switches, …), calling `super` for the rest.
   * @param path Formik path, e.g. "metadata.version".
   * @param value See `FieldValue`.
   */
  async fillField(path: string, value: FieldValue): Promise<void> {
    const { uploadPage } = this.locators;
    const input = this.page.locator(uploadPage.input(path));
    const dropdown = this.page.locator(uploadPage.dropdown(path));
    await input.or(dropdown).first().waitFor();
    if (!(await dropdown.count())) {
      // ponytail: text inputs only; checkboxes, radios and rows need an override
      await input.fill(String(value));
      return;
    }
    for (const label of [value].flat())
      await this.selectOption(uploadPage.dropdown(path), label);
    if (Array.isArray(value)) await this.closeDropdown(dropdown);
  }

  /**
   * Adds a free keyword (a subject that is not in a vocabulary).
   * @param keyword The keyword; it must not match a subject of the vocabularies.
   */
  async addSubject(keyword: string): Promise<void> {
    const dropdown = this.page.locator(
      this.locators.uploadPage.dropdown("metadata.subjects")
    );
    await dropdown.locator("input.search").fill(keyword);
    // the dropdown offers the typed text as a new option
    await dropdown
      .locator(this.locators.uploadPage.dropdownOption)
      .filter({ hasText: keyword })
      .first()
      .click();
    await this.closeDropdown(dropdown);
  }

  /**
   * Adds a standard license in the "Add standard license" dialog.
   * @param title The license's title, as in the licenses vocabulary.
   */
  async addLicense(title: string): Promise<void> {
    const { uploadPage } = this.locators;
    await this.openModal(
      this.page.locator(uploadPage.fieldButton("metadata.rights", "Add standard"))
    );
    const search = this.page.locator(uploadPage.licenseSearch).first();
    await search.fill(title);
    // the dialog's first (unfiltered) page can answer after the search and replace its
    // results: search again until the license is listed
    const item = this.page.locator(uploadPage.licenseItem(title)).first();
    await expect(async () => {
      await search.press("Enter");
      await expect(item).toBeVisible({ timeout: 3_000 });
    }).toPass();
    await item.click();
    await this.page.locator(uploadPage.modalButton("Add license")).click();
    await expect(this.page.locator(uploadPage.modal)).toHaveCount(0);
  }

  /**
   * Adds a date (the form may show the first row already).
   * @param index Position of the date in the form.
   * @param entry The date and its type.
   */
  async addDate(index: number, entry: DateEntry): Promise<void> {
    const path = `metadata.dates.${index}`;
    await this.addRow("metadata.dates", "Add date", `${path}.date`);
    await this.page
      .locator(this.locators.uploadPage.input(`${path}.date`))
      .fill(entry.date);
    await this.selectOption(
      this.locators.uploadPage.dropdown(`${path}.type`),
      entry.type
    );
  }

  /**
   * Adds an alternate identifier (the form may show the first row already).
   * @param index Position of the identifier in the form.
   * @param entry The identifier and its scheme.
   */
  async addIdentifier(index: number, entry: Identifier): Promise<void> {
    const path = `metadata.identifiers.${index}`;
    await this.addRow("metadata.identifiers", "Add identifier", `${path}.identifier`);
    await this.page
      .locator(this.locators.uploadPage.input(`${path}.identifier`))
      .fill(entry.identifier);
    await this.selectOption(
      this.locators.uploadPage.dropdown(`${path}.scheme`),
      entry.scheme
    );
  }

  /**
   * Adds funding in the "Add custom funding" dialog: a funder and optionally an award.
   * @param funding The funder's name and the award.
   */
  async addFunding(funding: Funding): Promise<void> {
    const { uploadPage } = this.locators;
    await this.openModal(
      this.page.locator(uploadPage.fieldButton("metadata.funding", "Add custom"))
    );
    await this.selectOption(
      uploadPage.dropdown("selectedFunding.funder"),
      funding.funder
    );
    if (funding.awardNumber)
      await this.page
        .locator(uploadPage.input("selectedFunding.award.number"))
        .fill(funding.awardNumber);
    if (funding.awardTitle)
      await this.page
        .locator(uploadPage.input("selectedFunding.award.title"))
        .fill(funding.awardTitle);
    await this.page.locator(uploadPage.modalButton("Add")).click();
    await expect(this.page.locator(uploadPage.modal)).toHaveCount(0);
  }

  /**
   * Adds a related work.
   * @param index Position of the related work in the form.
   * @param entry The identifier, its scheme and the relation.
   */
  async addRelatedIdentifier(index: number, entry: RelatedIdentifier): Promise<void> {
    const path = `metadata.related_identifiers.${index}`;
    const { uploadPage } = this.locators;
    await this.addRow(
      "metadata.related_identifiers",
      "Add related work",
      `${path}.identifier`
    );
    await this.page
      .locator(uploadPage.input(`${path}.identifier`))
      .fill(entry.identifier);
    await this.selectOption(uploadPage.dropdown(`${path}.scheme`), entry.scheme);
    await this.selectOption(
      uploadPage.dropdown(`${path}.relation_type`),
      entry.relationType
    );
  }

  /**
   * Adds a reference.
   * @param index Position of the reference in the form.
   * @param reference The reference text.
   */
  async addReference(index: number, reference: string): Promise<void> {
    const path = `metadata.references.${index}.reference`;
    await this.addRow("metadata.references", "Add reference", path);
    await this.page.locator(this.locators.uploadPage.input(path)).fill(reference);
  }

  // helpers of the fields

  /**
   * Selects a dropdown option by its label, typing it first to filter (and to load the
   * options of a remote vocabulary).
   * @param dropdown Selector of the dropdown.
   * @param label Text of the option, in the page's language.
   */
  protected async selectOption(dropdown: string, label: string): Promise<void> {
    const box = this.page.locator(dropdown).last();
    const search = box.locator("input.search");
    if (await search.count()) await search.fill(label);
    else await box.click();
    // the option with exactly this text ("URL", not "PURL"), else the first that contains
    // it (options of remote vocabularies show more, e.g. an affiliation's acronym)
    const options = box.locator(this.locators.uploadPage.dropdownOption);
    const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const exact = options.filter({ hasText: new RegExp(`^\\s*${escaped}\\s*$`) });
    await options.filter({ hasText: label }).first().waitFor();
    await ((await exact.count()) ? exact : options.filter({ hasText: label }))
      .first()
      .click();
  }

  /**
   * Closes a multiple dropdown of the form, which stays open after a selection and
   * covers the fields below it (Escape: not for a dropdown in a dialog, it closes that).
   * @param dropdown A multiple search dropdown outside a dialog.
   */
  protected async closeDropdown(dropdown: Locator): Promise<void> {
    const search = dropdown.locator("input.search");
    // a remote dropdown opens again when its (debounced) search results arrive: retry
    await expect(async () => {
      await search.press("Escape");
      await search.blur();
      await expect(dropdown).toHaveAttribute("aria-expanded", "false", {
        timeout: 1_000,
      });
    }).toPass({ timeout: 10_000 });
  }

  /**
   * Opens a dialog by its button. The first click right after the form re-rendered (e.g.
   * a tab switch) can be lost, so it clicks until the dialog is open.
   * @param button The button that opens the dialog.
   */
  protected async openModal(button: Locator): Promise<void> {
    const modal = this.page.locator(this.locators.uploadPage.modal);
    await expect(async () => {
      if (!(await modal.count())) {
        // a remote dropdown may have opened again and cover the button
        const open = this.page.locator('[role="combobox"][aria-expanded="true"]');
        for (const name of await open.evaluateAll((els) =>
          els.map((el) => el.getAttribute("name"))
        ))
          await this.closeDropdown(
            this.page.locator(`[role="combobox"][name="${name}"]`)
          );
        await button.click({ timeout: 2_000 });
      }
      await expect(modal).toBeVisible({ timeout: 2_000 });
    }).toPass({ timeout: 15_000 });
  }

  /**
   * Types a text into a rich text editor.
   * @param path Formik path of the field, e.g. "metadata.description".
   * @param text The plain text.
   */
  protected async fillEditor(path: string, text: string): Promise<void> {
    await this.page
      .frameLocator(this.locators.uploadPage.editor(path))
      .locator("body")
      .fill(text);
  }

  /**
   * Adds a row of a list field with its "Add …" button, unless the row is shown already.
   * Like `openModal`, it clicks again if the click is lost after the form re-rendered.
   * @param path Formik path of the list field, e.g. "metadata.dates".
   * @param button Text of the add button, e.g. "Add date".
   * @param input Formik path of an input of the row.
   */
  protected async addRow(path: string, button: string, input: string): Promise<void> {
    const { uploadPage } = this.locators;
    const row = this.page.locator(uploadPage.input(input));
    await expect(async () => {
      if (!(await row.count()))
        await this.page
          .locator(uploadPage.fieldButton(path, button))
          .click({ timeout: 2_000 });
      await expect(row).toBeAttached({ timeout: 2_000 });
    }).toPass({ timeout: 15_000 });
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
