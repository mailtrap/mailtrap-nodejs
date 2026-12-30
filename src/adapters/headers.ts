import { SendMailOptions } from "nodemailer";

import CONFIG from "../config";

import { MailtrapHeaders } from "../types/mailtrap";
import { NodemailerAddress, NodemailerHeaders } from "../types/transport";

const { TRANSPORT_SETTINGS } = CONFIG;
const { MAX_NESTING_DEPTH } = TRANSPORT_SETTINGS;

/**
 * Display name that nodemailer leaves as it is in its own address headers.
 */
const UNQUOTED_NAME = /^[\w ]*$/;

/**
 * Replaces the line breaks a header value can't carry with spaces, as nodemailer does.
 */
function adaptLineBreaks(value: string): string {
  return value.replace(/[\r\n]+/g, " ");
}

/**
 * Quotes and escapes a display name unless nodemailer would leave it as it is.
 * A non-ASCII name is quoted rather than turned into a MIME encoded word, since the Mailtrap API takes it as UTF-8.
 */
function adaptAddressName(name: string): string {
  return UNQUOTED_NAME.test(name)
    ? name
    : `"${name.replace(/([\\"])/g, "\\$1")}"`;
}

/**
 * Converts a single nodemailer header value to a string.
 * Nodemailer accepts strings, numbers, booleans, address objects, `{ prepared, value }` objects and arrays of these. Values nodemailer drops itself, like `false`, `0`, blank strings and dates, return `undefined` so the header gets skipped, and so does a value nested deeper than `MAX_NESTING_DEPTH`.
 * @todo support multiple value per header
 */
function adaptHeaderValue(value: unknown, depth = 0): string | undefined {
  if (!value || depth > MAX_NESTING_DEPTH) {
    return undefined;
  }

  if (typeof value === "string") {
    return adaptLineBreaks(value).trim() || undefined;
  }

  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }

  if (Array.isArray(value)) {
    return adaptHeaderValue(value[0], depth + 1); // TODO: support multiple value per header
  }

  if (typeof value === "object") {
    if ("value" in value) {
      return adaptHeaderValue(value.value, depth + 1);
    }

    if ("address" in value) {
      const { name, address } = value as NodemailerAddress;
      const email = adaptHeaderValue(address, depth + 1);

      if (!email) {
        return undefined;
      }

      const displayName = adaptHeaderValue(name, depth + 1);

      return displayName
        ? `${adaptAddressName(displayName)} <${email}>`
        : email;
    }
  }

  return undefined;
}

/**
 * Replaces line breaks with spaces and drops the other control characters, as nodemailer does in message id headers.
 */
function adaptMessageIdValue(value: string): string {
  return adaptLineBreaks(value).replace(
    // eslint-disable-next-line no-control-regex
    /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g,
    ""
  );
}

/**
 * Wraps a message id in angle brackets unless it already has them, as nodemailer does.
 */
function adaptMessageId(id: string): string {
  const start = id.startsWith("<") ? "" : "<";
  const end = id.endsWith(">") ? "" : ">";

  return `${start}${id}${end}`;
}

/**
 * Adds the `In-Reply-To` and `References` headers built from the `inReplyTo` and `references` message options.
 * As in nodemailer, an option replaces a custom header of the same name, whatever its case. Unlike nodemailer, which writes `<>` for a blank `inReplyTo`, a blank option leaves the custom header in place. Empty entries in `references` are omitted, where nodemailer writes `<>`.
 */
export function adaptThreadHeaders(
  inReplyTo: SendMailOptions["inReplyTo"],
  references: SendMailOptions["references"],
  headers?: MailtrapHeaders
): MailtrapHeaders | undefined {
  const parent =
    typeof inReplyTo === "string" ? adaptMessageIdValue(inReplyTo).trim() : "";
  const referenceIds = ([] as string[])
    .concat(references || [])
    .map((value) =>
      // a folded id has whitespace inside its brackets, which must not split it
      // the optional `>` lets an unclosed `<` match up to the end once, instead of being rescanned from every `<`
      adaptMessageIdValue((value || "").toString()).replace(/<[^>]*>?/g, (id) =>
        id.endsWith(">") ? id.replace(/\s/g, "") : id
      )
    )
    .join(" ")
    .split(/\s+/)
    .filter(Boolean);
  const threadHeaders: MailtrapHeaders = {
    ...(parent && { "In-Reply-To": adaptMessageId(parent) }),
    ...(referenceIds.length && {
      References: referenceIds.map(adaptMessageId).join(" "),
    }),
  };
  const replaced = Object.keys(threadHeaders).map((name) => name.toLowerCase());

  if (!replaced.length) {
    return headers;
  }

  return {
    ...Object.fromEntries(
      Object.entries(headers || {}).filter(
        ([name]) => !replaced.includes(name.toLowerCase())
      )
    ),
    ...threadHeaders,
  };
}

/**
 * Adapts nodemailer headers to mailtrap compatible form.
 * If `nodemailerHeaders` is a { key, value } object or an array of them, then converts to object.
 * Otherwise iterates over the object keys, converting each value to string.
 * Header names are trimmed as nodemailer does, and a name left blank drops the header.
 */
export default function adaptHeaders(
  nodemailerHeaders: NodemailerHeaders
): MailtrapHeaders {
  const entries: Array<[string, unknown]> = (() => {
    if (Array.isArray(nodemailerHeaders)) {
      return nodemailerHeaders.map(({ key, value }) => [
        key ? String(key) : "",
        value,
      ]);
    }

    /**
     * Single `{ key, value }` header. Nodemailer applies custom headers through `addHeader`, which reads the object as a pair only when both are set, and as plain headers otherwise.
     */
    const { key, value } = nodemailerHeaders as {
      key?: unknown;
      value?: unknown;
    };

    if (key && value) {
      return [[String(key), value]];
    }

    return Object.entries(nodemailerHeaders);
  })();

  return entries.reduce((acc, [key, value]) => {
    const name = key.trim();
    const adaptedValue = adaptHeaderValue(value);

    if (name && adaptedValue !== undefined) {
      acc[name] = adaptedValue;
    }

    return acc;
  }, {} as MailtrapHeaders);
}
