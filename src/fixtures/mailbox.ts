import { APIRequestContext, expect } from "@playwright/test";

import { appConfig } from "../config";

/**
 * The emails the tested server sent, read from Mailpit (`docker/mailpit.yml`, started by
 * `invenio-e2e-run-server`; README "Emails").
 */
export class Mailbox {
  /**
   * @param request A request context for Mailpit's API.
   * @param url Mailpit's address (`MAILPIT_URL`).
   */
  constructor(
    private request: APIRequestContext,
    private url = appConfig.mailpitURL
  ) {}

  /**
   * Tells whether Mailpit runs, i.e. whether tests can read emails.
   * @returns False when its API does not answer.
   */
  async available(): Promise<boolean> {
    const response = await this.request
      .get(`${this.url}/api/v1/info`)
      .catch(() => null);
    return response?.ok() ?? false;
  }

  /**
   * Waits for an email to an address with a link that matches a pattern (subjects are
   * translated, links are not).
   * @param to The recipient's email address.
   * @param pattern What the link contains, e.g. `/access\/requests\/confirm/`.
   * @returns The first matching link of the newest such email.
   */
  async waitForLink(to: string, pattern: RegExp): Promise<string> {
    let link = "";
    await expect
      .poll(
        async () => {
          const search = await this.request.get(`${this.url}/api/v1/search`, {
            params: { query: `to:"${to}"` },
          });
          const { messages } = (await search.json()) as { messages: { ID: string }[] };
          for (const { ID } of messages) {
            const message = await this.request.get(`${this.url}/api/v1/message/${ID}`);
            const { Text } = (await message.json()) as { Text: string };
            link =
              (Text.match(/https?:\/\/\S+/g) ?? []).find((l) => pattern.test(l)) ?? "";
            if (link) break;
          }
          return link;
        },
        { message: `an email to ${to} with a link like ${pattern}`, timeout: 30_000 }
      )
      .not.toBe("");
    return link;
  }
}
