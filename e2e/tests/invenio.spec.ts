import {
  administrationPageTests,
  communityFiltersTests,
  communityMemberVisibilityTests,
  communityMembersTests,
  communityRequestsTests,
  communityRolesTests,
  communitySettingsTests,
  depositionTests,
  homepageTests,
  loginTests,
  newCommunityTests,
  recordAccessTests,
  recordLandingExtrasTests,
  recordLandingPageTests,
  recordsCrudTests,
} from "@inveniosoftware/invenio-e2e";

// use the local fixture so that overrides in ../fixtures and ../locators apply
import { test } from "../fixtures";

homepageTests(test);
loginTests(test);
depositionTests(test);
newCommunityTests(test);
recordLandingPageTests(test);
administrationPageTests(test);
communityMembersTests(test);
communityRolesTests(test);
recordsCrudTests(test);
recordLandingExtrasTests(test);
communityRequestsTests(test);
communitySettingsTests(test);
communityMemberVisibilityTests(test);
communityFiltersTests(test);
recordAccessTests(test);
