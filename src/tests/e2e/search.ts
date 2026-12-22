import { APIRequestContext, expect } from "@playwright/test";

import { InvenioTest } from "../../fixtures";
import { currentModel } from "../../fixtures/model";
import { FIXTURE_SEARCH_WORD } from "../../fixtures/seed";

/**
 * The titles of the search fixture records (fixtures/records.yaml), oldest first.
 * @param api Any API context.
 * @returns The titles in creation order.
 */
async function fixtureTitles(api: APIRequestContext) {
  const response = await api.get(currentModel().apiBaseUrl, {
    params: { q: FIXTURE_SEARCH_WORD },
  });
  const { hits } = (await response.json()) as {
    hits: { hits: { created: string; metadata: { title: string } }[] };
  };
  return hits.hits
    .sort((a, b) => a.created.localeCompare(b.created))
    .map((hit) => hit.metadata.title);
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
      for (const title of await fixtureTitles(api))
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
      const titles = await fixtureTitles(api);

      // the sort dropdown of the search app (shared with the communities search page)
      await communitySearchPage.selectSortOption("oldest");
      await expect(searchPage.resultsList).toHaveText(inOrder(titles));
      await communitySearchPage.selectSortOption("newest");
      await expect(searchPage.resultsList).toHaveText(inOrder([...titles].reverse()));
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
