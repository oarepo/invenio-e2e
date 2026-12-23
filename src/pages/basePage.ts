import { Expect, Locator, Page } from "@playwright/test";

import type { AllPages } from ".";
import { appConfig } from "../config";
import type { Model } from "../fixtures/model";
import { Locators } from "../locators";
import { I18nExpected } from "../services";
import { HomePage } from "./homePage";

/** What a page gets when it is created (by the `availablePages` registry). */
export interface PageParams {
  page: Page;
  locators: Locators;
  availablePages: AllPages;
  expect: Expect<I18nExpected>;
  /** the record model of the test (see the `model` fixture) */
  model: Model;
}

/**
 * Base class of all pages: common checks, the header (login / logout) and helpers.
 */
export class BasePage {
  protected page: Page;
  protected locators: Locators;
  /** the pages of this test, created when first used; see the `availablePages` fixture */
  readonly availablePages: AllPages;
  protected expect: Expect<I18nExpected>;
  /** the record model of the test: its UI routes start with `model.uiBaseUrl` */
  protected model: Model;

  constructor({ page, locators, availablePages, expect, model }: PageParams) {
    this.page = page;
    this.locators = locators;
    this.availablePages = availablePages;
    this.expect = expect;
    this.model = model;
  }

  /**
   * Clicks and waits for the API call that the click sends; fails if the call fails.
   * Use it for clicks that only send a request (no navigation):
   * `waitForLoadState("networkidle")` returns at once there, as the page is still idle.
   * @param target Element to click.
   * @param call Pattern matched against "METHOD /path" of the call, e.g.
   * `/^DELETE \/api\/communities\/[^/]+\/members$/`. Redirects are skipped.
   */
  protected async clickAndWaitForApi(target: Locator, call: RegExp): Promise<void> {
    const response = this.page.waitForResponse(
      (r) =>
        call.test(`${r.request().method()} ${new URL(r.url()).pathname}`) &&
        (r.status() < 300 || r.status() >= 400)
    );
    await target.click();
    const r = await response;
    this.expect(
      r.ok(),
      `${r.request().method()} ${r.url()}: ${r.status()}`
    ).toBeTruthy();
  }

  /**
   * Validates that the loaded page has a logo link in the header.
   */
  async validatePageLoaded(): Promise<void> {
    await this.page.waitForSelector(this.locators.header.logoLink);
  }

  /**
   * Validates that the logo is visible on the page.
   */
  async expectLogoVisible(): Promise<void> {
    const logo = this.page.locator(this.locators.header.logoLink);
    await this.expect(logo).toBeVisible();
  }

  /**
   * Whether a user is logged in (the header shows no "Log in" link).
   * @returns True if logged in.
   */
  async isUserLoggedIn(): Promise<boolean> {
    return !(await this.page.locator(this.locators.header.logInButton).isVisible());
  }

  /**
   * Logs in through the login page and comes back to this page. A repository with
   * another login (e.g. SSO) replaces `loginPage`: `registerPages({ loginPage: MyLoginPage })`.
   * @param credentials Username and password; defaults to `appConfig.userEmail` / `userPassword`.
   * @param credentials.username Username (email).
   * @param credentials.password The user's password.
   * @returns This page.
   */
  async login(credentials?: { username: string; password: string }): Promise<this> {
    const loginPage = this.availablePages.loginPage;
    await loginPage.openPage({ nextURL: this.page.url() });
    await loginPage.loginUser(
      credentials?.username ?? appConfig.userEmail,
      credentials?.password ?? appConfig.userPassword,
      this
    );
    this.expect(await this.isUserLoggedIn(), "User should be logged in").toBe(true);
    return this;
  }

  /**
   * Logs out (if logged in) through the header menu.
   * @returns The home page shown after logout.
   */
  async logout(): Promise<HomePage> {
    if (!(await this.isUserLoggedIn())) return this.availablePages.homePage;
    const homePage = await this.availablePages.loginPage.logout();
    this.expect(await this.isUserLoggedIn(), "User should be logged out").toBe(false);
    return homePage;
  }

  /**
   * The first visible element matching the selector, for web-first assertions:
   * `await expect(page.visible(sel)).toBeVisible()` / `.toHaveCount(0)`.
   * @param selector Locator selector string.
   * @returns Locator of the first visible match.
   */
  protected visible(selector: string): Locator {
    return this.page.locator(selector).filter({ visible: true }).first();
  }
}
