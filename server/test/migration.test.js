// @vitest-environment node

import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "../../shared/settings.js";

async function applySqlMigration(client, filename) {
  const sql = await readFile(new URL(`../db/migrations/${filename}`, import.meta.url), "utf8");
  for (const statement of sql.split("--> statement-breakpoint")) {
    if (statement.trim()) await client.exec(statement);
  }
}

describe("database migrations", () => {
  let client;

  beforeEach(() => {
    client = new PGlite();
  });

  afterEach(() => client.close());

  it("backfills existing users and enforces one-to-one cascading ownership", async () => {
    await applySqlMigration(client, "0000_flaky_war_machine.sql");
    const existingUser = await client.query(
      "insert into users (email, password_hash) values ($1, $2) returning id",
      ["existing@example.com", "legacy-password-hash"],
    );

    await applySqlMigration(client, "0001_simple_skreet.sql");
    const settings = await client.query(
      "select * from user_settings where user_id = $1",
      [existingUser.rows[0].id],
    );

    expect(settings.rows).toHaveLength(1);
    expect(settings.rows[0]).toMatchObject({
      timezone: DEFAULT_SETTINGS.timezone,
      theme: DEFAULT_SETTINGS.theme,
      daily_study_goal_minutes: DEFAULT_SETTINGS.dailyStudyGoalMinutes,
    });

    await expect(
      client.query("insert into user_settings (user_id) values ($1)", [existingUser.rows[0].id]),
    ).rejects.toThrow();

    await client.query("delete from users where id = $1", [existingUser.rows[0].id]);
    const afterDelete = await client.query("select id from user_settings");
    expect(afterDelete.rows).toHaveLength(0);
  }, 15_000);

  it("creates constrained subject and task ownership with safe subject deletion", async () => {
    await applySqlMigration(client, "0000_flaky_war_machine.sql");
    await applySqlMigration(client, "0001_simple_skreet.sql");
    await applySqlMigration(client, "0002_odd_skaar.sql");
    const user = await client.query(
      "insert into users (email, password_hash) values ($1, $2) returning id",
      ["domain@example.com", "password-hash"],
    );
    const subject = await client.query(
      "insert into subjects (user_id, name) values ($1, $2) returning id",
      [user.rows[0].id, "Programming"],
    );
    await client.query(
      "insert into tasks (user_id, subject_id, title) values ($1, $2, $3)",
      [user.rows[0].id, subject.rows[0].id, "Learn React"],
    );

    await expect(
      client.query("delete from subjects where id = $1", [subject.rows[0].id]),
    ).rejects.toThrow();
    await expect(
      client.query("insert into subjects (user_id, name) values ($1, $2)", [user.rows[0].id, "programming"]),
    ).rejects.toThrow();

    await client.query("delete from users where id = $1", [user.rows[0].id]);
    expect((await client.query("select id from subjects")).rows).toHaveLength(0);
    expect((await client.query("select id from tasks")).rows).toHaveLength(0);
  }, 15_000);
});
