// @vitest-environment node

import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildApp } from "../app/createApp.js";
import { sessions, users } from "../db/schema.js";
import { hashSessionToken } from "../utils/session.js";
import { cookieFrom, createTestConfig, createTestDatabase } from "./helpers.js";

const validPassword = "quiet-forest-2026";

describe("authentication API", () => {
  let app;
  let database;
  let config;

  beforeEach(async () => {
    config = createTestConfig();
    database = await createTestDatabase();
    app = await buildApp({ config, database });
  });

  afterEach(async () => {
    await app.close();
    await database.close();
  });

  async function register(email = "student@example.com", password = validPassword) {
    return app.inject({
      method: "POST",
      url: "/api/auth/register",
      payload: { email, password },
    });
  }

  it("registers, normalizes email, hashes the password, and returns only safe user data", async () => {
    const response = await register("  Student@Example.COM  ");
    const body = response.json();
    const [storedUser] = await database.db.select().from(users);

    expect(response.statusCode).toBe(201);
    expect(body.data.user.email).toBe("student@example.com");
    expect(body.data.user).not.toHaveProperty("password");
    expect(body.data.user).not.toHaveProperty("passwordHash");
    expect(storedUser.passwordHash).not.toBe(validPassword);
    expect(storedUser.passwordHash).toMatch(/^\$argon2id\$/);
    expect(cookieFrom(response)).toMatch(/^focus_forest_session=/);
    expect(response.headers["set-cookie"]).toContain("HttpOnly");
    expect(response.headers["set-cookie"]).toContain("SameSite=Lax");
  });

  it("rejects duplicate normalized registrations", async () => {
    await register("student@example.com");
    const response = await register(" STUDENT@example.com ");

    expect(response.statusCode).toBe(409);
    expect(response.json()).toEqual({
      error: {
        code: "EMAIL_TAKEN",
        message: "An account with this email already exists.",
      },
    });
  });

  it("rejects invalid registration input before database work", async () => {
    const response = await register("not-an-email", "short");
    const storedUsers = await database.db.select().from(users);

    expect(response.statusCode).toBe(400);
    expect(response.json().error.code).toBe("VALIDATION_ERROR");
    expect(response.json().error.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: "email" }),
        expect.objectContaining({ field: "password" }),
      ]),
    );
    expect(storedUsers).toHaveLength(0);
  });

  it("logs in with valid credentials and never reveals whether an account exists", async () => {
    await register();
    const login = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { email: "STUDENT@example.com", password: validPassword },
    });
    const wrongPassword = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { email: "student@example.com", password: "incorrect-password" },
    });
    const missingAccount = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { email: "missing@example.com", password: "incorrect-password" },
    });

    expect(login.statusCode).toBe(200);
    expect(login.json().data.user.email).toBe("student@example.com");
    expect(cookieFrom(login)).toMatch(/^focus_forest_session=/);
    expect(wrongPassword.statusCode).toBe(401);
    expect(missingAccount.statusCode).toBe(401);
    expect(wrongPassword.json()).toEqual(missingAccount.json());
    expect(wrongPassword.json().error.code).toBe("INVALID_CREDENTIALS");
  });

  it("restores the current user from a valid server-side session", async () => {
    const registration = await register();
    const response = await app.inject({
      method: "GET",
      url: "/api/auth/me",
      headers: { cookie: cookieFrom(registration) },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().data.user.email).toBe("student@example.com");
    expect(response.json().data.user).not.toHaveProperty("passwordHash");
  });

  it("rejects missing, invalid, and expired sessions and removes expired records", async () => {
    const unauthenticated = await app.inject({ method: "GET", url: "/api/auth/me" });
    const invalid = await app.inject({
      method: "GET",
      url: "/api/auth/me",
      headers: { cookie: `${config.sessionCookieName}=invalid-token` },
    });
    const registration = await register();
    const token = cookieFrom(registration).split("=")[1];
    await database.db
      .update(sessions)
      .set({ expiresAt: new Date(Date.now() - 1_000) })
      .where(eq(sessions.tokenHash, hashSessionToken(token)));
    const expired = await app.inject({
      method: "GET",
      url: "/api/auth/me",
      headers: { cookie: cookieFrom(registration) },
    });
    const storedSessions = await database.db.select().from(sessions);

    expect(unauthenticated.statusCode).toBe(401);
    expect(invalid.statusCode).toBe(401);
    expect(expired.statusCode).toBe(401);
    expect(expired.json().error.code).toBe("UNAUTHENTICATED");
    expect(storedSessions).toHaveLength(0);
  });

  it("invalidates the server session and clears the cookie on logout", async () => {
    const registration = await register();
    const cookie = cookieFrom(registration);
    const logout = await app.inject({
      method: "POST",
      url: "/api/auth/logout",
      headers: { cookie },
    });
    const afterLogout = await app.inject({
      method: "GET",
      url: "/api/auth/me",
      headers: { cookie },
    });

    expect(logout.statusCode).toBe(200);
    expect(logout.headers["set-cookie"]).toContain("focus_forest_session=;");
    expect(afterLogout.statusCode).toBe(401);
    expect(await database.db.select().from(sessions)).toHaveLength(0);
  });

  it("derives identity only from the session and keeps users isolated", async () => {
    const userA = await register("a@example.com");
    const userB = await register("b@example.com");
    const userBId = userB.json().data.user.id;
    const response = await app.inject({
      method: "GET",
      url: `/api/auth/me?userId=${userBId}`,
      headers: { cookie: cookieFrom(userA) },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().data.user.email).toBe("a@example.com");
    expect(response.json().data.user.id).not.toBe(userBId);
  });

  it("sets explicit CORS and baseline security headers", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/api/health",
      headers: { origin: config.frontendOrigin },
    });

    expect(response.headers["access-control-allow-origin"]).toBe(config.frontendOrigin);
    expect(response.headers["access-control-allow-credentials"]).toBe("true");
    expect(response.headers["x-content-type-options"]).toBe("nosniff");
    expect(response.headers["x-frame-options"]).toBe("SAMEORIGIN");
    expect(response.headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  });

  it("rate limits repeated authentication attempts", async () => {
    await app.close();
    app = await buildApp({
      config: createTestConfig({ authRateLimitMax: 2 }),
      database,
    });

    const request = () =>
      app.inject({
        method: "POST",
        url: "/api/auth/login",
        payload: { email: "missing@example.com", password: "incorrect-password" },
      });
    await request();
    await request();
    const limited = await request();

    expect(limited.statusCode).toBe(429);
    expect(limited.json().error.code).toBe("RATE_LIMITED");
  });
});
