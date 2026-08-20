CREATE TYPE "public"."subject_color" AS ENUM('forest', 'blue', 'violet', 'amber', 'rose', 'slate');--> statement-breakpoint
CREATE TYPE "public"."subject_icon" AS ENUM('general', 'book', 'code', 'language', 'science', 'design');--> statement-breakpoint
CREATE TYPE "public"."task_priority" AS ENUM('low', 'medium', 'high');--> statement-breakpoint
CREATE TYPE "public"."task_status" AS ENUM('active', 'completed', 'archived');--> statement-breakpoint
CREATE TABLE "subjects" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" varchar(80) NOT NULL,
	"description" varchar(500),
	"icon" "subject_icon" DEFAULT 'general' NOT NULL,
	"color" "subject_color" DEFAULT 'forest' NOT NULL,
	"is_archived" boolean DEFAULT false NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"archived_at" timestamp with time zone,
	CONSTRAINT "subjects_sort_order_nonnegative" CHECK ("subjects"."sort_order" >= 0)
);
--> statement-breakpoint
CREATE TABLE "tasks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"subject_id" uuid,
	"title" varchar(160) NOT NULL,
	"description" varchar(2000),
	"status" "task_status" DEFAULT 'active' NOT NULL,
	"priority" "task_priority" DEFAULT 'medium' NOT NULL,
	"due_date" date,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone,
	"archived_at" timestamp with time zone,
	CONSTRAINT "tasks_sort_order_nonnegative" CHECK ("tasks"."sort_order" >= 0),
	CONSTRAINT "tasks_completion_timestamp_consistency" CHECK (("tasks"."status" <> 'completed' OR "tasks"."completed_at" IS NOT NULL)),
	CONSTRAINT "tasks_archive_timestamp_consistency" CHECK (("tasks"."status" <> 'archived' OR "tasks"."archived_at" IS NOT NULL))
);
--> statement-breakpoint
ALTER TABLE "subjects" ADD CONSTRAINT "subjects_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_subject_id_subjects_id_fk" FOREIGN KEY ("subject_id") REFERENCES "public"."subjects"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "subjects_user_name_unique" ON "subjects" USING btree ("user_id",lower("name"));--> statement-breakpoint
CREATE INDEX "subjects_user_id_index" ON "subjects" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "subjects_user_archived_index" ON "subjects" USING btree ("user_id","is_archived");--> statement-breakpoint
CREATE INDEX "subjects_user_sort_order_index" ON "subjects" USING btree ("user_id","sort_order");--> statement-breakpoint
CREATE INDEX "tasks_user_id_index" ON "tasks" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "tasks_user_status_index" ON "tasks" USING btree ("user_id","status");--> statement-breakpoint
CREATE INDEX "tasks_user_subject_index" ON "tasks" USING btree ("user_id","subject_id");--> statement-breakpoint
CREATE INDEX "tasks_user_due_date_index" ON "tasks" USING btree ("user_id","due_date");--> statement-breakpoint
CREATE INDEX "tasks_user_sort_order_index" ON "tasks" USING btree ("user_id","sort_order");