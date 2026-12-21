export type SubscriptionTopicStatus = "subscribed" | "unsubscribed";

/** A contact's status for one subscription topic on one domain. */
export interface ContactSubscriptionTopic {
  /** ID of the topic, as returned by `client.subscriptionTopics`. */
  subscription_topic_id: number;
  /** ID of the domain, as returned by `client.domains`. */
  domain_id: number;
  status: SubscriptionTopicStatus;
}

export interface Contact {
  id: string;
  email: string;
  created_at: number;
  updated_at: number;
  list_ids: number[];
  status: "subscribed" | "unsubscribed";
  fields: Record<string, string | number | boolean>;
  /**
   * One entry per topic and domain. Absent on an account without
   * subscription topics; `null` when they couldn't be read, so retry later.
   */
  subscription_topics?: ContactSubscriptionTopic[] | null;
}

export interface ContactData {
  email: string;
  fields?: Record<string, string | number | boolean>;
  list_ids?: number[];
  unsubscribed?: boolean;
  /**
   * Topic and domain pairs to set; the pairs left out keep their status. The
   * request fails with `422` on an account without subscription topics.
   */
  subscription_topics?: ContactSubscriptionTopic[];
}

export interface ContactUpdateData extends ContactData {
  list_ids_included?: number[];
  list_ids_excluded?: number[];
}

export interface ContactResponse {
  data: Contact;
}

/** Filters and pagination of `contacts.getList`. Only the ones given are sent. */
export interface ListContactsParams {
  /** Return only contacts in this list, as returned by `client.contactLists`. */
  list_id?: number;
  /**
   * Return only contacts that match this segment, as returned by
   * `client.contactSegments`. Unsubscribed contacts are included.
   */
  segment_id?: number;
  status?: "subscribed" | "unsubscribed";
  /** Return only contacts whose email contains this value (case-insensitive). */
  email?: string;
  /** Number of contacts per page. Maximum 50, defaults to 25. */
  per_page?: number;
  /**
   * Cursor of the page to get. Accepts `pagination.next_token` as is; leave
   * it out, or pass `null`, for the first page.
   */
  token?: string | null;
}

/** Cursor pagination metadata returned with the contacts list. */
export interface ContactsPagination {
  /** The cursor of the current page, or `null` on the first page. */
  token: string | null;
  /** Always `null`: the cursor can't go backwards. */
  prev_token: string | null;
  /**
   * Cursor of the next page, or `null` when a page comes back with fewer
   * contacts than `per_page`. A full page always gets a cursor, so the page
   * after it can be empty.
   */
  next_token: string | null;
  first_url: string;
  /** Always `null`: the cursor can't go backwards. */
  prev_url: string | null;
  current_url: string;
  next_url: string | null;
}

export interface ListContactsResponse {
  /** The list leaves out `subscription_topics`; `contacts.get` returns them. */
  data: Omit<Contact, "subscription_topics">[];
  pagination: ContactsPagination;
}
