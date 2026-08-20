import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { SUBJECT_COLORS, SUBJECT_ICONS } from "../../shared/subjects.js";
import { TASK_PRIORITIES, TASK_STATUSES } from "../../shared/tasks.js";
import {
  DATE_FORMATS,
  DEFAULT_SETTINGS,
  THEMES,
  TIMER_MODES,
  TIME_FORMATS,
} from "../../shared/settings.js";

export const settingsThemeEnum = pgEnum("settings_theme", THEMES);
export const settingsTimeFormatEnum = pgEnum("settings_time_format", TIME_FORMATS);
export const settingsDateFormatEnum = pgEnum("settings_date_format", DATE_FORMATS);
export const settingsTimerModeEnum = pgEnum("settings_timer_mode", TIMER_MODES);
export const subjectIconEnum = pgEnum("subject_icon", SUBJECT_ICONS);
export const subjectColorEnum = pgEnum("subject_color", SUBJECT_COLORS);
export const taskStatusEnum = pgEnum("task_status", TASK_STATUSES);
export const taskPriorityEnum = pgEnum("task_priority", TASK_PRIORITIES);

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: varchar("email", { length: 254 }).notNull(),
    passwordHash: varchar("password_hash", { length: 255 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("users_email_unique").on(table.email)],
);

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: varchar("token_hash", { length: 64 }).notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("sessions_token_hash_unique").on(table.tokenHash),
    index("sessions_user_id_index").on(table.userId),
    index("sessions_expires_at_index").on(table.expiresAt),
  ],
);

export const userSettings = pgTable(
  "user_settings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    timezone: varchar("timezone", { length: 64 }).notNull().default(DEFAULT_SETTINGS.timezone),
    theme: settingsThemeEnum("theme").notNull().default(DEFAULT_SETTINGS.theme),
    timeFormat: settingsTimeFormatEnum("time_format")
      .notNull()
      .default(DEFAULT_SETTINGS.timeFormat),
    dateFormat: settingsDateFormatEnum("date_format")
      .notNull()
      .default(DEFAULT_SETTINGS.dateFormat),
    dailyStudyGoalMinutes: integer("daily_study_goal_minutes")
      .notNull()
      .default(DEFAULT_SETTINGS.dailyStudyGoalMinutes),
    weeklyStudyGoalMinutes: integer("weekly_study_goal_minutes")
      .notNull()
      .default(DEFAULT_SETTINGS.weeklyStudyGoalMinutes),
    defaultTimerMode: settingsTimerModeEnum("default_timer_mode")
      .notNull()
      .default(DEFAULT_SETTINGS.defaultTimerMode),
    defaultFocusDurationMinutes: integer("default_focus_duration_minutes")
      .notNull()
      .default(DEFAULT_SETTINGS.defaultFocusDurationMinutes),
    defaultShortBreakMinutes: integer("default_short_break_minutes")
      .notNull()
      .default(DEFAULT_SETTINGS.defaultShortBreakMinutes),
    defaultLongBreakMinutes: integer("default_long_break_minutes")
      .notNull()
      .default(DEFAULT_SETTINGS.defaultLongBreakMinutes),
    longBreakInterval: integer("long_break_interval")
      .notNull()
      .default(DEFAULT_SETTINGS.longBreakInterval),
    autoStartBreaks: boolean("auto_start_breaks")
      .notNull()
      .default(DEFAULT_SETTINGS.autoStartBreaks),
    autoStartFocus: boolean("auto_start_focus")
      .notNull()
      .default(DEFAULT_SETTINGS.autoStartFocus),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("user_settings_user_id_unique").on(table.userId),
    check(
      "user_settings_daily_goal_range",
      sql`${table.dailyStudyGoalMinutes} between 0 and 1440`,
    ),
    check(
      "user_settings_weekly_goal_range",
      sql`${table.weeklyStudyGoalMinutes} between 0 and 10080`,
    ),
    check(
      "user_settings_focus_duration_range",
      sql`${table.defaultFocusDurationMinutes} between 1 and 180`,
    ),
    check(
      "user_settings_short_break_range",
      sql`${table.defaultShortBreakMinutes} between 1 and 60`,
    ),
    check(
      "user_settings_long_break_range",
      sql`${table.defaultLongBreakMinutes} between 1 and 120`,
    ),
    check(
      "user_settings_long_break_interval_range",
      sql`${table.longBreakInterval} between 1 and 12`,
    ),
  ],
);

export const subjects = pgTable(
  "subjects",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 80 }).notNull(),
    description: varchar("description", { length: 500 }),
    icon: subjectIconEnum("icon").notNull().default("general"),
    color: subjectColorEnum("color").notNull().default("forest"),
    isArchived: boolean("is_archived").notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
  },
  (table) => [
    uniqueIndex("subjects_user_name_unique").on(table.userId, sql`lower(${table.name})`),
    index("subjects_user_id_index").on(table.userId),
    index("subjects_user_archived_index").on(table.userId, table.isArchived),
    index("subjects_user_sort_order_index").on(table.userId, table.sortOrder),
    check("subjects_sort_order_nonnegative", sql`${table.sortOrder} >= 0`),
  ],
);

export const tasks = pgTable(
  "tasks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    subjectId: uuid("subject_id").references(() => subjects.id, { onDelete: "restrict" }),
    title: varchar("title", { length: 160 }).notNull(),
    description: varchar("description", { length: 2000 }),
    status: taskStatusEnum("status").notNull().default("active"),
    priority: taskPriorityEnum("priority").notNull().default("medium"),
    dueDate: date("due_date", { mode: "string" }),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
  },
  (table) => [
    index("tasks_user_id_index").on(table.userId),
    index("tasks_user_status_index").on(table.userId, table.status),
    index("tasks_user_subject_index").on(table.userId, table.subjectId),
    index("tasks_user_due_date_index").on(table.userId, table.dueDate),
    index("tasks_user_sort_order_index").on(table.userId, table.sortOrder),
    check("tasks_sort_order_nonnegative", sql`${table.sortOrder} >= 0`),
    check(
      "tasks_completion_timestamp_consistency",
      sql`(${table.status} <> 'completed' OR ${table.completedAt} IS NOT NULL)`,
    ),
    check(
      "tasks_archive_timestamp_consistency",
      sql`(${table.status} <> 'archived' OR ${table.archivedAt} IS NOT NULL)`,
    ),
  ],
);
