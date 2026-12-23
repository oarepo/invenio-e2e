/** A community role of the repository, for the Roles suite. */
export interface CommunityRole {
  /** Role id, as the API and the invite dialog use it. */
  id: string;
  /** Whether a member with this role sees the Edit button of a community record. */
  canEdit: boolean;
  /** Whether a member with this role may read the community's restricted records. */
  canReadRestricted: boolean;
}

/**
 * The community role ids the tests use, by purpose. The defaults are InvenioRDM's;
 * a repository with other roles overrides them in its e2e project before the tests
 * are defined (the Roles suite creates a test per role):
 * `Object.assign(communityRoles, { submitter: "submitter", all: [...] })`.
 *
 * The role ids are not the test accounts: `apiAs("curator")` is the worker's curator
 * user, `communityRoles.curator` the role it gets in a community.
 */
export const communityRoles = {
  /** Owns the community (its creator). */
  owner: "owner",
  /** Reviews and accepts the community's requests (submissions, publishing). */
  curator: "curator",
  /** A member who may submit records to the community (RDM: any member). */
  submitter: "reader",
  /** A member who may only read. */
  reader: "reader",
  /** Every community role of the repository. */
  all: [
    { id: "reader", canEdit: false, canReadRestricted: true },
    { id: "curator", canEdit: true, canReadRestricted: true },
    { id: "manager", canEdit: true, canReadRestricted: true },
    { id: "owner", canEdit: true, canReadRestricted: true },
  ] as CommunityRole[],
};
