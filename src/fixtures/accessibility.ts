import AxeBuilder from "@axe-core/playwright";
import { Page, TestInfo, expect } from "@playwright/test";

/**
 * What the accessibility checks test: the axe rule tags (WCAG 2.0/2.1 A and AA), and
 * whether a violation fails the test (`E2E_A11Y_FAIL=1`, e.g. set by invenio-testrig)
 * or is only reported as a warning (default).
 */
export const a11y = {
  tags: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
  fail: process.env.E2E_A11Y_FAIL === "1",
};

/**
 * Runs axe on the open page and reports every violation as a warning (terminal and
 * test annotation); the full report is attached to the test. Fails the test on
 * violations only with `a11y.fail` (`E2E_A11Y_FAIL=1`): warnings by default while
 * InvenioRDM has known violations (TODO "Report upstream bugs").
 * @param page The page to check, loaded.
 * @param testInfo The test's info, for the attachment.
 */
export async function checkAccessibility(
  page: Page,
  testInfo: TestInfo
): Promise<void> {
  // ponytail: "networkidle" for the React parts; a page that polls would wait its timeout out
  await page.waitForLoadState("networkidle");
  const { violations } = await new AxeBuilder({ page }).withTags(a11y.tags).analyze();
  await testInfo.attach("axe", {
    body: JSON.stringify(violations, null, 2),
    contentType: "application/json",
  });
  // every violation as a warning: in the terminal (list/line reporter) and as an
  // annotation of the test (HTML report)
  const describe = (v: (typeof violations)[number]) =>
    `${v.id} (${v.impact}): ${v.help}; ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`;
  for (const v of violations) {
    console.warn(`[a11y] ${page.url()}: ${describe(v)}`);
    testInfo.annotations.push({ type: "warning", description: `a11y: ${describe(v)}` });
  }
  if (a11y.fail) {
    expect(
      violations.map(describe),
      `accessibility violations on ${page.url()}`
    ).toEqual([]);
  }
}
