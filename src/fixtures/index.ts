import { readFile } from "fs/promises";

import type { APIRequestContext } from "@playwright/test";
/* eslint-disable no-empty-pattern */
import { Expect, test as base, expect as playwrightExpect } from "@playwright/test";

import type { AppConfig } from "../config";
import { appConfig } from "../config";
import type { Locators } from "../locators";
import { locators } from "../locators";
import { AllPages, AllPagesKeys, BasePage, PageClasses, defaultPages } from "../pages";
import {
  FormService,
  I18nExpected,
  I18nService,
  LocalLoginService,
  Services,
  Translations,
} from "../services";
import { RecordsApiData, defaultRecordsApiData } from "./api";
import { AuthUser, WorkerUsers, authFile, usersFor } from "./auth";
import { CommunityData, defaultCommunityData } from "./communityData";
import { DepositionData, defaultDepositionData } from "./depositionData";
import { pageFixtures } from "./utils";

export { registerPages } from "./utils";
export type { DepositionData, FormData } from "./depositionData";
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
    config: AppConfig;
    locators: Locators;
    /** page classes by fixture name; extend with `registerPages` */
    pages: PageClasses;
    availablePages: AllPages;

    translations: Translations;

    i18nService: I18nService<Locators>;
    loginService: LocalLoginService<Locators>;
    defaultUserLoggedIn: true;
    formService: FormService;
    services: Services<Locators>;

    communityData: CommunityData;
    depositionData: DepositionData;
    recordsApiData: RecordsApiData;
    /** this worker's own users (and the admin), see scripts/users.js */
    users: WorkerUsers;

    expect: Expect<I18nExpected>;

    createApiContext: (authFilePath: string) => Promise<APIRequestContext>;
    /** switch the browser to another stored session (no UI login/logout) */
    loginAs: (user: AuthUser | "anonymous") => Promise<void>;
    /** REST API context of a user, for creating test data */
    apiAs: (user: AuthUser) => Promise<APIRequestContext>;
    /** REST API context of the worker's default user */
    api: APIRequestContext;
  } & AllPages
>({
  // locators are used to find elements on the page and they are separated
  // from the page classes so that they can be easily overwritten in tests
  // for different invenio flavours/instances.
  locators,

  pages: defaultPages,

  // registry of the pages of this test: a page is created when first used (by a
  // test, a fixture or another page navigating to it), from the `pages` classes
  availablePages: async ({ page, locators, services, expect, pages }, use) => {
    const created: Record<string, BasePage> = {};
    const registry = new Proxy(created, {
      get(target, name) {
        if (typeof name !== "string" || name in target)
          return Reflect.get(target, name) as unknown;
        const PageClass = pages[name as AllPagesKeys];
        if (PageClass) {
          return (target[name] = new PageClass({
            page,
            locators,
            availablePages: registry,
            services,
            expect,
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

  config: appConfig,

  // the browser locale is Playwright's `locale` option (`test.use({ locale: "cs" })`:
  // Accept-Language header and navigator.language); the i18n service starts with it
  i18nService: async ({ page, locators, locale, translations }, use) => {
    // translations are keyed by language ("cs"), the locale may be "cs-CZ"
    const language = locale?.split("-")[0];
    const i18nService = new I18nService(page, locators, language, translations);
    await use(i18nService);
  },

  loginService: async ({ config, page, locators }, use) => {
    const loginService = new LocalLoginService(config, page, locators);
    await use(loginService);
  },

  defaultUserLoggedIn: async ({ loginService, homePage }, use) => {
    // this fixture logs in the default user (unless the stored session already did)
    await homePage.openPage();
    if (!(await loginService.isUserLoggedIn())) {
      await loginService.login(homePage);
    }
    await use(true);
  },

  communityData: async ({}, use) => {
    await use(defaultCommunityData);
  },

  depositionData: async ({}, use) => {
    await use(defaultDepositionData);
  },

  recordsApiData: async ({}, use) => {
    await use(defaultRecordsApiData);
  },

  users: async ({}, use, testInfo) => {
    await use(usersFor(testInfo.parallelIndex));
  },

  // tests start logged in as their worker's default user (override with `test.use`)
  storageState: async ({}, use, testInfo) => {
    await use(authFile("user", testInfo.parallelIndex));
  },

  formService: async ({ config }, use) => {
    const formService = new FormService(config);
    await use(formService);
  },

  services: async ({ i18nService, loginService, formService }, use) => {
    // services are used to interact with the application, for example,
    // loginService is used to log in the user, i18nService is used to
    // interact with the internationalization service.
    await use({ i18n: i18nService, login: loginService, form: formService });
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
    // Swap the session cookies instead of logging out: a UI logout would kill the
    // stored session that other tests (and workers) share.
    await use(async (user) => {
      await context.clearCookies();
      if (user !== "anonymous") {
        const state = JSON.parse(
          await readFile(authFile(user, testInfo.parallelIndex), "utf-8")
        ) as Awaited<ReturnType<APIRequestContext["storageState"]>>;
        await context.addCookies(state.cookies);
      }
    });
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

  api: async ({ apiAs }, use) => {
    await use(await apiAs("user"));
  },

  // pages provide a set of methods to interact with a UI page, abstracting low-level
  // Playwright API calls. They are registered in the availablePages registry
  // so that they can be easily accessed from other pages and tests.
  ...pageFixtures(Object.keys(defaultPages)),
});

export type InvenioTest = typeof test;
