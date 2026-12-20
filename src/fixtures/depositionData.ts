import type { FileObject } from "../types";

/** An error the deposit form is expected to show after saving. */
export interface ExpectedError {
  /** the whole message (string) or a pattern */
  message: string | RegExp;
  /** form field the error belongs to, e.g. "metadata.title" */
  field?: string;
}

export interface Creator {
  givenName: string;
  familyName: string;
}

/**
 * Content of the deposit form. `DepositPage.fill` fills only the given fields,
 * in this order; `PreviewPage.verify` checks them on the preview.
 */
export interface RecordForm {
  title?: string;
  /** label in the resource type dropdown, e.g. "Dataset" */
  resourceType?: string;
  creators?: Creator[];
  metadataOnly?: boolean;
  /** names in the test data folder (`UploadFiles/…`) or in-memory files */
  files?: (string | FileObject)[];
  /** errors expected after saving (`DepositPage.fillAndSave`); none by default */
  errors?: ExpectedError[];
}

const jane: Creator = { givenName: "Jane", familyName: "Doe" };
const john: Creator = { givenName: "John", familyName: "Doe" };

export const defaultDepositionData = {
  // the required fields only; tests add files, access etc. themselves
  minimalRecord: {
    title: "E2E record",
    resourceType: "Dataset",
    creators: [jane],
  },
  metadataOnlyRecord: {
    title: "My metadata only record {order}",
    resourceType: "Dataset",
    creators: [jane],
    metadataOnly: true,
  },
  recordWithFile: {
    title: "My record with file",
    resourceType: "Dataset",
    creators: [jane, john],
    metadataOnly: false,
    files: ["Anon.jpg"],
  },
  emptyRecord: {
    errors: [
      // TODO: handle localization
      { field: "metadata.resource_type", message: "Missing data for required field." },
      { field: "metadata.title", message: "Missing data for required field." },
      { field: "metadata.creators", message: "Missing data for required field." },
    ],
  },
} satisfies Record<string, RecordForm>;

export type DepositionData = Record<keyof typeof defaultDepositionData, RecordForm>;
