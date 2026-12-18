CREATE TABLE "bestie_conversations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"title" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bestie_memories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"memory_type" text DEFAULT 'user_note' NOT NULL,
	"content" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bestie_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"conversation_id" uuid NOT NULL,
	"role" text NOT NULL,
	"content" text NOT NULL,
	"model" text,
	"input_tokens" integer,
	"output_tokens" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bestie_preferences" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"preferred_name" text DEFAULT '' NOT NULL,
	"preferred_language" text DEFAULT 'auto' NOT NULL,
	"companion_enabled" boolean DEFAULT true NOT NULL,
	"memory_enabled" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "bestie_conversations" ADD CONSTRAINT "bestie_conversations_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bestie_memories" ADD CONSTRAINT "bestie_memories_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bestie_messages" ADD CONSTRAINT "bestie_messages_conversation_id_bestie_conversations_id_fk" FOREIGN KEY ("conversation_id") REFERENCES "public"."bestie_conversations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bestie_preferences" ADD CONSTRAINT "bestie_preferences_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "bestie_conversations_user_idx" ON "bestie_conversations" USING btree ("user_id","updated_at");--> statement-breakpoint
CREATE INDEX "bestie_memories_user_idx" ON "bestie_memories" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "bestie_messages_conversation_idx" ON "bestie_messages" USING btree ("conversation_id","created_at");