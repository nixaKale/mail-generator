// Thin typed client for the Mail.tm API (https://docs.mail.tm/), via our narrow proxy.
const BASE = "/api/mail"; // same-origin proxy, see src/routes/api/mail/$.ts

export interface Domain {
  id: string;
  domain: string;
  isActive: boolean;
  isPrivate: boolean;
}
export interface Address {
  name: string;
  address: string;
}
export interface MessageSummary {
  id: string;
  from: Address;
  to: Address[];
  subject: string;
  intro: string;
  seen: boolean;
  hasAttachments: boolean;
  createdAt: string;
}
export interface FullMessage extends MessageSummary {
  text?: string;
  html?: string[];
}
export interface Session {
  id: string;
  address: string;
  password: string;
  token: string;
}

export class MailError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

async function req<T>(path: string, init: RequestInit & { token?: string } = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (init.body) headers["Content-Type"] = "application/json";
  if (init.token) headers["Authorization"] = `Bearer ${init.token}`;
  let res: Response;
  try {
    res = await fetch(BASE + path, {
      ...init,
      headers,
      signal: init.signal ?? AbortSignal.timeout(15000),
    });
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    throw new MailError("Couldn't reach the mail service. Check your connection.", 0);
  }
  if (!res.ok) {
    if (res.status === 422 || res.status === 400) {
      let detail = "";
      try {
        const j = await res.json();
        detail = String(j["hydra:description"] ?? j.detail ?? j.message ?? "");
      } catch (error) {
        if (!(error instanceof SyntaxError)) throw error;
      }
      throw new MailError(detail || "The request was rejected.", res.status);
    }
    const msg =
      res.status === 429
        ? "Too many requests — please wait a moment."
        : res.status === 401
          ? "Your inbox session expired."
          : res.status === 404
            ? "Not found."
            : `Mail service error (${res.status}).`;
    throw new MailError(msg, res.status);
  }
  return res.status === 204 ? (undefined as T) : res.json();
}

type Coll<T> = { "hydra:member": T[] } | T[];
const members = <T>(c: Coll<T>) => (Array.isArray(c) ? c : c["hydra:member"]);
export const MAX_USERNAME_LENGTH = 32;

export function randomString(len: number, chars = "abcdefghijklmnopqrstuvwxyz0123456789") {
  const buf = crypto.getRandomValues(new Uint32Array(len));
  return Array.from(buf, (n) => chars[n % chars.length]).join("");
}

export const getDomains = async () =>
  members(await req<Coll<Domain>>("/domains")).filter((d) => d.isActive && !d.isPrivate);

/** Returns an error message, or null when the username is valid. */
export function validateUsername(raw: string): string | null {
  const v = raw.trim();
  if (!v) return "Enter a username.";
  if (!/^[a-z]/i.test(v)) return "Username must start with a letter.";
  if (v.length < 3) return "Use at least 3 characters.";
  if (v.length > MAX_USERNAME_LENGTH)
    return `Use ${MAX_USERNAME_LENGTH} characters or fewer.`;
  if (!/^[a-z][a-z0-9._-]*[a-z0-9]$/i.test(v))
    return "Use letters, numbers, dots, dashes or underscores, and end with a letter or number.";
  if (/[._-]{2}/.test(v)) return "Avoid two symbols in a row.";
  return null;
}

export function validateEmailLength(username: string, domain: string): string | null {
  const localPart = username.trim();
  if (localPart.length > MAX_USERNAME_LENGTH)
    return `Username cannot exceed ${MAX_USERNAME_LENGTH} characters.`;
  if (domain && `${localPart}@${domain}`.length > 254) {
    return "This email address cannot exceed 254 characters.";
  }
  return null;
}

export const UNAVAILABLE = "This email address is unavailable. Please choose another username.";
export const DOMAIN_GONE = "That domain is no longer available. Please select another one.";

export async function createSession(custom?: {
  username: string;
  domain: string;
}): Promise<Session> {
  if (custom) {
    const err = validateUsername(custom.username);
    if (err) throw new MailError(err, 400);
  }
  const domains = await getDomains();
  if (!domains.length) throw new MailError("No email domains are available right now.", 503);
  let address: string;
  if (custom) {
    if (!domains.some((d) => d.domain === custom.domain)) throw new MailError(DOMAIN_GONE, 410);
    address = `${custom.username.trim().toLowerCase()}@${custom.domain}`;
  } else {
    address = `${randomString(1, "abcdefghijklmnopqrstuvwxyz")}${randomString(9)}@${domains[0].domain}`;
  }
  const password = randomString(20, "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789");
  let acc: { id: string };
  try {
    acc = await req<{ id: string }>("/accounts", {
      method: "POST",
      body: JSON.stringify({ address, password }),
    });
  } catch (e) {
    if (e instanceof MailError && (e.status === 422 || e.status === 400)) {
      throw new MailError(/domain/i.test(e.message) ? DOMAIN_GONE : UNAVAILABLE, 422);
    }
    throw e;
  }
  // Retry auth once so a transient failure doesn't orphan the freshly created account.
  let tok: { token: string };
  try {
    tok = await login(address, password);
  } catch {
    await new Promise((r) => setTimeout(r, 1200));
    tok = await login(address, password);
  }
  return { id: acc.id, address, password, token: tok.token };
}

export const login = (address: string, password: string) =>
  req<{ token: string; id: string }>("/token", {
    method: "POST",
    body: JSON.stringify({ address, password }),
  });

export const deleteAccount = (token: string, id: string) =>
  req<void>(`/accounts/${id}`, {
    method: "DELETE",
    token,
  });

export const listMessages = (token: string) =>
  req<Coll<MessageSummary>>("/messages?page=1", { token }).then(members);

export const getMessage = (token: string, id: string) =>
  req<FullMessage>(`/messages/${id}`, { token });

export const markSeen = (token: string, id: string) =>
  req<unknown>(`/messages/${id}`, {
    method: "PATCH",
    token,
    body: JSON.stringify({ seen: true }),
  }).catch(() => {});
