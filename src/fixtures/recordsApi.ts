import crypto from "crypto";
import { readFileSync } from "fs";
import { Readable } from "node:stream";
import { ReadableStream } from "node:stream/web";

import { APIRequestContext, expect } from "@playwright/test";

import { appConfig } from "../config";
import type { RecordsApiDataRecord } from "./api";
import { currentModel } from "./model";

/**
 * Records REST API steps that check the responses as they go: create a draft,
 * upload files (local, fetch or multipart transfer), publish. For writing API tests;
 * to only prepare data for a test, use the `seed.ts` helpers (`createRecord`, …).
 * Each step takes the API context of the user who performs it (`api` / `apiAs`
 * fixtures). See https://inveniordm.docs.cern.ch/reference/rest_api_drafts_records/
 */

/** A file to upload: `path` is a local file, or a URL for the fetch transfer. */
export type UploadFile = { key: string; path: string; mimetype: string };

/** A draft or record as returned by the API (only the fields the steps use). */
export type ApiRecord = {
  id: string;
  links: { publish: string; self: string; files: string; [key: string]: string };
  metadata: Record<string, unknown>;
  created: string;
  updated: string;
  [key: string]: unknown;
};

type UploadEntry = {
  key: string;
  status: string;
  transfer?: { type: string; parts?: number };
  links: {
    content?: string;
    self: string;
    commit: string;
    parts?: Array<{ part: number; url: string }>;
  };
};

type StartUploadResponse = { entries: UploadEntry[] };

/** An entry of a record's file list. */
export type RecordFileEntry = {
  key: string;
  checksum: string;
  mimetype: string;
  size: number;
  status: string;
  [key: string]: unknown;
};

/** A record's file list (`links.files`). */
export type RecordFilesList = {
  enabled: boolean;
  entries: RecordFileEntry[];
  [key: string]: unknown;
};

/**
 * Matchers for the fields of a record created from `payload` (the API adds
 * `name` to personal creators, and more fields to the nested objects).
 * @param payload The data the record was created or updated with.
 * @returns Fields for `expect.objectContaining`.
 */
export function recordMatchers(payload: RecordsApiDataRecord): Record<string, unknown> {
  return {
    created: expect.any(String),
    updated: expect.any(String),
    access: expect.objectContaining(payload.access),
    files: expect.objectContaining(payload.files),
    metadata: expect.objectContaining({
      ...payload.metadata,
      creators: payload.metadata.creators.map(({ person_or_org: p }) =>
        p.type === "personal"
          ? { person_or_org: { ...p, name: `${p.family_name}, ${p.given_name}` } }
          : { person_or_org: p }
      ),
      resource_type: expect.objectContaining(payload.metadata.resource_type),
    }),
  };
}

/**
 * Create a draft and check that it matches `payload`.
 * @param api API context of the owner.
 * @param payload The record data.
 * @param recordsApiPath The records endpoint.
 * @returns The created draft.
 */
export async function createDraft(
  api: APIRequestContext,
  payload: RecordsApiDataRecord,
  recordsApiPath = currentModel().apiBaseUrl
): Promise<ApiRecord> {
  const response = await api.post(recordsApiPath, { data: payload });
  expect(response.status()).toBe(201);
  const draft = (await response.json()) as ApiRecord;
  expect(draft, "should not have any errors").not.toHaveProperty("errors");
  expect(draft, "should be a draft and match the expected structure").toEqual(
    expect.objectContaining({
      id: expect.any(String),
      status: "draft",
      is_published: false,
      is_draft: true,
      ...recordMatchers(payload),
      ...(payload.files.enabled && {
        links: expect.objectContaining({ files: expect.any(String) }),
      }),
    })
  );
  return draft;
}

/**
 * Publish a draft, check the published record and that reading it returns the same.
 * @param api API context of the owner.
 * @param draft The draft to publish.
 * @param payload The data the draft was created or last updated with.
 * @returns The published record.
 */
export async function publishAndVerify(
  api: APIRequestContext,
  draft: ApiRecord,
  payload: RecordsApiDataRecord
): Promise<ApiRecord> {
  const published = {
    id: draft.id,
    status: "published",
    is_published: true,
    is_draft: false,
    ...recordMatchers(payload),
  };
  const publishResponse = await api.post(draft.links.publish);
  expect(publishResponse.status()).toBe(202);
  const record = (await publishResponse.json()) as ApiRecord;
  expect(record, "should not have any errors").not.toHaveProperty("errors");
  expect(record, "should be published and match the expected structure").toEqual(
    expect.objectContaining(published)
  );

  const readResponse = await api.get(record.links.self);
  expect(readResponse.status()).toBe(200);
  const read = (await readResponse.json()) as ApiRecord;
  expect(read, "should return again the published record").toEqual(
    expect.objectContaining({
      ...published,
      created: record.created,
      updated: record.updated,
    })
  );
  return read;
}

/**
 * Upload a local file to a draft (start, upload content, commit) and check its checksum
 * (see https://inveniordm.docs.cern.ch/reference/file_transfer/).
 * @param api API context of the owner.
 * @param draft A draft with files enabled.
 * @param file The file to upload.
 */
export async function uploadFileLocal(
  api: APIRequestContext,
  draft: ApiRecord,
  file: UploadFile
): Promise<void> {
  const startResponse = await api.post(draft.links.files, {
    data: [{ key: file.key }],
  });
  expect(startResponse.status()).toBe(201);
  const start = (await startResponse.json()) as StartUploadResponse;
  expect(start, "should be pending and have links section").toEqual(
    expect.objectContaining({
      entries: expect.arrayContaining([
        expect.objectContaining({
          key: file.key,
          status: "pending",
          links: expect.objectContaining({
            content: expect.any(String),
            self: expect.any(String),
            commit: expect.any(String),
          }),
        }),
      ]),
    })
  );

  const content = readFileSync(file.path);
  const entry = start.entries[0];
  expect(entry.links.content, `content link of ${file.key}`).toBeDefined();
  const uploadResponse = await api.put(entry.links.content!, {
    headers: { "Content-Type": "application/octet-stream" },
    data: content,
  });
  expect(uploadResponse.status()).toBe(200);

  const commitResponse = await api.post(entry.links.commit);
  expect(commitResponse.status()).toBe(200);
  const checksum = crypto.createHash("md5").update(content).digest("hex");
  expect(
    await commitResponse.json(),
    "should be completed and have valid checksum after commit"
  ).toEqual(
    expect.objectContaining({
      key: file.key,
      status: "completed",
      mimetype: file.mimetype,
      size: expect.any(Number),
      checksum: `md5:${checksum}`,
    })
  );
}

/**
 * Let the server fetch a file from a URL into a draft, wait for it, commit it and
 * check its checksum. By default only super-users may use the fetch transfer, and
 * the URL's domain must be in `RECORDS_RESOURCES_FILES_ALLOWED_DOMAINS`
 * (https://inveniordm.docs.cern.ch/reference/file_transfer/#security).
 * @param api API context of a super-user.
 * @param draft A draft with files enabled.
 * @param file The file; `path` is its URL.
 */
export async function uploadFileFetch(
  api: APIRequestContext,
  draft: ApiRecord,
  file: UploadFile
): Promise<void> {
  const startResponse = await api.post(draft.links.files, {
    data: [{ key: file.key, transfer: { type: "F", url: file.path } }],
  });
  expect(startResponse.status()).toBe(201);
  const start = (await startResponse.json()) as StartUploadResponse;
  expect(start, `file ${file.key} should be pending with fetch method`).toEqual(
    expect.objectContaining({
      entries: expect.arrayContaining([
        expect.objectContaining({
          key: file.key,
          status: expect.stringMatching(/pending|completed/), // may be done already
          transfer: { type: "F" },
          links: expect.objectContaining({
            content: expect.any(String),
            self: expect.any(String),
            commit: expect.any(String),
          }),
        }),
      ]),
    })
  );

  const entry = start.entries.find((e) => e.key === file.key)!;
  if (entry.status !== "completed") {
    await expect
      .poll(
        async () => {
          const response = await api.get(entry.links.self);
          return response.ok() && ((await response.json()) as UploadEntry).status;
        },
        {
          message: `file transfer of ${file.key} should be completed`,
          intervals: [1000, 3000, 6000, 15000],
        }
      )
      .toBe("completed");
  }

  const commitResponse = await api.post(entry.links.commit);
  expect(commitResponse.status()).toBe(200);

  // the server downloaded the file: download it too, for the checksum
  const remote = await fetch(file.path);
  const hash = crypto.createHash("md5");
  for await (const chunk of Readable.fromWeb(remote.body as ReadableStream)) {
    hash.update(chunk as Buffer);
  }
  expect(
    await commitResponse.json(),
    `commit of ${file.key} should be completed with valid checksum`
  ).toEqual(
    expect.objectContaining({
      key: file.key,
      status: "completed",
      transfer: { type: "L" },
      mimetype: file.mimetype,
      size: expect.any(Number),
      checksum: `md5:${hash.digest("hex")}`,
    })
  );
}

/**
 * Upload a file to a draft in parts (multipart transfer) and commit it. Parts are
 * `appConfig.s3DefaultBlockSize` long, the last one takes the rest.
 * @param api API context of the owner.
 * @param draft A draft with files enabled.
 * @param file The file (its `path` is read unless `content` is given).
 * @param parts Number of parts.
 * @param content The file content, e.g. generated in the test.
 */
export async function uploadFileMultipart(
  api: APIRequestContext,
  draft: ApiRecord,
  file: UploadFile,
  parts: number,
  content: Buffer = readFileSync(file.path)
): Promise<void> {
  // part_size: without it the server stores the checksum as "multipart:<etag>-None" and
  // its task that computes the md5 checksum fails
  const size = appConfig.s3DefaultBlockSize;
  const transfer = { type: "M", parts, part_size: size };
  const startResponse = await api.post(draft.links.files, {
    data: [{ key: file.key, size: content.length, transfer }],
  });
  expect(startResponse.status()).toBe(201);
  const start = (await startResponse.json()) as StartUploadResponse;
  expect(start, `file ${file.key} should be pending with multipart method`).toEqual(
    expect.objectContaining({
      entries: expect.arrayContaining([
        expect.objectContaining({
          key: file.key,
          status: "pending",
          transfer,
          links: expect.objectContaining({
            parts: expect.arrayContaining([
              expect.objectContaining({
                part: expect.any(Number),
                url: expect.any(String),
              }),
            ]),
            self: expect.any(String),
            commit: expect.any(String),
          }),
        }),
      ]),
    })
  );

  const entry = start.entries.find((e) => e.key === file.key);
  expect(entry, `expected upload entry for ${file.key}`).toBeDefined();
  const partLinks = entry!.links.parts ?? [];
  expect(partLinks.length, `should have ${parts} parts as specified`).toBe(parts);

  const responses = await Promise.all(
    partLinks.map((part, i) =>
      api.put(part.url, {
        headers: { "Content-Type": "application/octet-stream" },
        data: content.subarray(
          i * size,
          i === partLinks.length - 1 ? content.length : (i + 1) * size
        ),
      })
    )
  );
  responses.forEach((r, i) =>
    expect(r.status(), `upload of part ${i + 1} should be successful`).toBe(200)
  );

  const commitResponse = await api.post(entry!.links.commit);
  expect(commitResponse.status()).toBe(200);
  expect(
    await commitResponse.json(),
    `commit of ${file.key} should be completed`
  ).toEqual(
    expect.objectContaining({
      key: file.key,
      status: "completed",
      transfer: { type: "L" },
      mimetype: file.mimetype,
      size: content.length,
    })
  );
}
