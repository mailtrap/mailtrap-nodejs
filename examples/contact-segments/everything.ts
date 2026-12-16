import { MailtrapClient } from "mailtrap";

const TOKEN = "<YOUR-TOKEN-HERE>";
const ACCOUNT_ID = "<YOUR-ACCOUNT-ID-HERE>";

const client = new MailtrapClient({
  token: TOKEN,
  accountId: ACCOUNT_ID,
});

async function contactSegmentsFlow() {
  // List contact segments, one page at a time (page-token pagination). The
  // list has no contact counts; get a single segment for those.
  const page = await client.contactSegments.getList({ per_page: 50 });
  console.log("Contact segments:", JSON.stringify(page.data, null, 2));
  console.log("Next page token:", page.pagination.next_token);

  // Create a segment with one group of conditions: a contact matches when it
  // matches every condition of at least one group. The Contact Segments
  // section of the API docs lists the fields, operators and values; an
  // invalid condition fails with a 422 error that says what is wrong.
  const created = await client.contactSegments.create({
    name: "Acme customers",
    conditions: [
      [{ name: "email", operator: "ends_with", value: "@acme.com" }],
    ],
  });
  console.log("Created segment:", JSON.stringify(created.data, null, 2));
  const segmentId = created.data.id;

  // Get the segment with its contact counts
  const segment = await client.contactSegments.get(segmentId);
  console.log("Segment stats:", segment.data.stats);

  // Update only the name: the conditions stay as they are
  const renamed = await client.contactSegments.update(segmentId, {
    name: "Acme customers (renamed)",
  });
  console.log("Renamed segment:", JSON.stringify(renamed.data, null, 2));

  // Remove all conditions with an empty list
  const cleared = await client.contactSegments.update(segmentId, {
    conditions: [],
  });
  console.log("Segment conditions:", cleared.data.conditions);

  // Delete the segment
  await client.contactSegments.delete(segmentId);
  console.log("Segment deleted");
}

contactSegmentsFlow().catch((error) => {
  console.error(
    "Error in contactSegmentsFlow:",
    error instanceof Error ? error.message : String(error)
  );
});
