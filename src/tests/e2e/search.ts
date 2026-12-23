import { APIRequestContext, expect } from "@playwright/test";

import { InvenioTest } from "../../fixtures";
import { currentModel } from "../../fixtures/model";
import { FIXTURE_SEARCH_WORD } from "../../fixtures/seed";

/**
 * The titles of the search fixture records (fixtures/records.yaml), in the server's order.
 * @param api Any API context.
 * @param sort Key of the sort option, e.g. "oldest".
 * @returns The titles, sorted.
 */
async function fixtureTitles(api: APIRequestContext, sort: string) {
  // the server's own order: the fixture records may be created within a millisecond,
  // the precision of the indexed "created", and then tie in an order only it knows
  const response = await api.get(currentModel().apiBaseUrl, {
    params: { q: FIXTURE_SEARCH_WORD, sort },
  });
  const { hits } = (await response.json()) as {
    hits: { hits: { metadata: { title: string } }[] };
  };
  return hits.hits.map((hit) => hit.metadata.title);
}

/** A regular expression matching the texts in this order, anything in between. */
const inOrder = (texts: string[]) => new RegExp(texts.join("[\\s\\S]*"));

export function searchTests(test: InvenioTest) {
  test.describe("Search", { tag: "@readonly" }, () => {
    test.beforeEach(async ({ homePage, searchPage }) => {
      // the header search of the home page finds exactly the 3 search fixture records
      await homePage.openPage();
      await homePage.performSearch(FIXTURE_SEARCH_WORD);
      await expect(searchPage.resultsCount(3)).toBeVisible();
    });

    test("Search - query, empty result", async ({ api, homePage, searchPage }) => {
      for (const title of await fixtureTitles(api, "newest"))
        await expect(searchPage.resultsList).toContainText(title);

      // a query without matches shows the "no matches" message, not a list
      await homePage.openPage();
      await homePage.performSearch(`${FIXTURE_SEARCH_WORD}nomatch`);
      await expect(searchPage.emptyResults).toBeVisible();
      await expect(searchPage.resultsList).toHaveCount(0);
    });

    //-----------------------------------------------------------------------------------

    test("Search - facets", async ({ searchPage }) => {
      // resource type
      await searchPage.toggleFilterCheckbox("image");
      await expect(searchPage.resultsCount(1)).toBeVisible();
      await expect(searchPage.resultsList).toContainText("e2esearch image");
      await searchPage.toggleFilterCheckbox("image");
      await expect(searchPage.resultsCount(3)).toBeVisible();

      // access status
      await searchPage.toggleFilterCheckbox("embargoed");
      await expect(searchPage.resultsCount(1)).toBeVisible();
      await expect(searchPage.resultsList).toContainText("e2esearch embargoed");
    });

    //-----------------------------------------------------------------------------------

    test("Search - sort", async ({ api, searchPage, communitySearchPage }) => {
      // the sort dropdown of the search app (shared with the communities search page)
      for (const sort of ["oldest", "newest"]) {
        await communitySearchPage.selectSortOption(sort);
        await expect(searchPage.resultsList).toHaveText(
          inOrder(await fixtureTitles(api, sort))
        );
      }
    });

    //-----------------------------------------------------------------------------------

    test("Search - pagination", async ({ page, searchPage }) => {
      // ponytail: page size 2 through the URL (`s`), the "results per page" dropdown
      // offers 10 and more; select it there if a repository offers a smaller one
      await page.goto(`/search?q=${FIXTURE_SEARCH_WORD}&s=2`);
      await expect(searchPage.resultsCount(2)).toBeVisible();

      await searchPage.goToResultsPage(2);
      await expect(page).toHaveURL(/[?&]p=2(&|$)/);
      await expect(searchPage.resultsCount(1)).toBeVisible();
    });
  });
}
