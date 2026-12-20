import { expect } from "@playwright/test";

import { InvenioTest } from "../../fixtures";
import { createCommunity } from "../../fixtures/seed";

export function communitySettingsTests(test: InvenioTest) {
  test.describe("Communities – Settings", () => {
    test("Submission review policy", async ({
      api,
      homePage,
      communityDetailPage,
      depositPage,
      myDashboardPage,
    }) => {
      const community = await createCommunity(api);

      // Open the community and change Review policy
      await communityDetailPage.openPage(community.slug);
      await communityDetailPage.navigateToSettingsSection();
      await communityDetailPage.navigateToReviewPolicy();

      // Select "Allow curators..." option (index-based as in old tests)
      await communityDetailPage.selectSubmissionReviewPolicyByIndex(2);
      await communityDetailPage.clickSaveButton();

      // Create a record (basic publish smoke)
      await homePage.openPage();
      await homePage.selectNewUpload();
      await depositPage.fillTitle(`Policy record ${Date.now()}`);
      await depositPage.addCreator({ familyName: "Tester", givenName: "Policy" });
      await depositPage.selectResourceType("Image");
      await depositPage.uploadFileAndConfirm("Anon.jpg");

      await depositPage.clickPublish();
      await depositPage.confirmPublication();

      // Defensive: verify some record exists on dashboard
      await myDashboardPage.navigateToMyDashboard();
      expect(await myDashboardPage.isAnyRecordVisible()).toBeTruthy();
    });

    //-----------------------------------------------------------------------------------

    test("Pages (Curation policy + About)", async ({ api, communityDetailPage }) => {
      const community = await createCommunity(api);

      // Open the community -> Settings -> Pages
      await communityDetailPage.openPage(community.slug);
      await communityDetailPage.navigateToSettingsSection();
      await communityDetailPage.navigateToPages();

      const curationPolicyText = `Curation policy ${Date.now()}`;
      const aboutText = `About page ${Date.now()}`;

      // Fill editors (TinyMCE iframe body)
      await communityDetailPage.fillCurationPolicy(curationPolicyText);
      await communityDetailPage.fillAboutPage(aboutText);

      await communityDetailPage.clickSaveButton();

      // Verify saved values on public sections
      await communityDetailPage.navigateToCurationPolicySection();
      expect(await communityDetailPage.getCurationPolicyText()).toContain(
        curationPolicyText
      );

      await communityDetailPage.navigateToAboutSection();
      expect(await communityDetailPage.getAboutText()).toContain(aboutText);
    });
  });
}
