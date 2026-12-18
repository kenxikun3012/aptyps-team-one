CREATE TYPE "public"."identity_profile_type" AS ENUM('main', 'secondary');--> statement-breakpoint
CREATE TYPE "public"."profile_gender" AS ENUM('female', 'male');--> statement-breakpoint
CREATE TABLE "secondary_profiles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_user_id" uuid NOT NULL,
	"display_name" text NOT NULL,
	"avatar_preset" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "secondary_profiles_owner_user_id_unique" UNIQUE("owner_user_id")
);
--> statement-breakpoint
ALTER TABLE "discussion_group_members" ADD COLUMN "profile_type" "identity_profile_type" DEFAULT 'main' NOT NULL;--> statement-breakpoint
ALTER TABLE "discussion_group_members" ADD COLUMN "secondary_profile_id" uuid;--> statement-breakpoint
ALTER TABLE "discussion_messages" ADD COLUMN "profile_type" "identity_profile_type" DEFAULT 'main' NOT NULL;--> statement-breakpoint
ALTER TABLE "discussion_messages" ADD COLUMN "secondary_profile_id" uuid;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "professional_title" text;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "phone" text;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "gender" "profile_gender";--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "avatar_key" text;--> statement-breakpoint
ALTER TABLE "room_participants" ADD COLUMN "profile_type" "identity_profile_type" DEFAULT 'main' NOT NULL;--> statement-breakpoint
ALTER TABLE "room_participants" ADD COLUMN "secondary_profile_id" uuid;--> statement-breakpoint
ALTER TABLE "secondary_profiles" ADD CONSTRAINT "secondary_profiles_owner_user_id_users_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "secondary_profiles_owner_idx" ON "secondary_profiles" USING btree ("owner_user_id");--> statement-breakpoint
ALTER TABLE "discussion_group_members" ADD CONSTRAINT "discussion_group_members_secondary_profile_id_secondary_profiles_id_fk" FOREIGN KEY ("secondary_profile_id") REFERENCES "public"."secondary_profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "discussion_messages" ADD CONSTRAINT "discussion_messages_secondary_profile_id_secondary_profiles_id_fk" FOREIGN KEY ("secondary_profile_id") REFERENCES "public"."secondary_profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "room_participants" ADD CONSTRAINT "room_participants_secondary_profile_id_secondary_profiles_id_fk" FOREIGN KEY ("secondary_profile_id") REFERENCES "public"."secondary_profiles"("id") ON DELETE set null ON UPDATE no action;