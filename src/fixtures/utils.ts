import { Expect, Page } from "@playwright/test";

import type { Locators } from "../locators";
import { AllPages, AllPagesKeys, BasePage } from "../pages";
import { I18nExpected, Services } from "../services";

/**
 * PageFixtureParams defines the parameters required to create a page instance.
 * User pages might extend this type to include additional parameters.
 */
export type PageFixtureParams<L extends Locators> = {
  page: Page;
  locators: L;
  availablePages: AllPages<L>;
  services: Services<L>;
  expect: Expect<I18nExpected>;
};

/**
 * UseFunction is a type that represents a function callback used in fixture definitions.
 */
export type UseFunction<L extends Locators, T extends typeof BasePage<L>> = (
  r: InstanceType<T>
) => Promise<void>;

/**
 * FixtureRegistrationFunction is a type that represents a function used to register
 * a page fixture.
 */
export type FixtureRegistrationFunction<
  L extends Locators,
  T extends typeof BasePage<L>,
> = (params: PageFixtureParams<L>, use: UseFunction<L, T>) => Promise<void>;

/**
 * Registers a page class as a fixture; spread the result into `test.extend`:
 * `...registerPage("myPage", MyPage)`. The page gets `page`, `locators`,
 * `availablePages`, `services` and `expect`, and is added to `availablePages`.
 *
 * A page that needs other fixtures is registered by hand (Playwright reads the
 * fixture names from the destructured parameter, so list them there):
 *
 * ```typescript
 * myPage: async ({ page, locators, availablePages, services, expect, blah }, use) => {
 *   const myPage = new MyPage({ page, locators, availablePages, services, expect, blah });
 *   availablePages.myPage = myPage;
 *   await use(myPage);
 * },
 * ```
 * @param name The name of the fixture that will contain the page instance.
 * @param PageType Page class to be registered.
 * @returns The fixture registration function, to be spread into `test.extend`.
 */
export function registerPage<L extends Locators, T extends typeof BasePage<L>>(
  name: AllPagesKeys,
  PageType: T
): { [key: string]: FixtureRegistrationFunction<L, T> } {
  return {
    [name]: async (
      { page, locators, availablePages, services, expect }: PageFixtureParams<L>,
      use: UseFunction<L, T>
    ) => {
      const pageInstance = new PageType({
        page,
        locators,
        availablePages,
        services,
        expect,
      });
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-explicit-any
      (availablePages as any)[name] = pageInstance;
      await use(pageInstance as InstanceType<T>);
    },
  };
}

/**
 * Registers several pages at once, see `registerPage`.
 * Usage: `...registerPages({ myPage: MyPage, recordDetailPage: MyRecordDetailPage })`.
 * @param pages Page classes by fixture name.
 * @returns The fixture registration functions, to be spread into `test.extend`.
 */
export function registerPages<L extends Locators>(
  pages: Record<string, typeof BasePage<L>>
): { [key: string]: FixtureRegistrationFunction<L, typeof BasePage<L>> } {
  return Object.assign(
    {},
    ...Object.entries(pages).map(([name, PageType]) =>
      registerPage<L, typeof BasePage<L>>(name as AllPagesKeys, PageType)
    )
  ) as { [key: string]: FixtureRegistrationFunction<L, typeof BasePage<L>> };
}
