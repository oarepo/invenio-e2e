import { Page } from "@playwright/test";

import { AppConfig } from "../config";
import { Locators } from "../locators";
import { BasePage, HomePage } from "../pages";

export interface LoginServiceInterface<L extends Locators> {
  isUserLoggedIn: () => Promise<boolean>;
  login<S extends BasePage<L>>(
    currentPage: S,
    credentials?: { username: string; password: string }
  ): Promise<S>;
  logout: (currentPage: BasePage<L>) => Promise<HomePage<L>>;
}

export class LocalLoginService<L extends Locators> implements LoginServiceInterface<L> {
  constructor(
    protected config: AppConfig,
    protected page: Page,
    protected locators: L
  ) {}

  async isUserLoggedIn(): Promise<boolean> {
    const loginLink = this.page.locator(this.locators.header.logInButton);
    if (await loginLink.isVisible()) {
      return false; // User is not logged in if the login link is visible
    }
    return true;
  }

  async login<S extends BasePage<L>>(
    currentPage: S,
    credentials?: { username: string; password: string }
  ): Promise<S> {
    const username = credentials?.username || this.config.userEmail;
    const password = credentials?.password || this.config.userPassword;

    const loginPage = currentPage.availablePages.loginPage;
    await loginPage.openPage({ nextURL: this.page.url() });
    return await loginPage.loginUser(username, password, currentPage);
  }

  async logout(currentPage: BasePage<L>): Promise<HomePage<L>> {
    if (!(await this.isUserLoggedIn())) {
      return currentPage.availablePages.homePage;
    }
    return await currentPage.availablePages.loginPage.logout();
  }
}
