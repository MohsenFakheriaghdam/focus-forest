// @vitest-environment node

import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "../../shared/settings.js";
import { buildApp } from "../app/createApp.js";
import { userSettings, users } from "../db/schema.js";
import { cookieFrom, createTestConfig, createTestDatabase } from "./helpers.js";

const validPassword = "quiet-forest-2026";

describe("settings API", () => {
  let app;
  let database;

  beforeEach(async () => {
    database = await createTestDatabase();
    app = await buildApp({ config: createTestConfig(), database });
  });

  afterEach(async () => {
    await app.close();
    await database.close();
  });

  async function register(email = "student@example.com", timezone) {
    const response = await app.inject({
      method: "POST",
      url: "/api/auth/register",
      payload: {
        email,
        password: validPassword,
        ...(timezone ? { timezone } : {}),
      },
    });
    return { cookie: cookieFrom(response), response };
  }

  async function getSettings(cookie) {
    return app.inject({ method: "GET", url: "/api/settings", headers: { cookie } });
  }

  async function patchSettings(cookie, payload) {
    return app.inject({
      method: "PATCH",
      url: "/api/settings",
      headers: { cookie },
      payload,
    });
  }

  it("creates valid default settings in the registration transaction", async () => {
    const registration = await register("tehran@example.com", "Asia/Tehran");
    const [storedUser] = await database.db.select().from(users);
    const [storedSettings] = await database.db
      .select()
      .from(userSettings)
      .where(eq(userSettings.userId, storedUser.id));

    expect(registration.response.statusCode).toBe(201);
    expect(storedSettings).toMatchObject({
      ...DEFAULT_SETTINGS,
      timezone: "Asia/Tehran",
      userId: storedUser.id,
    });
  });

  it("falls back to UTC when registration does not supply a timezone", async () => {
    const { cookie } = await register();
    const response = await getSettings(cookie);

    expect(response.statusCode).toBe(200);
    expect(response.json().data.settings).toMatchObject(DEFAULT_SETTINGS);
  });

  it("requires authentication for reading and updating settings", async () => {
    const getResponse = await app.inject({ method: "GET", url: "/api/settings" });
    const patchResponse = await app.inject({
      method: "PATCH",
      url: "/api/settings",
      payload: { theme: "dark" },
    });

    expect(getResponse.statusCode).toBe(401);
    expect(patchResponse.statusCode).toBe(401);
    expect(getResponse.json().error.code).toBe("UNAUTHENTICATED");
  });

  it("updates supplied fields and returns the complete confirmed settings", async () => {
    const { cookie } = await register();
    const response = await patchSettings(cookie, {
      theme: "dark",
      timezone: "Europe/London",
      timeFormat: "12h",
      dateFormat: "DD/MM/YYYY",
      dailyStudyGoalMinutes: 240,
      weeklyStudyGoalMinutes: 1200,
      defaultFocusDurationMinutes: 50,
      defaultShortBreakMinutes: 10,
      defaultLongBreakMinutes: 30,
      longBreakInterval: 3,
      autoStartBreaks: true,
      autoStartFocus: true,
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().data.settings).toMatchObject({
      theme: "dark",
      timezone: "Europe/London",
      dailyStudyGoalMinutes: 240,
      defaultFocusDurationMinutes: 50,
      autoStartBreaks: true,
    });
    expect(response.json().data.settings).not.toHaveProperty("userId");
  });

  it("applies PATCH partially without changing omitted settings", async () => {
    const { cookie } = await register();
    const response = await patchSettings(cookie, { dailyStudyGoalMinutes: 90 });
    const settings = response.json().data.settings;

    expect(response.statusCode).toBe(200);
    expect(settings.dailyStudyGoalMinutes).toBe(90);
    expect(settings.weeklyStudyGoalMinutes).toBe(DEFAULT_SETTINGS.weeklyStudyGoalMinutes);
    expect(settings.theme).toBe(DEFAULT_SETTINGS.theme);
  });

  it.each([
    ["invalid theme", { theme: "forest" }],
    ["invalid timezone", { timezone: "+03:30" }],
    ["offset-style IANA timezone", { timezone: "Etc/GMT-3" }],
    ["invalid daily goal", { dailyStudyGoalMinutes: 1441 }],
    ["invalid weekly goal", { weeklyStudyGoalMinutes: -1 }],
    ["invalid focus duration", { defaultFocusDurationMinutes: 181 }],
    ["invalid short break", { defaultShortBreakMinutes: 0 }],
    ["invalid long break", { defaultLongBreakMinutes: 121 }],
    ["invalid long-break interval", { longBreakInterval: 13 }],
  ])("rejects %s without changing stored settings", async (_label, payload) => {
    const { cookie } = await register();
    const response = await patchSettings(cookie, payload);
    const after = await getSettings(cookie);

    expect(response.statusCode).toBe(400);
    expect(response.json().error.code).toBe("VALIDATION_ERROR");
    expect(after.json().data.settings).toMatchObject(DEFAULT_SETTINGS);
  });

  it("rejects a mixed invalid patch atomically without applying valid fields", async () => {
    const { cookie } = await register();
    const response = await patchSettings(cookie, {
      theme: "dark",
      dailyStudyGoalMinutes: 1441,
    });
    const after = await getSettings(cookie);

    expect(response.statusCode).toBe(400);
    expect(after.json().data.settings).toMatchObject({
      theme: DEFAULT_SETTINGS.theme,
      dailyStudyGoalMinutes: DEFAULT_SETTINGS.dailyStudyGoalMinutes,
    });
  });

  it("rejects unknown and identity fields instead of trusting them", async () => {
    const userA = await register("a@example.com");
    const userB = await register("b@example.com");
    const response = await patchSettings(userA.cookie, {
      theme: "dark",
      userId: userB.response.json().data.user.id,
    });

    expect(response.statusCode).toBe(400);
    expect(response.json().error.code).toBe("VALIDATION_ERROR");
  });

  it("keeps settings isolated by the authenticated session", async () => {
    const userA = await register("a@example.com");
    const userB = await register("b@example.com");
    await patchSettings(userA.cookie, { theme: "dark", dailyStudyGoalMinutes: 60 });

    const aSettings = (await getSettings(userA.cookie)).json().data.settings;
    const bSettings = (await getSettings(userB.cookie)).json().data.settings;

    expect(aSettings).toMatchObject({ theme: "dark", dailyStudyGoalMinutes: 60 });
    expect(bSettings).toMatchObject(DEFAULT_SETTINGS);
    expect(aSettings.id).not.toBe(bSettings.id);
  });

  it("resets the existing record by patching the centralized defaults", async () => {
    const { cookie } = await register();
    const original = (await getSettings(cookie)).json().data.settings;
    await patchSettings(cookie, { theme: "dark", dailyStudyGoalMinutes: 30 });
    const reset = await patchSettings(cookie, DEFAULT_SETTINGS);

    expect(reset.statusCode).toBe(200);
    expect(reset.json().data.settings).toMatchObject(DEFAULT_SETTINGS);
    expect(reset.json().data.settings.id).toBe(original.id);
  });
});
