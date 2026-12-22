import AxeBuilder from "@axe-core/playwright";
import { Page, TestInfo } from "@playwright/test";

/** What the accessibility checks test: the axe rule tags (WCAG 2.0/2.1 A and AA). */
export const a11y = {
  tags: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
};

/**
 * Runs axe on the open page and reports every violation as a warning (terminal and
 * test annotation); the full report is attached to the test. Never fails the test.
 * ponytail: warnings only while InvenioRDM has known violations (TODO "Report upstream
 * bugs"); make it fail (`expect(violations).toEqual([])`) once they are fixed.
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
}
