import type { MailtrapTransporter } from "../types/transport.js";
import type { MailtrapTransportInstance } from "./transport.js";
/**
 * An augmentation does not load the module it augments. This import loads the copy of nodemailer's types resolved through its `import` condition, which nothing else in the sources imports.
 */
import type {} from "nodemailer";

/**
 * Same augmentation as in `transport.ts`, for consumers resolving `nodemailer` through its `import` condition.
 * Nodemailer >= 10 ships one set of types per condition, and an augmentation only reaches the copy resolved from the file it is declared in.
 */
declare module "nodemailer" {
  export function createTransport(
    transport: MailtrapTransportInstance
  ): MailtrapTransporter;
}
