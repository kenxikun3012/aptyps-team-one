CREATE TYPE "public"."connection_status" AS ENUM('pending', 'accepted', 'declined', 'cancelled', 'blocked');--> statement-breakpoint
CREATE TYPE "public"."user_skill_source" AS ENUM('manual', 'academy');--> statement-breakpoint
CREATE TABLE "academy_course_skills" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"course_id" text NOT NULL,
	"skill_id" uuid NOT NULL,
	"position" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "academy_courses" (
	"id" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"title_my" text NOT NULL,
	"instructor" text NOT NULL,
	"level" text NOT NULL,
	"level_my" text NOT NULL,
	"duration" integer NOT NULL,
	"category" text NOT NULL,
	"category_my" text NOT NULL,
	"description" text NOT NULL,
	"description_my" text NOT NULL,
	"details" text NOT NULL,
	"details_my" text NOT NULL,
	"objectives" jsonb NOT NULL,
	"objectives_my" jsonb NOT NULL,
	"image" text NOT NULL,
	"is_published" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "academy_lesson_progress" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"lesson_id" text NOT NULL,
	"completed_at" timestamp with time zone,
	"last_accessed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "academy_lessons" (
	"id" text PRIMARY KEY NOT NULL,
	"course_id" text NOT NULL,
	"position" integer NOT NULL,
	"title" text NOT NULL,
	"title_my" text NOT NULL,
	"reading_minutes" integer DEFAULT 5 NOT NULL,
	"content" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "private_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"connection_id" uuid NOT NULL,
	"sender_id" uuid NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_connections" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_a_id" uuid NOT NULL,
	"user_b_id" uuid NOT NULL,
	"requested_by_id" uuid NOT NULL,
	"status" "connection_status" DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_enrollments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"course_id" text NOT NULL,
	"enrolled_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_accessed_lesson_id" text,
	"last_accessed_at" timestamp with time zone,
	"completed_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "professional_title" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "interests" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "avatar_data_url" text;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "skill_profile" jsonb;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "public_achievement_course_ids" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "skills" ADD COLUMN "name_my" text;--> statement-breakpoint
ALTER TABLE "user_skills" ADD COLUMN "source" "user_skill_source" DEFAULT 'manual' NOT NULL;--> statement-breakpoint
ALTER TABLE "user_skills" ADD COLUMN "source_course_id" text;--> statement-breakpoint
ALTER TABLE "academy_course_skills" ADD CONSTRAINT "academy_course_skills_course_id_academy_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."academy_courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "academy_course_skills" ADD CONSTRAINT "academy_course_skills_skill_id_skills_id_fk" FOREIGN KEY ("skill_id") REFERENCES "public"."skills"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "academy_lesson_progress" ADD CONSTRAINT "academy_lesson_progress_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "academy_lesson_progress" ADD CONSTRAINT "academy_lesson_progress_lesson_id_academy_lessons_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "public"."academy_lessons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "academy_lessons" ADD CONSTRAINT "academy_lessons_course_id_academy_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."academy_courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "private_messages" ADD CONSTRAINT "private_messages_connection_id_user_connections_id_fk" FOREIGN KEY ("connection_id") REFERENCES "public"."user_connections"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "private_messages" ADD CONSTRAINT "private_messages_sender_id_users_id_fk" FOREIGN KEY ("sender_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_connections" ADD CONSTRAINT "user_connections_user_a_id_users_id_fk" FOREIGN KEY ("user_a_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_connections" ADD CONSTRAINT "user_connections_user_b_id_users_id_fk" FOREIGN KEY ("user_b_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_connections" ADD CONSTRAINT "user_connections_requested_by_id_users_id_fk" FOREIGN KEY ("requested_by_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_enrollments" ADD CONSTRAINT "user_enrollments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_enrollments" ADD CONSTRAINT "user_enrollments_course_id_academy_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."academy_courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "academy_course_skills_course_skill_idx" ON "academy_course_skills" USING btree ("course_id","skill_id");--> statement-breakpoint
CREATE INDEX "academy_course_skills_skill_idx" ON "academy_course_skills" USING btree ("skill_id");--> statement-breakpoint
CREATE UNIQUE INDEX "academy_lesson_progress_user_lesson_idx" ON "academy_lesson_progress" USING btree ("user_id","lesson_id");--> statement-breakpoint
CREATE INDEX "academy_lesson_progress_user_idx" ON "academy_lesson_progress" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "academy_lessons_course_position_idx" ON "academy_lessons" USING btree ("course_id","position");--> statement-breakpoint
CREATE INDEX "academy_lessons_course_idx" ON "academy_lessons" USING btree ("course_id");--> statement-breakpoint
CREATE INDEX "private_messages_connection_created_idx" ON "private_messages" USING btree ("connection_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "user_connections_pair_idx" ON "user_connections" USING btree ("user_a_id","user_b_id");--> statement-breakpoint
CREATE INDEX "user_connections_user_a_status_idx" ON "user_connections" USING btree ("user_a_id","status");--> statement-breakpoint
CREATE INDEX "user_connections_user_b_status_idx" ON "user_connections" USING btree ("user_b_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "user_enrollments_user_course_idx" ON "user_enrollments" USING btree ("user_id","course_id");--> statement-breakpoint
CREATE INDEX "user_enrollments_course_idx" ON "user_enrollments" USING btree ("course_id");--> statement-breakpoint
ALTER TABLE "user_skills" ADD CONSTRAINT "user_skills_source_course_id_academy_courses_id_fk" FOREIGN KEY ("source_course_id") REFERENCES "public"."academy_courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "user_skills_manual_unique_idx" ON "user_skills" USING btree ("user_id","skill_id") WHERE "user_skills"."source" = 'manual';--> statement-breakpoint
CREATE UNIQUE INDEX "user_skills_academy_unique_idx" ON "user_skills" USING btree ("user_id","skill_id","source_course_id") WHERE "user_skills"."source" = 'academy';--> statement-breakpoint
CREATE INDEX "user_skills_user_source_idx" ON "user_skills" USING btree ("user_id","source");