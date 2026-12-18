// Errors a person can act on. `code` is stable; `message` is what they read.
export class DomainError extends Error {
  readonly code: string;
  readonly fields?: Record<string, string>;
  constructor(code: string, message: string, fields?: Record<string, string>) {
    super(message);
    this.code = code;
    this.fields = fields;
    this.name = new.target.name;
  }
}
export class InvalidInputError extends DomainError {
  constructor(fields: Record<string, string>) {
    super("invalid_input", "Please check the highlighted fields.", fields);
  }
}
export class SessionExpiredError extends DomainError {
  constructor() {
    super("session_expired", "Please sign in to continue.");
  }
}
export class NotAuthorizedError extends DomainError {
  constructor() {
    super("not_authorized", "You don't have access to this.");
  }
}
export class NotFoundError extends DomainError {
  constructor(what = "That page") {
    super("not_found", `${what} could not be found.`);
  }
}
export class RateLimitError extends DomainError {
  constructor() {
    super("rate_limited", "That's a lot of tries. Please wait a while and try again.");
  }
}
export class UnknownTownError extends DomainError {
  constructor() {
    super("unknown_town", "We couldn't find that town.", { town: "We couldn't find that town. Check the spelling and state, or use the town in your mailing address." });
  }
}
export class AlreadyClaimedError extends DomainError {
  constructor() {
    super("already_claimed", "Someone has already claimed this farm. If that's a mistake, please contact us.");
  }
}
export class ClaimCodeInvalidError extends DomainError {
  constructor(message: string) {
    super("claim_code_invalid", message, { code: message });
  }
}
export class ConfirmMismatchError extends DomainError {
  constructor(name: string) {
    super("confirm_mismatch", "The name doesn't match.", { confirm: `Type ${name} exactly as shown to confirm.` });
  }
}
export class InvalidTransitionError extends DomainError {
  constructor(message: string) {
    super("invalid_transition", message);
  }
}
export class DatabaseUnavailableError extends DomainError {
  constructor() {
    super("database_unavailable", "We couldn't reach our records. Please try again.");
  }
}

const connectionCodes = new Set(["ECONNREFUSED", "ECONNRESET", "ETIMEDOUT", "ENOTFOUND", "57P01", "57P03", "53300", "57014"]);
export function isDatabaseUnavailable(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const code = (error as { code?: string }).code;
  return (code !== undefined && (connectionCodes.has(code) || code.startsWith("08"))) || /timeout exceeded when trying to connect|Connection terminated/i.test(error.message);
}
export const isUniqueViolation = (error: unknown) => (error as { code?: string } | null)?.code === "23505";
export class PickupClosedError extends DomainError {
  constructor() {
    super("pickup_closed", "This pickup time has closed.");
  }
}
