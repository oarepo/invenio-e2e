import type { FileObject } from "../types";

/** An error the deposit form is expected to show after saving. */
export interface ExpectedError {
  /** the whole message (string) or a pattern */
  message: string | RegExp;
  /** form field the error belongs to, e.g. "metadata.title" */
  field?: string;
}

/**
 * Value of a simple field (`DepositPage.fillField`): the text of an input, the label of a
 * dropdown's option, or the labels of a multiple dropdown's options.
 */
export type FieldValue = string | string[];

export interface Creator {
  givenName: string;
  familyName: string;
  /** affiliation names as offered by the affiliations vocabulary */
  affiliations?: string[];
}

export interface Contributor extends Creator {
  /** role label (contributors roles vocabulary), e.g. "Editor" */
  role: string;
}

/** An additional date: the date and the label of its type, e.g. "Collected". */
export interface DateEntry {
  date: string;
  type: string;
}

/**
 * An additional title or description: its text, the label of its type (e.g. "Translated
 * title", "Methods") and optionally the label of its language (e.g. "English").
 */
export interface AdditionalText {
  text: string;
  type: string;
  language?: string;
}

/** An identifier and the label of its scheme, e.g. "URL". */
export interface Identifier {
  identifier: string;
  scheme: string;
}

/** A related work: an identifier and the label of its relation, e.g. "Cites". */
export interface RelatedIdentifier extends Identifier {
  relationType: string;
}

/** Custom funding: a funder (name in the funders vocabulary) and an optional award. */
export interface Funding {
  funder: string;
  awardNumber?: string;
  awardTitle?: string;
}

/**
 * Content of a deposit form: the part the library's tests set themselves. The rest depends
 * on the model's metadata schema, e.g. `RdmRecordForm`; the model's deposit and preview
 * pages read the data as their own type. ponytail: a cast, not type-safe; the model pairs
 * its `depositionData` with its `pages`, a mismatch shows as wrong fields on the first run.
 */
export interface RecordForm {
  title?: string;
  /** names in the test data folder (`UploadFiles/…`) or in-memory files */
  files?: (string | FileObject)[];
  /** errors expected after saving (`DepositPage.fillAndSave`); none by default */
  errors?: ExpectedError[];
}

/**
 * InvenioRDM's deposit form, read by `DepositPage` and `PreviewPage`: `fill` fills only the
 * given fields, in this order; `verify` checks them on the preview.
 */
export interface RdmRecordForm extends RecordForm {
  /** resource type id (vocabulary), e.g. "dataset" */
  resourceType?: string;
  additionalTitles?: AdditionalText[];
  creators?: Creator[];
  description?: string;
  additionalDescriptions?: AdditionalText[];
  contributors?: Contributor[];
  publisher?: string;
  version?: string;
  /** language labels, e.g. "English" */
  languages?: string[];
  /** free keywords */
  subjects?: string[];
  /** titles of standard licenses (licenses vocabulary) */
  licenses?: string[];
  copyright?: string;
  dates?: DateEntry[];
  /** alternate identifiers */
  identifiers?: Identifier[];
  funding?: Funding[];
  /** related works */
  relatedIdentifiers?: RelatedIdentifier[];
  references?: string[];
  metadataOnly?: boolean;
}

const jane: Creator = { givenName: "Jane", familyName: "Doe" };
const john: Creator = { givenName: "John", familyName: "Doe" };

export const defaultDepositionData = {
  // the required fields only; tests add files, access etc. themselves
  minimalRecord: {
    title: "E2E record",
    resourceType: "dataset",
    creators: [jane],
  },
  metadataOnlyRecord: {
    title: "My metadata only record {order}",
    resourceType: "dataset",
    creators: [jane],
    metadataOnly: true,
  },
  recordWithFile: {
    title: "My record with file",
    resourceType: "dataset",
    creators: [jane, john],
    metadataOnly: false,
    files: ["Anon.jpg"],
  },
  // the optional metadata fields of the form; a repository leaves out the ones its form
  // does not have
  fullRecord: {
    title: "E2E record with all metadata fields",
    resourceType: "dataset",
    additionalTitles: [
      { text: "E2E translated title", type: "Translated title", language: "English" },
    ],
    creators: [
      { ...jane, affiliations: ["European Organization for Nuclear Research"] },
    ],
    description: "E2E description of the record.",
    additionalDescriptions: [
      { text: "E2E methods of the record.", type: "Methods", language: "English" },
    ],
    contributors: [{ ...john, role: "Editor" }],
    publisher: "E2E publisher",
    version: "v1.2.3",
    languages: ["English"],
    subjects: ["e2ekeyword"],
    licenses: ["Creative Commons Attribution Share Alike 4.0 International"],
    copyright: "E2E copyright holder",
    dates: [{ date: "2024-05-01", type: "Collected" }],
    identifiers: [{ identifier: "https://example.org/e2e-alternate", scheme: "URL" }],
    funding: [
      {
        funder: "European Commission",
        awardNumber: "E2E-123",
        awardTitle: "E2E award",
      },
    ],
    relatedIdentifiers: [
      {
        identifier: "https://example.org/e2e-related",
        scheme: "URL",
        relationType: "Cites",
      },
    ],
    references: ["E2E reference, 2024."],
    metadataOnly: true,
  },
  emptyRecord: {
    errors: [
      // TODO: handle localization
      { field: "metadata.resource_type", message: "Missing data for required field." },
      { field: "metadata.title", message: "Missing data for required field." },
      { field: "metadata.creators", message: "Missing data for required field." },
    ],
  },
} satisfies Record<string, RdmRecordForm>;

export type DepositionData = Record<keyof typeof defaultDepositionData, RecordForm>;
