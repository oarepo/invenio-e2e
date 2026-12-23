import { readFileSync } from "fs";

import { APIRequestContext, expect } from "@playwright/test";

import { dataFilePath } from "../config";
import { communityRoles } from "./communityRoles";
import { currentModel } from "./model";

/**
 * Small REST helpers that create test preconditions (communities, records,
 * memberships) without going through the UI. Each helper takes an API context
 * of the user who should own the created data (see the `api` / `apiAs` fixtures).
 */

export type SeededCommunity = {
  id: string;
  slug: string;
  title: string;
  /** API context of the community's curator, who accepts its requests (see `createCommunity`) */
  curator?: APIRequestContext;
};
export type SeededRecord = { id: string; title: string; community?: SeededCommunity };

export type RecordOptions = {
  title?: string;
  resourceType?: string;
  /** file names from the data/UploadFiles folder; no files = metadata-only record */
  files?: string[];
  access?: "public" | "restricted";
  filesAccess?: "public" | "restricted";
  /** embargo the files until this ISO date */
  embargoUntil?: string;
  /** publish the record directly into this community (caller must be allowed to) */
  community?: SeededCommunity;
  /** false = leave the record as an unpublished draft */
  publish?: boolean;
};

const unique = (prefix: string) =>
  `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;

async function ok<T>(
  response: Awaited<ReturnType<APIRequestContext["get"]>>,
  what: string
): Promise<T> {
  expect(response.ok(), `${what}: ${response.status()} ${await response.text()}`).toBe(
    true
  );
  return (await response.json().catch(() => ({}))) as T;
}

/**
 * Create a public community owned by the API context's user.
 * @param api API context of the owner.
 * @param access Optional community access settings.
 * @param options Who else is in the community.
 * @param options.curator API context of a user added as the community's curator, who then accepts the community's requests in the seed helpers.
 * @returns The created community, once it is searchable.
 */
export async function createCommunity(
  api: APIRequestContext,
  access: Record<string, string> = {},
  { curator }: { curator?: APIRequestContext } = {}
): Promise<SeededCommunity> {
  const slug = unique("e2e");
  const title = `E2E Community ${slug}`;
  const created = await ok<{ id: string }>(
    await api.post("/api/communities", {
      data: {
        slug,
        metadata: { title },
        access: { visibility: "public", review_policy: "open", ...access },
      },
    }),
    "create community"
  );
  const community: SeededCommunity = { id: created.id, slug, title };
  // pages expand a community through the search index (e.g. the receiver on a
  // request page; InvenioRDM fails with a 500 if it is not indexed yet)
  await expect
    .poll(
      async () =>
        (
          await ok<{ hits: { total: number } }>(
            await api.get("/api/communities", { params: { q: `id:${created.id}` } }),
            "find community"
          )
        ).hits.total,
      { message: "community should be searchable" }
    )
    .toBe(1);
  if (curator) {
    await addMember(api, community, curator, communityRoles.curator);
    community.curator = curator;
  }
  return community;
}

/**
 * Feature a community (shown in the home page's carousel), as an administrator does.
 * @param admin API context of an administrator.
 * @param community The community to feature.
 * @returns A function that removes the community from the featured ones again.
 */
export async function featureCommunity(
  admin: APIRequestContext,
  community: SeededCommunity
): Promise<() => Promise<void>> {
  const featured = await ok<{ id: number }>(
    await admin.post(`/api/communities/${community.id}/featured`, {
      // a moment ago: featured entries are shown from their start date on
      data: { start_date: new Date(Date.now() - 60_000).toISOString() },
    }),
    "feature community"
  );
  return async () => {
    await ok(
      await admin.delete(`/api/communities/${community.id}/featured/${featured.id}`),
      "unfeature community"
    );
  };
}

/**
 * Reads a community created through the UI, for the seed helpers.
 * @param api API context of a user who may read it.
 * @param slug Identifier of the community.
 * @returns The community's id, slug and title.
 */
export async function readCommunity(
  api: APIRequestContext,
  slug: string
): Promise<SeededCommunity> {
  const community = await ok<{ id: string; metadata: { title: string } }>(
    await api.get(`/api/communities/${slug}`),
    "read community"
  );
  return { id: community.id, slug, title: community.metadata.title };
}

/**
 * Lets a community have subcommunities. Only the system may set this
 * (`can_manage_children`), or a superuser: the e2e admin has `superuser-access`.
 * @param admin API context of the superuser.
 * @param community The community that becomes a parent.
 */
export async function allowSubcommunities(
  admin: APIRequestContext,
  community: SeededCommunity
): Promise<void> {
  const url = `/api/communities/${community.id}`;
  const current = await ok<Record<string, unknown>>(
    await admin.get(url),
    "read community"
  );
  await ok(
    await admin.put(url, { data: { ...current, children: { allow: true } } }),
    "allow subcommunities"
  );
}

async function uploadFile(api: APIRequestContext, recordId: string, name: string) {
  const content = readFileSync(dataFilePath("UploadFiles", name));
  const base = `${currentModel().apiBaseUrl}/${recordId}/draft/files`;
  await ok(await api.post(base, { data: [{ key: name }] }), `start upload ${name}`);
  await ok(
    await api.put(`${base}/${name}/content`, {
      headers: { "Content-Type": "application/octet-stream" },
      data: content,
    }),
    `upload ${name}`
  );
  await ok(await api.post(`${base}/${name}/commit`), `commit ${name}`);
}

/**
 * The steps of the seed helpers that depend on the repository's publishing workflow.
 * The defaults are InvenioRDM's; a repository with another workflow (e.g. publishing
 * through requests) replaces them in its e2e project before the tests run:
 * `Object.assign(seedSteps, { publish: async (api, draftId) => { … } })`.
 */
export const seedSteps = {
  /**
   * Prepare a community created through the UI (e.g. a new subcommunity) for records,
   * before a record is added to it. Nothing in InvenioRDM; a repository whose
   * communities need more (e.g. oarepo: the allowed and default workflow) sets it here.
   */
  prepareCommunity: async (
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    admin: APIRequestContext,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    community: SeededCommunity
  ): Promise<void> => {},

  /**
   * Publish a draft (`createRecord`, `createNewVersion`).
   * `reviewer` is the curator of the record's community, for a repository where
   * publishing a record in a community is a request the curator accepts; InvenioRDM
   * publishes directly and ignores it.
   */
  publish: async (
    api: APIRequestContext,
    draftId: string,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    reviewer?: APIRequestContext
  ): Promise<void> => {
    await ok(
      await api.post(`${currentModel().apiBaseUrl}/${draftId}/draft/actions/publish`),
      "publish"
    );
  },

  /**
   * Submit a draft to a community (`createRecord` with `community`,
   * `submitDraftForReview`).
   * @returns The submission request; `createRecord` accepts it unless already accepted.
   */
  submitToCommunity: async (
    api: APIRequestContext,
    draftId: string,
    community: SeededCommunity
  ): Promise<{ id: string; status: string }> => {
    const draft = `${currentModel().apiBaseUrl}/${draftId}/draft`;
    await ok(
      await api.put(`${draft}/review`, {
        data: { receiver: { community: community.id }, type: "community-submission" },
      }),
      "set review"
    );
    return ok(
      await api.post(`${draft}/actions/submit-review`, {
        data: { payload: { content: "e2e", format: "html" } },
      }),
      "submit review"
    );
  },
};

/**
 * Create and publish a record owned by the API context's user.
 * @param api API context of the owner.
 * @param options Title, resource type, files, access and target community.
 * @returns The published record.
 */
export async function createRecord(
  api: APIRequestContext,
  options: RecordOptions = {}
): Promise<SeededRecord> {
  const title = options.title ?? `E2E Record ${unique("r")}`;
  const files = options.files ?? [];
  const draft = await ok<{ id: string }>(
    await api.post(currentModel().apiBaseUrl, {
      data: {
        access: {
          record: options.access ?? "public",
          files: options.filesAccess ?? "public",
          ...(options.embargoUntil && {
            embargo: { active: true, until: options.embargoUntil, reason: "e2e" },
          }),
        },
        files: { enabled: files.length > 0 },
        metadata: {
          title,
          publication_date: new Date().toISOString().split("T")[0],
          resource_type: { id: options.resourceType ?? "dataset" },
          creators: [
            {
              person_or_org: {
                type: "personal",
                family_name: "Doe",
                given_name: "Jane",
              },
            },
          ],
        },
      },
    }),
    "create draft"
  );
  for (const file of files) await uploadFile(api, draft.id, file);

  if (options.publish === false) {
    return { id: draft.id, title };
  } else if (options.community) {
    // the owner/curator of a community with review_policy "open" gets the
    // submission accepted (and the record published) automatically
    const request = await seedSteps.submitToCommunity(api, draft.id, options.community);
    if (request.status !== "accepted") {
      // accepted by the community's curator, or its owner when it has none
      const reviewer = options.community.curator ?? api;
      await ok(
        await reviewer.post(`/api/requests/${request.id}/actions/accept`, { data: {} }),
        "accept submission"
      );
    }
  } else {
    await seedSteps.publish(api, draft.id);
  }
  return { id: draft.id, title, community: options.community };
}

/**
 * Create a community (owned by the API context's user) with three published image
 * records: an open one with a file, a metadata-only one and an embargoed one.
 * @param api API context of the owner.
 * @param options Who else is in the community, as in `createCommunity`.
 * @param options.curator The community's curator (see `createCommunity`).
 * @returns The community, once all three records are searchable.
 */
export async function createCommunityWithRecords(
  api: APIRequestContext,
  options: { curator?: APIRequestContext } = {}
): Promise<SeededCommunity> {
  const community = await createCommunity(api, {}, options);
  const image = { resourceType: "image", community };
  await Promise.all([
    createRecord(api, { ...image, files: ["Anon.jpg"] }),
    createRecord(api, image),
    createRecord(api, {
      ...image,
      files: ["Anon.jpg"],
      filesAccess: "restricted",
      embargoUntil: "2099-12-31",
    }),
  ]);
  await waitForCommunityRecords(api, community, 3);
  return community;
}

/**
 * Create and publish a new version of a metadata-only record.
 * @param api API context of the record owner.
 * @param record Published metadata-only record to version.
 * @returns The published new version (same title).
 */
export async function createNewVersion(
  api: APIRequestContext,
  record: SeededRecord
): Promise<SeededRecord> {
  const draft = await ok<{ id: string }>(
    await api.post(`${currentModel().apiBaseUrl}/${record.id}/versions`),
    "new version"
  );
  await seedSteps.publish(api, draft.id, record.community?.curator);
  return { ...record, id: draft.id };
}

/**
 * Create a draft and submit it for review to a community (the request stays open
 * if the community's review policy requires a review).
 * @param api API context of the submitter.
 * @param community Community to submit to.
 * @returns The draft record.
 */
export async function submitDraftForReview(
  api: APIRequestContext,
  community: SeededCommunity
): Promise<SeededRecord> {
  const draft = await createRecord(api, {
    title: `E2E Submission ${unique("s")}`,
    publish: false,
  });
  await seedSteps.submitToCommunity(api, draft.id, community);
  return draft;
}

/**
 * Invite a user to a community. The invitation stays open unless accepted.
 * @param ownerApi API context of a community owner/manager.
 * @param community Community to invite to.
 * @param inviteeApi API context of the invited user (used to look up its id).
 * @param role Community role id (see `communityRoles`).
 * @returns The id of the invitation request.
 */
export async function inviteMember(
  ownerApi: APIRequestContext,
  community: SeededCommunity,
  inviteeApi: APIRequestContext,
  role: string
): Promise<string> {
  const me = await ok<{ id: string | number }>(await inviteeApi.get("/api/me"), "me");
  await ok(
    await ownerApi.post(`/api/communities/${community.id}/invitations`, {
      data: { members: [{ type: "user", id: String(me.id) }], role, message: "e2e" },
    }),
    "invite"
  );
  let requestId = "";
  // invitations are found through the search index, so wait until it is there
  await expect
    .poll(
      async () => {
        const result = await ok<{ hits: { hits: { id: string }[] } }>(
          await inviteeApi.get("/api/requests", {
            params: { q: `topic.community:${community.id} AND is_open:true` },
          }),
          "find invitation"
        );
        requestId = result.hits.hits[0]?.id ?? "";
        return requestId;
      },
      { message: "invitation should be searchable" }
    )
    .not.toBe("");
  return requestId;
}

/**
 * Invite a user to a community and accept the invitation as that user.
 * @param ownerApi API context of a community owner/manager.
 * @param community Community to add the member to.
 * @param memberApi API context of the new member.
 * @param role Community role id (see `communityRoles`).
 */
export async function addMember(
  ownerApi: APIRequestContext,
  community: SeededCommunity,
  memberApi: APIRequestContext,
  role: string
): Promise<void> {
  const requestId = await inviteMember(ownerApi, community, memberApi, role);
  await ok(
    await memberApi.post(`/api/requests/${requestId}/actions/accept`, { data: {} }),
    "accept invitation"
  );
}

/**
 * Make a user a member of a community unless it already is one (for the shared
 * fixture communities, whose memberships stay between runs).
 * @param ownerApi API context that may invite to the community (e.g. the admin's).
 * @param community Community to add the member to.
 * @param memberApi API context of the member.
 * @param role Community role id (see `communityRoles`), used when adding.
 */
export async function ensureMember(
  ownerApi: APIRequestContext,
  community: SeededCommunity,
  memberApi: APIRequestContext,
  role: string
): Promise<void> {
  const mine = await ok<{ hits: { hits: { id: string }[] } }>(
    await memberApi.get("/api/user/communities", {
      params: { q: `id:${community.id}` },
    }),
    "my communities"
  );
  if (!mine.hits.hits.length) await addMember(ownerApi, community, memberApi, role);
}

/**
 * Wait until the community's record search returns the expected number of records.
 * @param api Any API context that can see the records.
 * @param community Community whose records are counted.
 * @param count Expected number of records.
 * @param options Search options.
 * @param options.allVersions Count all versions, not only the latest ones.
 */
export async function waitForCommunityRecords(
  api: APIRequestContext,
  community: SeededCommunity,
  count: number,
  { allVersions = false } = {}
): Promise<void> {
  await expect
    .poll(
      async () =>
        (
          await ok<{ hits: { total: number } }>(
            await api.get(
              `/api/communities/${community.id}/records?allversions=${allVersions}`
            ),
            "community records"
          )
        ).hits.total,
      { message: `community ${community.slug} should have ${count} records` }
    )
    .toBe(count);
}

/** Title of the read-only record loaded from the app_data fixtures (fixtures/records.yaml). */
export const FIXTURE_RECORD = "E2E fixture record: landing page";

/**
 * Delete a published record with a tombstone, as an administrator does (a plain
 * `DELETE` of the record only soft-deletes it, without a tombstone).
 * @param admin API context of an administrator.
 * @param id Id of the published record.
 * @param note Removal note shown on the tombstone.
 */
export async function deleteRecord(
  admin: APIRequestContext,
  id: string,
  note: string
): Promise<void> {
  await ok(
    await admin.delete(`${currentModel().apiBaseUrl}/${id}/delete`, {
      // "spam": a removal reason of InvenioRDM's default vocabulary
      data: { removal_reason: { id: "spam" }, note, is_visible: true },
    }),
    "delete record"
  );
}

/**
 * The word shared by the titles of the search tests' fixture records (and no other
 * record): an image, a dataset and an embargoed dataset (fixtures/records.yaml).
 */
export const FIXTURE_SEARCH_WORD = "e2esearch";

/** Number of fixture records with `FIXTURE_SEARCH_WORD` in the title. */
export const FIXTURE_SEARCH_RECORDS = 3;

/**
 * Find a published record by its exact title (e.g. records loaded from app_data fixtures).
 * @param api Any API context that can see the record.
 * @param title Exact title to search for.
 * @returns The id and title of the first match.
 */
export async function findRecordByTitle(
  api: APIRequestContext,
  title: string
): Promise<SeededRecord> {
  const result = await ok<{ hits: { hits: { id: string }[] } }>(
    await api.get(currentModel().apiBaseUrl, {
      params: { q: `metadata.title:"${title}"` },
    }),
    "search record"
  );
  const id = result.hits.hits[0]?.id;
  expect(
    id,
    `record "${title}" should exist - are the app_data fixtures loaded?`
  ).toBeTruthy();
  return { id, title };
}
