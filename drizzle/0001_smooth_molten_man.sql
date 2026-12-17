CREATE TYPE "public"."room_participant_role" AS ENUM('host', 'speaker', 'listener');--> statement-breakpoint
CREATE TYPE "public"."speaker_request_status" AS ENUM('pending', 'approved', 'rejected', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."voice_room_status" AS ENUM('live', 'ended');--> statement-breakpoint
CREATE TABLE "room_participants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"room_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"agora_uid" integer NOT NULL,
	"role" "room_participant_role" NOT NULL,
	"is_muted" boolean DEFAULT true NOT NULL,
	"joined_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "speaker_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"room_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"status" "speaker_request_status" DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "voice_rooms" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"host_id" uuid NOT NULL,
	"agora_channel" text NOT NULL,
	"category" text DEFAULT 'community' NOT NULL,
	"status" "voice_room_status" DEFAULT 'live' NOT NULL,
	"is_private" boolean DEFAULT false NOT NULL,
	"max_participants" integer DEFAULT 100 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ended_at" timestamp with time zone,
	CONSTRAINT "voice_rooms_agora_channel_unique" UNIQUE("agora_channel")
);
--> statement-breakpoint
ALTER TABLE "room_participants" ADD CONSTRAINT "room_participants_room_id_voice_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "public"."voice_rooms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "room_participants" ADD CONSTRAINT "room_participants_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "speaker_requests" ADD CONSTRAINT "speaker_requests_room_id_voice_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "public"."voice_rooms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "speaker_requests" ADD CONSTRAINT "speaker_requests_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "voice_rooms" ADD CONSTRAINT "voice_rooms_host_id_users_id_fk" FOREIGN KEY ("host_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "room_participants_room_user_idx" ON "room_participants" USING btree ("room_id","user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "room_participants_room_agora_uid_idx" ON "room_participants" USING btree ("room_id","agora_uid");--> statement-breakpoint
CREATE INDEX "room_participants_room_role_idx" ON "room_participants" USING btree ("room_id","role");--> statement-breakpoint
CREATE UNIQUE INDEX "speaker_requests_room_user_status_idx" ON "speaker_requests" USING btree ("room_id","user_id","status");--> statement-breakpoint
CREATE INDEX "speaker_requests_room_status_idx" ON "speaker_requests" USING btree ("room_id","status","created_at");--> statement-breakpoint
CREATE INDEX "voice_rooms_status_created_idx" ON "voice_rooms" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "voice_rooms_host_idx" ON "voice_rooms" USING btree ("host_id");