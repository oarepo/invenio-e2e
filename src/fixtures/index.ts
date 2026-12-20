import { readFile } from "fs/promises";

import type { APIRequestContext, Fixtures, TestType } from "@playwright/test";
/* eslint-disable no-empty-pattern */
import { Expect, test as base, expect as playwrightExpect } from "@playwright/test";

import type { TestConfig } from "../config";
import { testConfig } from "../config";
import { FileUploadHelper } from "../helpers/fileUploadHelper";
import type { Locators } from "../locators";
import { locators } from "../locators";
import {
  AdministrationPage,
  AllPages,
  CommunitiesPage,
  CommunityDetailPage,
  CommunitySearchPage,
  DepositPage,
  HomePage,
  LoginPage,
  MyDashboardPage,
  NewCommunityPage,
  PreviewPage,
  RecordDetailPage,
  SearchPage,
} from "../pages";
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
import { registerPage } from "./utils";

export { registerPage } from "./utils";
export type { DepositionData, FormData } from "./depositionData";
export type { CommunityData, CommunityDataRecord } from "./communityData";

/**
 * Helper function to format JSON for logging.
 * If the JSON is longer than 100 lines, it will show the first 50 and last 50 lines with ellipsis.
 */
function formatJsonForLogging(jsonData: unknown): string {
  const formatted = JSON.stringify(jsonData, null, 2);
  const lines = formatted.split("\n");

  if (lines.length > 100) {
    const firstLines = lines.slice(0, 50).join("\n");
    const lastLines = lines.slice(-50).join("\n");
    return `${firstLines}\n... (${lines.length - 100} lines omitted) ...\n${lastLines}`;
  }

  return formatted;
}

const _test = base.extend<{
  config: TestConfig;
  locators: Locators;
  availablePages: AllPages<Locators>;

  initialLocale: string;
  translations: Translations;
  untranslatedStrings: string[];
  translatableSelectors: string[];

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

  homePage: HomePage;
  searchPage: SearchPage;
  loginPage: LoginPage;
  communitiesPage: CommunitiesPage;
  communityDetailPage: CommunityDetailPage;
  communitySearchPage: CommunitySearchPage;
  myDashboardPage: MyDashboardPage;
  newCommunityPage: NewCommunityPage;
  depositPage: DepositPage;
  previewPage: PreviewPage;
  recordDetailPage: RecordDetailPage;
  administrationPage: AdministrationPage;

  uploadHelper: FileUploadHelper;
}>({
  // locators are used to find elements on the page and they are separated
  // from the page classes so that they can be easily overwritten in tests
  // for different invenio flavours/instances.
  locators,

  // registry of all available pages. Page gets this registry in the constructor
  // so it can navigate to other pages (for example, HomePage.submitSearch) will
  // use this registry to navigate to the SearchPage.
  // A page is only registered when a test (or fixture) requests it, and the
  // registry must be fresh per test - otherwise it holds pages of closed browser pages.
  availablePages: async ({}, use) => {
    const registry = {} as AllPages;
    await use(
      new Proxy(registry, {
        get(target, name: string) {
          if (!(name in target) && typeof name === "string" && name.endsWith("Page")) {
            throw new Error(
              `Page "${name}" is not registered: add the \`${name}\` fixture to the test.`
            );
          }
          return target[name as keyof AllPages];
        },
      })
    );
  },

  // initial locale (do not limit the locale by default)
  initialLocale: undefined,

  // translations loaded from pre-compiled file
  translations: async ({}, use) => {
    let translations: Translations = {};
    try {
      const translationsFile =
        // eslint-disable-next-line @typescript-eslint/no-require-imports -- we cannot use import here because "@collected-translations" alias is registered when Playwright is run inside an external/tested repository
        require("@collected-translations/translations.json") as Translations;
      translations = translationsFile;
    } catch {
      throw new Error(
        "Pre-compiled translations not found. Please generate translations first:\n\n" +
          "run: npm run collect-translations\n" +
          "or specify packages: npm run collect-translations invenio-app-rdm repository-tugraz\n" +
          "then rebuild: npm run build\n\n" +
          "this will create src/translations/translations.json with actual translations from your Invenio packages.\n"
      );
    }
    await use(translations);
  },

  // untranslated strings for translation testing
  untranslatedStrings: [],

  // selectors for elements that should be translatable
  translatableSelectors: [
    "nav a:not(:empty)",
    "nav button:not(:empty)",
    "nav span:not(:empty)",
    ".navbar a:not(:empty)",
    ".navbar button:not(:empty)",
    ".navbar span:not(:empty)",
    "header a:not(:empty)",
    "header button:not(:empty)",
    "header span:not(:empty)",

    "label:not(:empty)",
    ".form-label:not(:empty)",
    "legend:not(:empty)",
    "button:not(:empty)",
    'input[type="submit"][value]',

    "h1:not(:empty)",
    "h2:not(:empty)",
    "h3:not(:empty)",
    "h4:not(:empty)",
    "h5:not(:empty)",
    "h6:not(:empty)",
    ".alert:not(:empty)",
    ".error:not(:empty)",
    ".warning:not(:empty)",
    ".success:not(:empty)",
    ".help-text:not(:empty)",
    ".tooltip:not(:empty)",

    '[role="menuitem"]:not(:empty)',
    '[role="tab"]:not(:empty)',
    '[role="button"]:not(:empty)',
    ".menu-item:not(:empty)",
    ".tab-label:not(:empty)",
    ".btn:not(:empty)",
  ],

  config: testConfig,

  // browser context with initial locale
  context: async ({ context: originalContext, initialLocale }, use) => {
    if (initialLocale) {
      // TODO: will this work???
      await originalContext.setExtraHTTPHeaders({ "Accept-Language": initialLocale });
    }
    await use(originalContext);
  },

  // page fixture with optional XHR/Fetch request/response logging
  page: async ({ page, config }, use) => {
    if (config.logXhrRequests) {
      // Log requests
      page.on("request", (request) => {
        if (request.resourceType() === "xhr" || request.resourceType() === "fetch") {
          console.log("➡️", request.method(), request.url());
          console.log("Headers:", request.headers());

          const postData = request.postData();
          if (postData) {
            try {
              const jsonData = JSON.parse(postData); // eslint-disable-line
              console.log("Request payload (JSON):", formatJsonForLogging(jsonData));
            } catch {
              // Not JSON, skip logging
            }
          }
        }
      });

      // Log responses
      page.on("response", async (response) => {
        if (
          response.request().resourceType() === "xhr" ||
          response.request().resourceType() === "fetch"
        ) {
          console.log("⬅️", response.status(), response.url());
          console.log("Response headers:", response.headers());

          try {
            const body = await response.text();
            if (body) {
              try {
                const jsonData = JSON.parse(body); // eslint-disable-line
                console.log("Response payload (JSON):", formatJsonForLogging(jsonData));
              } catch {
                // Not JSON, skip logging
              }
            }
          } catch {
            // Unable to get response body, skip
          }
        }
      });
    }

    await use(page);
  },

  i18nService: async (
    {
      page,
      locators,
      initialLocale,
      translations,
      untranslatedStrings,
      translatableSelectors,
    },
    use
  ) => {
    const i18nService = new I18nService(
      page,
      locators,
      initialLocale,
      translations,
      untranslatedStrings,
      translatableSelectors
    );
    await use(i18nService);
  },

  loginService: async ({ config, page, locators, availablePages }, use) => {
    const loginService = new LocalLoginService(config, page, locators, availablePages);
    await use(loginService);
  },

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  defaultUserLoggedIn: async ({ loginService, homePage, loginPage }, use) => {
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

  uploadHelper: async ({ page }, use) => {
    const helper = new FileUploadHelper(page);
    await use(helper);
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
          "Referer": testConfig.baseURL,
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
  ...registerPage("homePage", HomePage),
  ...registerPage("searchPage", SearchPage),
  ...registerPage("depositPage", DepositPage),
  ...registerPage("previewPage", PreviewPage),
  ...registerPage("loginPage", LoginPage),
  ...registerPage("communitiesPage", CommunitiesPage),
  ...registerPage("communityDetailPage", CommunityDetailPage),
  ...registerPage("communitySearchPage", CommunitySearchPage),
  ...registerPage("myDashboardPage", MyDashboardPage),
  ...registerPage("newCommunityPage", NewCommunityPage),
  ...registerPage("recordDetailPage", RecordDetailPage),
  ...registerPage("administrationPage", AdministrationPage),
});

type _invenio_base_test = typeof _test;
type TestArgsOf<T> = T extends TestType<infer A, object> ? A : never;
type WorkerArgsOf<T> = T extends TestType<object, infer W> ? W : never;

/*
 * Support for skipping tests based on a list of skipped tests.
 * As we can not replace the test implementation, we use a Proxy to intercept
 * the calls to the test object and skip tests based on the skipped tests list.
 *
 * To be type safe, we extend the base test type with our own InvenioTest type.
 * `extend` is re-declared so that `test.extend({...})` (used by downstream
 * repositories to override locators/pages) still returns an InvenioTest.
 */
/* eslint-disable @typescript-eslint/no-empty-object-type -- `{}` mirrors Playwright's TestType constraints */
export interface InvenioTest<
  TestArgs extends {} = TestArgsOf<_invenio_base_test>,
  WorkerArgs extends {} = WorkerArgsOf<_invenio_base_test>,
> extends TestType<TestArgs, WorkerArgs> {
  __skipped_tests?: string[];

  /**
   * Call the callback function with the skipped tests list. If a test inside the callback
   * has a title that is in the skipped tests list, it will be skipped.
   * @param skippedTests a list of test titles to skip
   * @param callback a callback function that contains the tests to run
   */
  skipTests: (skippedTests: string[], callback: () => void) => void;

  extend<T extends {}, W extends {} = {}>(
    fixtures: Fixtures<T, W, TestArgs, WorkerArgs>
  ): InvenioTest<TestArgs & T, WorkerArgs & W>;
}
/* eslint-enable @typescript-eslint/no-empty-object-type */

/**
 * Wraps a Playwright test object so that it supports `skipTests`.
 * @param baseTest the test object to wrap
 * @returns the wrapped test object
 */
function withSkipSupport<T extends InvenioTest>(baseTest: T): T {
  return new Proxy(baseTest, {
    /**
     * Proxy getter to handle .describe and .skipTests methods.
     */
    get: (target, prop: keyof InvenioTest) => {
      switch (prop) {
        case "describe":
          // Skip a describe block whose title is in the skipped tests list.
          // Proxy the function (not a wrapper) so that describe.configure,
          // describe.serial, describe.skip, ... keep working.
          return new Proxy<InvenioTest["describe"]>(target.describe, {
            apply: (describe, thisArg, args: [string, ...unknown[]]) => {
              const skipped = (target.__skipped_tests || []).includes(args[0]);
              // eslint-disable-next-line @typescript-eslint/unbound-method -- called with thisArg
              Reflect.apply(skipped ? describe.skip : describe, thisArg, args);
            },
          });
        case "extend":
          // keep skip support on extended tests
          return (fixtures: Fixtures) =>
            withSkipSupport(target.extend(fixtures as never));
        case "skipTests":
          // implementation of the skipTests method. If this method is nested,
          // the skip list will be extended with the new skipped tests for the
          // duration of the callback function and restored after the callback.
          return (skippedTests: string[], callback: () => void) => {
            // save the original skipped tests list
            const originalSkippedTests = target.__skipped_tests || [];
            target.__skipped_tests = skippedTests.concat(originalSkippedTests);
            try {
              // run the test inside the callback
              callback();
            } finally {
              // Restore the original skipped tests list
              target.__skipped_tests = originalSkippedTests;
            }
          };
        default:
          return Reflect.get(target, prop);
      }
    },

    /**
     * Handles the case test("test title", ({fixtures}) => { test body }).
     * If the test has a title that is in the skipped tests list, the test
     * will be marked as .skip.
     */
    apply: (target, thisArg, args: Parameters<InvenioTest>) => {
      const skippedTests = target.__skipped_tests || [];
      // if the first argument is a string, it is a test title
      if (typeof args[0] === "string" && skippedTests.includes(args[0])) {
        // skip the test if it is in the skipped tests list
        // @ts-expect-error - Skip method not properly typed on test function
        // eslint-disable-next-line @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-call
        return (target as unknown).skip(...args);
      }
      return target.apply(thisArg, args);
    },
  });
}

/**
 * InvenioTest is a normal Playwright test object with additional functionality
 * to skip tests based on a list of skipped tests.
 * @see {@link https://playwright.dev/docs/api/class-test} for more information about the Playwright test object.
 */
export const test: InvenioTest = withSkipSupport(_test as InvenioTest);
