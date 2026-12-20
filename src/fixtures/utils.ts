import type { AllPages, AllPagesKeys, PageClasses } from "../pages";

type PageFixture = (
  fixtures: { availablePages: AllPages },
  use: (page: AllPages[AllPagesKeys]) => Promise<void>
) => Promise<void>;

/**
 * Fixtures that return the pages of the `availablePages` registry, by name.
 * @param names Page fixture names.
 * @returns The fixtures, to be spread into `test.extend`.
 */
export function pageFixtures(names: string[]): Record<string, PageFixture> {
  return Object.fromEntries(
    names.map((name): [string, PageFixture] => [
      name,
      async ({ availablePages }, use) => {
        await use(availablePages[name as AllPagesKeys]);
      },
    ])
  );
}

/**
 * Adds page classes, or replaces default ones, in a repository's `test`:
 *
 * ```typescript
 * export const test = invenio_test.extend({
 *   ...registerPages({ myPage: MyPage, recordDetailPage: MyRecordDetailPage }),
 * });
 * ```
 *
 * Each page becomes a fixture and is created, when first used, by the
 * `availablePages` registry, so other pages can navigate to it. Call it once per
 * `extend`, with all the pages (it extends the `pages` fixture).
 * @param pages Page classes by fixture name; declare new names in `AllPages`.
 * @returns The fixtures, to be spread into `test.extend`.
 */
export function registerPages(pages: PageClasses) {
  return {
    pages: async (
      { pages: base }: { pages: PageClasses },
      use: (pages: PageClasses) => Promise<void>
    ) => {
      await use({ ...base, ...pages });
    },
    ...pageFixtures(Object.keys(pages)),
  };
}
