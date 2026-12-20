export interface CommunityDataRecord {
  name: string;
  identifier: string;
}

/**
 * Read-only communities loaded from the app_data fixtures (fixtures/communities.yaml).
 */
export const defaultCommunityData = {
  public: { name: "E2E Public Community", identifier: "e2e-public" },
  restricted: { name: "E2E Restricted Community", identifier: "e2e-restricted" },
  review: { name: "E2E Review Community", identifier: "e2e-review" },
} satisfies Record<string, CommunityDataRecord>;

export type CommunityData = typeof defaultCommunityData;
