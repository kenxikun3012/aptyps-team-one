CREATE TYPE "public"."discussion_group_join_policy" AS ENUM('open', 'approval', 'invite_only');--> statement-breakpoint
CREATE TYPE "public"."discussion_group_visibility" AS ENUM('public', 'private');--> statement-breakpoint
CREATE TYPE "public"."discussion_invite_status" AS ENUM('pending', 'accepted', 'declined', 'expired');--> statement-breakpoint
CREATE TYPE "public"."discussion_member_role" AS ENUM('owner', 'admin', 'member');--> statement-breakpoint
CREATE TYPE "public"."discussion_member_status" AS ENUM('active', 'pending', 'invited', 'blocked');--> statement-breakpoint
CREATE TYPE "public"."discussion_message_type" AS ENUM('text', 'image', 'system');--> statement-breakpoint
CREATE TABLE "discussion_group_invites" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"group_id" uuid NOT NULL,
	"inviter_id" uuid NOT NULL,
	"invitee_id" uuid NOT NULL,
	"status" "discussion_invite_status" DEFAULT 'pending' NOT NULL,
	"expires_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "discussion_group_members" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"group_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"role" "discussion_member_role" DEFAULT 'member' NOT NULL,
	"status" "discussion_member_status" DEFAULT 'active' NOT NULL,
	"joined_at" timestamp with time zone,
	"last_read_message_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "discussion_groups" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"category" text DEFAULT 'general' NOT NULL,
	"avatar_url" text,
	"cover_url" text,
	"rules" text,
	"visibility" "discussion_group_visibility" DEFAULT 'public' NOT NULL,
	"join_policy" "discussion_group_join_policy" DEFAULT 'open' NOT NULL,
	"owner_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "discussion_groups_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "discussion_message_reactions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"message_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"emoji" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "discussion_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"group_id" uuid NOT NULL,
	"sender_id" uuid NOT NULL,
	"body" text,
	"message_type" "discussion_message_type" DEFAULT 'text' NOT NULL,
	"image_url" text,
	"image_key" text,
	"reply_to_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "discussion_group_invites" ADD CONSTRAINT "discussion_group_invites_group_id_discussion_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."discussion_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "discussion_group_invites" ADD CONSTRAINT "discussion_group_invites_inviter_id_users_id_fk" FOREIGN KEY ("inviter_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "discussion_group_invites" ADD CONSTRAINT "discussion_group_invites_invitee_id_users_id_fk" FOREIGN KEY ("invitee_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "discussion_group_members" ADD CONSTRAINT "discussion_group_members_group_id_discussion_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."discussion_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "discussion_group_members" ADD CONSTRAINT "discussion_group_members_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "discussion_groups" ADD CONSTRAINT "discussion_groups_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "discussion_message_reactions" ADD CONSTRAINT "discussion_message_reactions_message_id_discussion_messages_id_fk" FOREIGN KEY ("message_id") REFERENCES "public"."discussion_messages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "discussion_message_reactions" ADD CONSTRAINT "discussion_message_reactions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "discussion_messages" ADD CONSTRAINT "discussion_messages_group_id_discussion_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."discussion_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "discussion_messages" ADD CONSTRAINT "discussion_messages_sender_id_users_id_fk" FOREIGN KEY ("sender_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "discussion_group_invites_pending_idx" ON "discussion_group_invites" USING btree ("group_id","invitee_id","status");--> statement-breakpoint
CREATE INDEX "discussion_group_invites_invitee_idx" ON "discussion_group_invites" USING btree ("invitee_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "discussion_group_members_group_user_idx" ON "discussion_group_members" USING btree ("group_id","user_id");--> statement-breakpoint
CREATE INDEX "discussion_group_members_user_idx" ON "discussion_group_members" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "discussion_group_members_status_idx" ON "discussion_group_members" USING btree ("group_id","status");--> statement-breakpoint
CREATE INDEX "discussion_groups_category_idx" ON "discussion_groups" USING btree ("category");--> statement-breakpoint
CREATE INDEX "discussion_groups_owner_idx" ON "discussion_groups" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "discussion_groups_updated_idx" ON "discussion_groups" USING btree ("updated_at");--> statement-breakpoint
CREATE UNIQUE INDEX "discussion_message_reactions_unique_idx" ON "discussion_message_reactions" USING btree ("message_id","user_id","emoji");--> statement-breakpoint
CREATE INDEX "discussion_message_reactions_message_idx" ON "discussion_message_reactions" USING btree ("message_id");--> statement-breakpoint
CREATE INDEX "discussion_messages_group_created_idx" ON "discussion_messages" USING btree ("group_id","created_at");--> statement-breakpoint
CREATE INDEX "discussion_messages_sender_idx" ON "discussion_messages" USING btree ("sender_id");