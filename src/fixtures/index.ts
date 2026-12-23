import { readFile } from "fs/promises";

import type { APIRequestContext } from "@playwright/test";
/* eslint-disable no-empty-pattern */
import { Expect, test as base, expect as playwrightExpect } from "@playwright/test";

import { appConfig } from "../config";
import type { Locators } from "../locators";
import { locators } from "../locators";
import { AllPages, AllPagesKeys, BasePage, PageClasses, defaultPages } from "../pages";
import { I18nExpected, I18nService, Translations } from "../services";
import { RecordsApiData, defaultRecordsApiData } from "./api";
import { AuthUser, WorkerUsers, authFile, switchUser, usersFor } from "./auth";
import { CommunityData, defaultCommunityData } from "./communityData";
import { DepositionData, defaultDepositionData } from "./depositionData";
import { Mailbox } from "./mailbox";
import { Model, defaultModel, setCurrentModel } from "./model";
import { pageFixtures } from "./utils";

export { registerPages } from "./utils";
export { Mailbox } from "./mailbox";
export { defaultDepositionData } from "./depositionData";
export type {
  AdditionalText,
  Contributor,
  Creator,
  DateEntry,
  DepositionData,
  ExpectedError,
  FieldValue,
  Funding,
  Identifier,
  RdmRecordForm,
  RecordForm,
  RelatedIdentifier,
} from "./depositionData";
export type { CommunityData, CommunityDataRecord } from "./communityData";

/**
 * The Playwright `test` with the invenio-e2e fixtures. The test suites
 * (`homepageTests(test)`, …) take it, or a test extended from it with the
 * repository's own fixtures. To skip some of their tests, use Playwright's
 * `grepInvert` (in the project of `playwright.config.ts`) or `--grep-invert`.
 * @see {@link https://playwright.dev/docs/api/class-test}
 */
export const test = base.extend<
  {
    locators: Locators;
    /** page classes by fixture name; extend with `registerPages` */
    pages: PageClasses;
    availablePages: AllPages;

    translations: Translations;

    i18nService: I18nService;
    defaultUserLoggedIn: true;

    communityData: CommunityData;
    depositionData: DepositionData;
    recordsApiData: RecordsApiData;
    /** this worker's own users (and the admin), see scripts/users.js */
    users: WorkerUsers;

    /**
     * the record model of the test (README "Multiple models"); the record suites run
     * once per model with `test.use({ model })`
     */
    model: Model;
    /** sets `currentModel()` for the seed helpers (automatic) */
    modelActive: void;

    /**
     * the user a test starts logged in as and whose `api` it gets; suites that start
     * new uploads use `test.use({ defaultUser: "depositor" })` (see scripts/users.js)
     */
    defaultUser: AuthUser;

    expect: Expect<I18nExpected>;

    createApiContext: (authFilePath: string) => Promise<APIRequestContext>;
    /** switch the browser to another stored session (no UI login/logout) */
    loginAs: (user: AuthUser | "anonymous") => Promise<void>;
    /** REST API context of a user, for creating test data */
    apiAs: (user: AuthUser) => Promise<APIRequestContext>;
    /** REST API context of the worker's default user */
    api: APIRequestContext;
    /** the emails the server sent (Mailpit, README "Emails") */
    mailbox: Mailbox;
  } & AllPages
>({
  // locators are used to find elements on the page and they are separated
  // from the page classes so that they can be easily overwritten in tests
  // for different invenio flavours/instances.
  locators,

  pages: defaultPages,

  // registry of the pages of this test: a page is created when first used (by a
  // test, a fixture or another page navigating to it), from the `pages` classes
  availablePages: async ({ page, locators, expect, pages, model }, use) => {
    const created: Record<string, BasePage> = {};
    const registry = new Proxy(created, {
      get(target, name) {
        if (typeof name !== "string" || name in target)
          return Reflect.get(target, name) as unknown;
        const PageClass =
          model.pages?.[name as AllPagesKeys] ?? pages[name as AllPagesKeys];
        if (PageClass) {
          return (target[name] = new PageClass({
            page,
            locators,
            availablePages: registry,
            expect,
            model,
          }));
        }
        if (name.endsWith("Page")) {
          throw new Error(
            `Page "${name}" is not registered: add it with \`registerPages({ ${name}: … })\`.`
          );
        }
        return undefined;
      },
    }) as unknown as AllPages;
    await use(registry);
  },

  // translations from `translations/translations.json` (`pnpm run build-translations`);
  // empty if not generated: only `toHaveI18nText` needs them, and fails then
  translations: async ({}, use) => {
    let translations: Translations = {};
    try {
      translations =
        // eslint-disable-next-line @typescript-eslint/no-require-imports -- we cannot use import here because "@collected-translations" alias is registered when Playwright is run inside an external/tested repository
        require("@collected-translations/translations.json") as Translations;
    } catch {
      // not generated
    }
    await use(translations);
  },

  // the browser locale is Playwright's `locale` option (`test.use({ locale: "cs" })`:
  // Accept-Language header and navigator.language); the i18n service starts with it
  i18nService: async ({ page, locators, locale, translations }, use) => {
    // translations are keyed by language ("cs"), the locale may be "cs-CZ"
    const language = locale?.split("-")[0];
    const i18nService = new I18nService(page, locators, language, translations);
    await use(i18nService);
  },

  defaultUserLoggedIn: async ({ homePage }, use) => {
    // this fixture logs in the default user (unless the stored session already did)
    await homePage.openPage();
    if (!(await homePage.isUserLoggedIn())) {
      await homePage.login();
    }
    await use(true);
  },

  communityData: async ({}, use) => {
    await use(defaultCommunityData);
  },

  depositionData: async ({ model }, use) => {
    await use(model.depositionData ?? defaultDepositionData);
  },

  recordsApiData: async ({}, use) => {
    await use(defaultRecordsApiData);
  },

  defaultUser: ["user", { option: true }],

  model: [defaultModel, { option: true }],

  modelActive: [
    async ({ model }, use) => {
      setCurrentModel(model);
      await use();
    },
    { auto: true },
  ],

  users: async ({}, use, testInfo) => {
    await use(usersFor(testInfo.parallelIndex));
  },

  // tests start logged in as their worker's default user (override with `test.use`)
  storageState: async ({ defaultUser }, use, testInfo) => {
    await use(authFile(defaultUser, testInfo.parallelIndex));
  },

  expect: async ({ i18nService }, use) => {
    // TODO: find a type safe way to extend the expect multiple times
    await use(i18nService.extendExpect(playwrightExpect));
  },

  createApiContext: async ({ playwright }, use) => {
    const createApiContext = async (authFilePath: string) => {
      const authFile = JSON.parse(await readFile(authFilePath, "utf-8")) as Awaited<
        ReturnType<APIRequestContext["storageState"]>
      >;
      const apiContext = await playwright.request.newContext({
        extraHTTPHeaders: {
          "X-CSRFToken":
            authFile.cookies.find((cookie) => cookie.name === "csrftoken")?.value || "",
          "Referer": appConfig.baseURL,
        },
        storageState: authFile,
      });
      return apiContext;
    };
    await use(createApiContext);
  },

  loginAs: async ({ context }, use, testInfo) => {
    await use((user) => switchUser(context, user, testInfo.parallelIndex));
  },

  apiAs: async ({ createApiContext }, use, testInfo) => {
    const contexts = new Map<AuthUser, APIRequestContext>();
    await use(async (user) => {
      if (!contexts.has(user)) {
        contexts.set(
          user,
          await createApiContext(authFile(user, testInfo.parallelIndex))
        );
      }
      return contexts.get(user)!;
    });
    await Promise.all([...contexts.values()].map((c) => c.dispose()));
  },

  api: async ({ apiAs, defaultUser }, use) => {
    await use(await apiAs(defaultUser));
  },

  mailbox: async ({ playwright }, use) => {
    const request = await playwright.request.newContext();
    await use(new Mailbox(request));
    await request.dispose();
  },

  // pages provide a set of methods to interact with a UI page, abstracting low-level
  // Playwright API calls. They are registered in the availablePages registry
  // so that they can be easily accessed from other pages and tests.
  ...pageFixtures(Object.keys(defaultPages)),
});

export type InvenioTest = typeof test;
