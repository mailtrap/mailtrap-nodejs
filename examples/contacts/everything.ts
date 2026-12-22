import { MailtrapClient } from "mailtrap";

const TOKEN = "<YOUR-TOKEN-HERE>";
const ACCOUNT_ID = "<YOUR-ACCOUNT-ID-HERE>"
// Optional: set to a segment ID to list only that segment's contacts. Left
// as is, the example lists all subscribed contacts.
const SEGMENT_ID = Number("<YOUR-SEGMENT-ID-HERE>");

const client = new MailtrapClient({
  token: TOKEN,
  accountId: ACCOUNT_ID
});

// An account without subscription topics answers `403` with an empty body.
const isForbidden = (error: unknown) =>
  (error as { cause?: { response?: { status?: number } } }).cause?.response
    ?.status === 403;

// A preference for the account's first subscription topic, on the topic's
// domain or, for an "All domains" topic, on the account's first domain.
// Returns `undefined` on an account without subscription topics.
async function findTopicPreference() {
  try {
    const topics = await client.subscriptionTopics.getList({ per_page: 1 });
    const topic = topics.data[0];
    if (!topic) return undefined;

    const domainId =
      topic.domain_id ?? (await client.domains.getList()).data[0]?.id;
    if (domainId === undefined) return undefined;

    return {
      subscription_topic_id: topic.id,
      domain_id: domainId,
      status: "unsubscribed" as const,
    };
  } catch (error) {
    if (isForbidden(error)) return undefined;
    throw error;
  }
}

const contactData = {
  email: "john.smith@example.com",
  fields: {
    first_name: "John",
    last_name: "Smith"
  },
};

// Create contact first
client.contacts
  .create(contactData)
  .then(async (createResponse) => {
    console.log("Contact created:", createResponse.data);
    const contactId = createResponse.data.id;

    // Get contact by email
    const getResponse = await client.contacts.get(contactData.email);
    console.log("Contact retrieved:", getResponse.data);

    // List the subscribed contacts, of one segment when SEGMENT_ID is set.
    // Filters can also be `list_id` and `email`; only the ones given are sent.
    const filters = {
      status: "subscribed" as const,
      ...(Number.isInteger(SEGMENT_ID) && { segment_id: SEGMENT_ID }),
    };
    const firstPage = await client.contacts.getList(filters);
    console.log("Contacts, first page:", firstPage.data);

    // Pagination is cursor based: pass `next_token` back as `token` to get
    // the next page. It is `null` once a page has fewer contacts than
    // `per_page`; after a full last page the next one comes back empty.
    const nextToken = firstPage.pagination.next_token;
    if (nextToken) {
      const nextPage = await client.contacts.getList({
        ...filters,
        token: nextToken,
      });
      console.log("Contacts, next page:", nextPage.data);
    }

    // Update contact
    const updateResponse = await client.contacts
      .update(contactId, {
        email: contactData.email,
        fields: {
          first_name: "Johnny",
          last_name: "Smith",
        }
      })
    console.log("Contact updated:", updateResponse.data);

    // Unsubscribe the contact from one subscription topic on one domain. The
    // topic and domain pairs left out keep their status. Contact responses
    // list every pair in `subscription_topics`: it is absent on an account
    // without subscription topics, and `null` when they couldn't be read.
    const topicPreference = await findTopicPreference();
    if (topicPreference) {
      const topicsResponse = await client.contacts.update(contactId, {
        email: contactData.email,
        subscription_topics: [topicPreference],
      });
      console.log(
        "Contact subscription topics:",
        topicsResponse.data.subscription_topics
      );
    }

    // Delete contact
    await client.contacts.delete(contactId);
    console.log("Contact deleted");
  })
  .catch(error => {
    console.error("Error in contact lifecycle:", error);
  });
