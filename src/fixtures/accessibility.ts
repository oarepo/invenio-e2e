import AxeBuilder from "@axe-core/playwright";
import { Page, TestInfo, expect } from "@playwright/test";

/**
 * What the accessibility checks test: the axe rule tags, and the rules to accept as
 * known issues, by rule id with the reason (none by default). A repository that must
 * accept some adds them in its e2e fixtures:
 * `Object.assign(a11y.knownIssues, { "rule-id": "why" })`.
 * ponytail: known issues are per rule, not per page or element: a known rule broken
 * somewhere new passes unnoticed (the attached report still lists it).
 */
export const a11y = {
  tags: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
  // empty: every violation is to be fixed (the ones found are in TODO "Report upstream bugs")
  knownIssues: {} as Record<string, string>,
};

/**
 * Runs axe on the open page and fails on violations of rules that are not known
 * issues (`a11y.knownIssues`). Every violation is also reported as a warning (terminal and
 * test annotation), and the full report is attached to the test.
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
  // every violation, known or not, as a warning: in the terminal (list/line reporter)
  // and as an annotation of the test (HTML report)
  const describe = (v: (typeof violations)[number]) =>
    `${v.id} (${v.impact}): ${v.help}; ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`;
  for (const v of violations) {
    const known = v.id in a11y.knownIssues ? " [known issue]" : "";
    console.warn(`[a11y] ${page.url()}: ${describe(v)}${known}`);
    testInfo.annotations.push({
      type: "warning",
      description: `a11y: ${describe(v)}${known}`,
    });
  }
  const fresh = violations.filter((v) => !(v.id in a11y.knownIssues)).map(describe);
  expect(fresh, `accessibility violations on ${page.url()}`).toEqual([]);
}
