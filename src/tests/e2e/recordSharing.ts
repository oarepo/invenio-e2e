import { expect } from "@playwright/test";

import { InvenioTest } from "../../fixtures";
import { createRecord } from "../../fixtures/seed";

export function recordSharingTests(test: InvenioTest) {
  test.describe("Records – Access requests and links", () => {
    test("Request access as a user, accepted by the owner", async ({
      api,
      loginAs,
      myDashboardPage,
      recordDetailPage,
    }) => {
      // a public record with restricted files; its owner allows access requests
      const record = await createRecord(api, {
        files: ["Anon.jpg"],
        filesAccess: "restricted",
      });
      await recordDetailPage.openPage(record.id);
      await recordDetailPage.openShareDialog();
      await recordDetailPage.allowAccessRequests({ users: true, guests: false });

      await loginAs("reader");
      await recordDetailPage.openPage(record.id);
      await expect(recordDetailPage.fileRow("Anon.jpg")).toHaveCount(0);
      // ponytail: the request is checked by the owner's list, not by the page the form
      // should open (InvenioRDM shows "Cannot read properties of undefined" instead)
      await recordDetailPage.requestAccess({ message: "E2E: may I see the files?" });

      // the owner accepts it on the dashboard; its title is the record's
      await loginAs("user");
      await myDashboardPage.navigateToMyDashboard();
      await myDashboardPage.navigateToRequests();
      await myDashboardPage.acceptRequest(record.title);

      await loginAs("reader");
      await recordDetailPage.openPage(record.id);
      await expect(recordDetailPage.fileRow("Anon.jpg")).toBeVisible();
    });

    //-----------------------------------------------------------------------------------

    test("Request access as a guest", async ({
      api,
      loginAs,
      mailbox,
      myDashboardPage,
      page,
      recordDetailPage,
    }) => {
      const record = await createRecord(api, {
        files: ["Anon.jpg"],
        filesAccess: "restricted",
      });
      await recordDetailPage.openPage(record.id);
      await recordDetailPage.openShareDialog();
      await recordDetailPage.allowAccessRequests({ users: false, guests: true });

      const guest = `guest-${record.id}@example.com`;
      await loginAs("anonymous");
      await recordDetailPage.openPage(record.id);
      await recordDetailPage.requestAccess({
        email: guest,
        fullName: "E2E Guest",
        message: "E2E: may I see the files?",
      });
      await expect(recordDetailPage.accessRequestEmailDialog).toBeVisible();

      // the rest needs the emails (Mailpit, README "Emails")
      if (!(await mailbox.available())) {
        test.info().annotations.push({
          type: "skipped",
          description:
            "no Mailpit: the email confirmation and acceptance are not tested",
        });
        return;
      }
      // the guest confirms the email address; only then the owner gets the request
      const confirmed = await page.goto(
        await mailbox.waitForLink(guest, /\/access\/requests\/confirm\?/)
      );
      expect(confirmed?.ok(), "the email confirmation page").toBe(true);

      await loginAs("user");
      await myDashboardPage.navigateToMyDashboard();
      await myDashboardPage.navigateToRequests();
      await myDashboardPage.acceptRequest(record.title);

      // the guest gets a secret link to the record, with its files
      await loginAs("anonymous");
      await page.goto(
        await mailbox.waitForLink(guest, new RegExp(`/records/${record.id}\\?token=`))
      );
      await expect(recordDetailPage.fileRow("Anon.jpg")).toBeVisible();
    });

    //-----------------------------------------------------------------------------------

    test("Share by link", async ({ api, loginAs, recordDetailPage }) => {
      const record = await createRecord(api, {
        files: ["Anon.jpg"],
        access: "restricted",
      });
      await recordDetailPage.openPage(record.id);
      await recordDetailPage.openShareDialog();
      const token = await recordDetailPage.createShareLink();

      // anonymous: not without the link, with it the record and its files
      await loginAs("anonymous");
      expect(await recordDetailPage.isAccessible(record.id)).toBe(false);
      await recordDetailPage.openPage(record.id, token);
      expect(await recordDetailPage.getRecordTitle()).toBe(record.title);
      await expect(recordDetailPage.fileRow("Anon.jpg")).toBeVisible();
    });
  });
}
