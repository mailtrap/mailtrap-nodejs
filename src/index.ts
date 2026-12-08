// The published declarations use Node's types (`Buffer`, `node:stream`): this loads them for consumers whose `types` setting leaves out node.
/// <reference types="node" preserve="true" />
import MailtrapClient from "./lib/MailtrapClient";
import MailtrapTransport from "./lib/transport";
import verifyWebhookSignature from "./lib/webhooks/verify-signature";

export * from "./types/mailtrap";
export { MailtrapClient, MailtrapTransport, verifyWebhookSignature };
