CREATE TYPE "public"."settings_date_format" AS ENUM('YYYY-MM-DD', 'DD/MM/YYYY', 'MM/DD/YYYY');--> statement-breakpoint
CREATE TYPE "public"."settings_theme" AS ENUM('light', 'dark', 'system');--> statement-breakpoint
CREATE TYPE "public"."settings_time_format" AS ENUM('12h', '24h');--> statement-breakpoint
CREATE TYPE "public"."settings_timer_mode" AS ENUM('pomodoro');--> statement-breakpoint
CREATE TABLE "user_settings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"timezone" varchar(64) DEFAULT 'UTC' NOT NULL,
	"theme" "settings_theme" DEFAULT 'system' NOT NULL,
	"time_format" "settings_time_format" DEFAULT '24h' NOT NULL,
	"date_format" "settings_date_format" DEFAULT 'YYYY-MM-DD' NOT NULL,
	"daily_study_goal_minutes" integer DEFAULT 180 NOT NULL,
	"weekly_study_goal_minutes" integer DEFAULT 900 NOT NULL,
	"default_timer_mode" "settings_timer_mode" DEFAULT 'pomodoro' NOT NULL,
	"default_focus_duration_minutes" integer DEFAULT 25 NOT NULL,
	"default_short_break_minutes" integer DEFAULT 5 NOT NULL,
	"default_long_break_minutes" integer DEFAULT 15 NOT NULL,
	"long_break_interval" integer DEFAULT 4 NOT NULL,
	"auto_start_breaks" boolean DEFAULT false NOT NULL,
	"auto_start_focus" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_settings_daily_goal_range" CHECK ("user_settings"."daily_study_goal_minutes" between 0 and 1440),
	CONSTRAINT "user_settings_weekly_goal_range" CHECK ("user_settings"."weekly_study_goal_minutes" between 0 and 10080),
	CONSTRAINT "user_settings_focus_duration_range" CHECK ("user_settings"."default_focus_duration_minutes" between 1 and 180),
	CONSTRAINT "user_settings_short_break_range" CHECK ("user_settings"."default_short_break_minutes" between 1 and 60),
	CONSTRAINT "user_settings_long_break_range" CHECK ("user_settings"."default_long_break_minutes" between 1 and 120),
	CONSTRAINT "user_settings_long_break_interval_range" CHECK ("user_settings"."long_break_interval" between 1 and 12)
);
--> statement-breakpoint
ALTER TABLE "user_settings" ADD CONSTRAINT "user_settings_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
INSERT INTO "user_settings" ("user_id")
SELECT "id" FROM "users";--> statement-breakpoint
CREATE UNIQUE INDEX "user_settings_user_id_unique" ON "user_settings" USING btree ("user_id");
