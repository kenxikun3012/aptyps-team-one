ALTER TABLE "voice_rooms" ADD COLUMN "group_id" uuid;--> statement-breakpoint
ALTER TABLE "voice_rooms" ADD CONSTRAINT "voice_rooms_group_id_discussion_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."discussion_groups"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "voice_rooms_group_idx" ON "voice_rooms" USING btree ("group_id");