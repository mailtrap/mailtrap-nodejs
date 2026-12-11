import { PageTokenParams, Pagination } from "./common";

/**
 * One condition of a contact segment. The fields, operators and values the
 * API accepts are listed in the Contact Segments section of the API docs; an
 * invalid condition fails with `422`.
 */
export type ContactSegmentCondition = {
  /** The contact field to match, for example `email` or `fields.company`. */
  name: string;
  operator: string;
  /** Depends on the operator; `null` or left out for operators that take none. */
  value?: unknown;
};

/**
 * Groups of conditions. A contact matches the segment when it matches every
 * condition of at least one group.
 */
export type ContactSegmentConditions = ContactSegmentCondition[][];

export type ContactSegment = {
  id: number;
  name: string;
  conditions: ContactSegmentConditions;
  created_at: string;
  updated_at: string;
};

/** Contact counts of a segment, worked out when it is fetched. */
export type ContactSegmentStats = {
  /** Contacts that match the conditions, unsubscribed ones included. */
  contacts_count: number;
  /** Subscribed contacts that match the conditions. */
  subscribed_contacts_count: number;
};

export type ContactSegmentWithStats = ContactSegment & {
  stats: ContactSegmentStats;
};

export type ListContactSegmentsParams = PageTokenParams;

export type CreateContactSegmentParams = {
  /** Must be unique among the account's segments. */
  name: string;
  /** Left out, the segment is created without conditions. */
  conditions?: ContactSegmentConditions;
};

export type UpdateContactSegmentParams = {
  /** Must be unique among the account's segments. Left out, it stays as is. */
  name?: string;
  /**
   * Replaces all conditions. Left out, they stay as they are; `[]` removes
   * them.
   */
  conditions?: ContactSegmentConditions;
};

export type ListContactSegmentsResponse = {
  data: ContactSegment[];
  pagination: Pagination;
};

export type GetContactSegmentResponse = {
  data: ContactSegmentWithStats;
};

export type CreateContactSegmentResponse = {
  data: ContactSegment;
};

export type UpdateContactSegmentResponse = {
  data: ContactSegment;
};

/** Delete returns `204 No Content` – there is no response body. */
export type DeleteContactSegmentResponse = void;
