import { AxiosInstance } from "axios";

import CONFIG from "../../../config";
import {
  CreateContactSegmentParams,
  CreateContactSegmentResponse,
  DeleteContactSegmentResponse,
  GetContactSegmentResponse,
  ListContactSegmentsParams,
  ListContactSegmentsResponse,
  UpdateContactSegmentParams,
  UpdateContactSegmentResponse,
} from "../../../types/api/contact-segments";

const { CLIENT_SETTINGS } = CONFIG;
const { GENERAL_ENDPOINT } = CLIENT_SETTINGS;

export default class ContactSegmentsApi {
  private client: AxiosInstance;

  private contactSegmentsURL: string;

  constructor(client: AxiosInstance, accountId: number) {
    this.client = client;
    this.contactSegmentsURL = `${GENERAL_ENDPOINT}/api/accounts/${accountId}/contacts/segments`;
  }

  /**
   * Lists the account's contact segments, oldest first, without contact
   * counts. The result is wrapped in a `{ data, pagination }` envelope;
   * pagination is page-token based.
   */
  public async getList(params?: ListContactSegmentsParams) {
    const query = {
      ...(params?.per_page != null && { per_page: params.per_page }),
      ...(params?.token != null && { token: params.token }),
    };

    return this.client.get<
      ListContactSegmentsResponse,
      ListContactSegmentsResponse
    >(this.contactSegmentsURL, { params: query });
  }

  /**
   * Get a contact segment by `segmentId`, with its contact counts in `stats`.
   */
  public async get(segmentId: number) {
    const url = `${this.contactSegmentsURL}/${segmentId}`;

    return this.client.get<
      GetContactSegmentResponse,
      GetContactSegmentResponse
    >(url);
  }

  /**
   * Creates a contact segment. Invalid conditions fail with `422` and nothing
   * is saved.
   */
  public async create(params: CreateContactSegmentParams) {
    const data = {
      name: params.name,
      ...(params.conditions !== undefined && { conditions: params.conditions }),
    };

    return this.client.post<
      CreateContactSegmentResponse,
      CreateContactSegmentResponse
    >(this.contactSegmentsURL, data);
  }

  /**
   * Updates a contact segment by `segmentId`. Only the keys given are sent: a
   * key left out keeps its value, and `conditions: []` removes all conditions.
   */
  public async update(segmentId: number, params: UpdateContactSegmentParams) {
    const url = `${this.contactSegmentsURL}/${segmentId}`;
    const data = {
      ...(params.name !== undefined && { name: params.name }),
      ...(params.conditions !== undefined && { conditions: params.conditions }),
    };

    return this.client.patch<
      UpdateContactSegmentResponse,
      UpdateContactSegmentResponse
    >(url, data);
  }

  /**
   * Deletes a contact segment by `segmentId`. Fails with `422` while a
   * campaign that uses the segment is scheduled or sending.
   */
  public async delete(segmentId: number) {
    const url = `${this.contactSegmentsURL}/${segmentId}`;

    return this.client.delete<
      DeleteContactSegmentResponse,
      DeleteContactSegmentResponse
    >(url);
  }
}
