import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createSession,
  MAX_USERNAME_LENGTH,
  validateUsername,
} from "./mailtm";

const domain = {
  id: "domain-id",
  domain: "example.test",
  isActive: true,
  isPrivate: false,
};

const jsonResponse = (body: unknown) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("validateUsername", () => {
  it("reports the leading-character error for a single digit", () => {
    expect(validateUsername("1")).toBe("Username must start with a letter.");
  });

  it.each(["233", "123123", "1example", "-example", ".example", "_example"])(
    "rejects usernames beginning with a digit or symbol: %s",
    (username) => {
      expect(validateUsername(username)).toBe("Username must start with a letter.");
    },
  );

  it("allows a letter-led username containing numbers", () => {
    expect(validateUsername("example122")).toBeNull();
  });

  it("allows usernames at the maximum supported length", () => {
    expect(validateUsername(`a${"b".repeat(MAX_USERNAME_LENGTH - 1)}`)).toBeNull();
  });

  it("rejects usernames longer than the maximum supported length", () => {
    expect(validateUsername(`a${"b".repeat(MAX_USERNAME_LENGTH)}`)).toBe(
      `Use ${MAX_USERNAME_LENGTH} characters or fewer.`,
    );
  });
});

describe("createSession", () => {
  it("rejects a custom username starting with a digit before making a request", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      createSession({ username: "233example", domain: domain.domain }),
    ).rejects.toMatchObject({ status: 400 });

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects an oversized custom username before making a request", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      createSession({
        username: `a${"b".repeat(MAX_USERNAME_LENGTH)}`,
        domain: domain.domain,
      }),
    ).rejects.toMatchObject({ status: 400 });

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("generates random addresses that start with a letter", async () => {
    const addresses: string[] = [];
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const path = String(input);
      if (path.endsWith("/domains")) return jsonResponse([domain]);
      if (path.endsWith("/accounts")) {
        addresses.push(JSON.parse(String(init?.body)).address);
        return jsonResponse({ id: "account-id" });
      }
      if (path.endsWith("/token")) return jsonResponse({ token: "test-token", id: "account-id" });
      throw new Error(`Unexpected request: ${path}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    await createSession();

    expect(addresses[0]).toMatch(/^[a-z][a-z0-9]{9}@example\.test$/);
  });
});
