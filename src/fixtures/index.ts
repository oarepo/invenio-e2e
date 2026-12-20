import { readFile } from "fs/promises";

import type { APIRequestContext } from "@playwright/test";
/* eslint-disable no-empty-pattern */
import { Expect, test as base, expect as playwrightExpect } from "@playwright/test";

import type { TestConfig } from "../config";
import { testConfig } from "../config";
import type { Locators } from "../locators";
import { locators } from "../locators";
import { AllPages, defaultPages } from "../pages";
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
import { registerPages } from "./utils";

export { registerPage, registerPages } from "./utils";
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

/**
 * The Playwright `test` with the invenio-e2e fixtures. The test suites
 * (`homepageTests(test)`, …) take it, or a test extended from it with the
 * repository's own fixtures. To skip some of their tests, use Playwright's
 * `grepInvert` (in the project of `playwright.config.ts`) or `--grep-invert`.
 * @see {@link https://playwright.dev/docs/api/class-test}
 */
export const test = base.extend<
  {
    config: TestConfig;
    locators: Locators;
    availablePages: AllPages;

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
  } & AllPages
>({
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

  // translations from `translations/translations.json` (`npm run build-translations`);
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
  ...registerPages(defaultPages),
});

export type InvenioTest = typeof test;
