import axios from "axios";
import AxiosMockAdapter from "axios-mock-adapter";

import ContactSegmentsApi from "../../../../lib/api/resources/ContactSegments";
import handleSendingError from "../../../../lib/axios-logger";
import MailtrapError from "../../../../lib/MailtrapError";
import {
  ContactSegment,
  ContactSegmentConditions,
  GetContactSegmentResponse,
  ListContactSegmentsResponse,
} from "../../../../types/api/contact-segments";

import CONFIG from "../../../../config";

const { CLIENT_SETTINGS } = CONFIG;
const { GENERAL_ENDPOINT } = CLIENT_SETTINGS;

describe("lib/api/resources/ContactSegments: ", () => {
  let mock: AxiosMockAdapter;
  const accountId = 100;
  const contactSegmentsAPI = new ContactSegmentsApi(axios, accountId);
  const endpoint = `${GENERAL_ENDPOINT}/api/accounts/${accountId}/contacts/segments`;

  const conditions: ContactSegmentConditions = [
    [
      { name: "fields.company", operator: "ci_contain", value: "acme" },
      { name: "email", operator: "ends_with", value: "@acme.com" },
    ],
    [
      {
        name: "contact_events",
        operator: "nested_contain",
        value: [
          { name: "event_type", operator: "equal", value: "open" },
          { name: "campaign_id", operator: "optional_equal", value: null },
          { name: "created_at", operator: "within_last_day", value: 30 },
        ],
      },
    ],
  ];

  const segment: ContactSegment = {
    id: 12,
    name: "Engaged Acme customers",
    conditions,
    created_at: "2026-11-20T10:15:30.123Z",
    updated_at: "2026-11-21T08:02:11.456Z",
  };

  const emptySegment: ContactSegment = {
    id: 13,
    name: "Spring sale audience",
    conditions: [],
    created_at: "2026-11-21T09:40:05.789Z",
    updated_at: "2026-11-21T09:40:05.789Z",
  };

  describe("class ContactSegmentsApi(): ", () => {
    describe("init: ", () => {
      it("initializes with all necessary params.", () => {
        expect(contactSegmentsAPI).toHaveProperty("getList");
        expect(contactSegmentsAPI).toHaveProperty("get");
        expect(contactSegmentsAPI).toHaveProperty("create");
        expect(contactSegmentsAPI).toHaveProperty("update");
        expect(contactSegmentsAPI).toHaveProperty("delete");
      });
    });
  });

  beforeAll(() => {
    /**
     * Init Axios interceptors for handling response.data, errors.
     */
    axios.interceptors.response.use(
      (response) => response.data,
      handleSendingError
    );
    mock = new AxiosMockAdapter(axios);
  });

  afterEach(() => {
    mock.reset();
  });

  describe("getList(): ", () => {
    const listResponse: ListContactSegmentsResponse = {
      data: [segment, emptySegment],
      pagination: {
        token: 1,
        prev_token: null,
        next_token: 2,
        first_url: `${endpoint}?per_page=2&token=1`,
        prev_url: null,
        current_url: `${endpoint}?per_page=2&token=1`,
        next_url: `${endpoint}?per_page=2&token=2`,
      },
    };

    it("gets a page of segments wrapped in a data/pagination envelope.", async () => {
      expect.assertions(3);

      mock.onGet(endpoint).reply(200, listResponse);
      const result = await contactSegmentsAPI.getList();

      expect(mock.history.get[0].url).toEqual(endpoint);
      expect(mock.history.get[0].params).toEqual({});
      expect(result).toEqual(listResponse);
    });

    it("serializes per_page and token as query params.", async () => {
      const params = { per_page: 2, token: 2 };

      expect.assertions(2);

      mock.onGet(endpoint, { params }).reply(200, listResponse);
      const result = await contactSegmentsAPI.getList(params);

      expect(mock.history.get[0].params).toEqual(params);
      expect(result).toEqual(listResponse);
    });

    it("omits a null token, so pagination.next_token can be passed as is.", async () => {
      expect.assertions(1);

      mock.onGet(endpoint).reply(200, listResponse);
      await contactSegmentsAPI.getList({ per_page: 2, token: null });

      expect(mock.history.get[0].params).toEqual({ per_page: 2 });
    });

    it("fails with error.", async () => {
      const expectedErrorMessage = "Incorrect API token";

      expect.assertions(2);

      mock.onGet(endpoint).reply(401, { error: expectedErrorMessage });

      try {
        await contactSegmentsAPI.getList();
      } catch (error) {
        expect(error).toBeInstanceOf(MailtrapError);
        if (error instanceof MailtrapError) {
          expect(error.message).toEqual(expectedErrorMessage);
        }
      }
    });
  });

  describe("get(): ", () => {
    const getEndpoint = `${endpoint}/${segment.id}`;

    it("gets a segment by ID with its stats.", async () => {
      const responseData: GetContactSegmentResponse = {
        data: {
          ...segment,
          stats: { contacts_count: 340, subscribed_contacts_count: 310 },
        },
      };

      expect.assertions(3);

      mock.onGet(getEndpoint).reply(200, responseData);
      const result = await contactSegmentsAPI.get(segment.id);

      expect(mock.history.get[0].url).toEqual(getEndpoint);
      expect(result).toEqual(responseData);
      expect(result.data.stats.subscribed_contacts_count).toEqual(310);
    });

    it("fails with error.", async () => {
      const expectedErrorMessage = "Not Found";

      expect.assertions(2);

      mock.onGet(getEndpoint).reply(404, { error: expectedErrorMessage });

      try {
        await contactSegmentsAPI.get(segment.id);
      } catch (error) {
        expect(error).toBeInstanceOf(MailtrapError);
        if (error instanceof MailtrapError) {
          expect(error.message).toEqual(expectedErrorMessage);
        }
      }
    });
  });

  describe("create(): ", () => {
    it("creates a segment from a flat name and conditions body.", async () => {
      const body = { name: segment.name, conditions };
      const responseData = { data: segment };

      expect.assertions(3);

      mock.onPost(endpoint, body).reply(201, responseData);
      const result = await contactSegmentsAPI.create(body);

      expect(mock.history.post[0].url).toEqual(endpoint);
      expect(JSON.parse(mock.history.post[0].data)).toEqual(body);
      expect(result).toEqual(responseData);
    });

    it("leaves conditions out of the body when they are not given.", async () => {
      const responseData = { data: emptySegment };

      expect.assertions(1);

      mock.onPost(endpoint).reply(201, responseData);
      await contactSegmentsAPI.create({ name: emptySegment.name });

      expect(JSON.parse(mock.history.post[0].data)).toEqual({
        name: emptySegment.name,
      });
    });

    it("fails with the field errors of an invalid condition.", async () => {
      expect.assertions(2);

      mock.onPost(endpoint).reply(422, {
        errors: {
          conditions: [
            "group 1, condition 2: operator is not allowed for this field",
          ],
        },
      });

      try {
        await contactSegmentsAPI.create({ name: segment.name, conditions });
      } catch (error) {
        expect(error).toBeInstanceOf(MailtrapError);
        if (error instanceof MailtrapError) {
          expect(error.message).toEqual(
            "conditions: group 1, condition 2: operator is not allowed for this field"
          );
        }
      }
    });

    it("fails with error.", async () => {
      const expectedErrorMessage = "has already been taken";

      expect.assertions(2);

      mock
        .onPost(endpoint)
        .reply(422, { errors: { name: [expectedErrorMessage] } });

      try {
        await contactSegmentsAPI.create({ name: segment.name });
      } catch (error) {
        expect(error).toBeInstanceOf(MailtrapError);
        if (error instanceof MailtrapError) {
          expect(error.message).toEqual(expectedErrorMessage);
        }
      }
    });
  });

  describe("update(): ", () => {
    const updateEndpoint = `${endpoint}/${segment.id}`;

    it("sends only the name, leaving the conditions out.", async () => {
      const responseData = { data: { ...segment, name: "Acme customers" } };

      expect.assertions(3);

      mock.onPatch(updateEndpoint).reply(200, responseData);
      const result = await contactSegmentsAPI.update(segment.id, {
        name: "Acme customers",
      });

      expect(mock.history.patch[0].url).toEqual(updateEndpoint);
      expect(JSON.parse(mock.history.patch[0].data)).toEqual({
        name: "Acme customers",
      });
      expect(result).toEqual(responseData);
    });

    it("sends empty conditions to remove them.", async () => {
      const responseData = { data: { ...segment, conditions: [] } };

      expect.assertions(2);

      mock.onPatch(updateEndpoint).reply(200, responseData);
      const result = await contactSegmentsAPI.update(segment.id, {
        conditions: [],
      });

      expect(JSON.parse(mock.history.patch[0].data)).toEqual({
        conditions: [],
      });
      expect(result).toEqual(responseData);
    });

    it("sends both the name and the conditions.", async () => {
      const body = {
        name: "Acme list members",
        conditions: [[{ name: "list_ids", operator: "equal", value: [3229] }]],
      };
      const responseData = { data: { ...segment, ...body } };

      expect.assertions(2);

      mock.onPatch(updateEndpoint, body).reply(200, responseData);
      const result = await contactSegmentsAPI.update(segment.id, body);

      expect(JSON.parse(mock.history.patch[0].data)).toEqual(body);
      expect(result).toEqual(responseData);
    });

    it("fails with error.", async () => {
      const expectedErrorMessage = "Not Found";

      expect.assertions(2);

      mock.onPatch(updateEndpoint).reply(404, { error: expectedErrorMessage });

      try {
        await contactSegmentsAPI.update(segment.id, { name: "Acme customers" });
      } catch (error) {
        expect(error).toBeInstanceOf(MailtrapError);
        if (error instanceof MailtrapError) {
          expect(error.message).toEqual(expectedErrorMessage);
        }
      }
    });
  });

  describe("delete(): ", () => {
    const deleteEndpoint = `${endpoint}/${segment.id}`;

    it("deletes a segment by ID.", async () => {
      expect.assertions(1);

      mock.onDelete(deleteEndpoint).reply(204);
      await contactSegmentsAPI.delete(segment.id);

      expect(mock.history.delete[0].url).toEqual(deleteEndpoint);
    });

    it("fails with the error of a segment used by an ongoing campaign.", async () => {
      const expectedErrorMessage =
        "There must be no ongoing email campaigns using this contact segment.";

      expect.assertions(2);

      mock
        .onDelete(deleteEndpoint)
        .reply(422, { errors: { base: [expectedErrorMessage] } });

      try {
        await contactSegmentsAPI.delete(segment.id);
      } catch (error) {
        expect(error).toBeInstanceOf(MailtrapError);
        if (error instanceof MailtrapError) {
          expect(error.message).toEqual(expectedErrorMessage);
        }
      }
    });
  });
});
