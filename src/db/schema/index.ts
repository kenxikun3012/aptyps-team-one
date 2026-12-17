import { boolean, integer, index, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { communityRooms } from "@/lib/community";

export const userRole = pgEnum("user_role", ["learner", "instructor", "admin"]);
export const profileVisibility = pgEnum("profile_visibility", ["public", "members_only", "private"]);
export const voiceRoomStatus = pgEnum("voice_room_status", ["live", "ended"]);
export const roomParticipantRole = pgEnum("room_participant_role", ["host", "speaker", "listener"]);
export const speakerRequestStatus = pgEnum("speaker_request_status", ["pending", "approved", "rejected", "cancelled"]);
export const communityRoom = pgEnum("community_room", communityRooms);

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull().unique(),
  role: userRole("role").default("learner").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const profiles = pgTable("profiles", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull().unique(),
  displayName: text("display_name").notNull(),
  bio: text("bio"),
  preferredLanguage: text("preferred_language").default("my").notNull(),
  visibility: profileVisibility("visibility").default("members_only").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const skills = pgTable("skills", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull().unique(),
  category: text("category").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
});

export const userSkills = pgTable("user_skills", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  skillId: uuid("skill_id").references(() => skills.id, { onDelete: "cascade" }).notNull(),
  proficiency: integer("proficiency").default(1).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const voiceRooms = pgTable("voice_rooms", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  hostId: uuid("host_id").references(() => users.id, { onDelete: "restrict" }).notNull(),
  agoraChannel: text("agora_channel").notNull().unique(),
  category: text("category").notNull().default("community"),
  status: voiceRoomStatus("status").default("live").notNull(),
  isPrivate: boolean("is_private").default(false).notNull(),
  maxParticipants: integer("max_participants").default(100).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  endedAt: timestamp("ended_at", { withTimezone: true }),
}, (table) => [
  index("voice_rooms_status_created_idx").on(table.status, table.createdAt),
  index("voice_rooms_host_idx").on(table.hostId),
]);

export const roomParticipants = pgTable("room_participants", {
  id: uuid("id").defaultRandom().primaryKey(),
  roomId: uuid("room_id").references(() => voiceRooms.id, { onDelete: "cascade" }).notNull(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  agoraUid: integer("agora_uid").notNull(),
  role: roomParticipantRole("role").notNull(),
  isMuted: boolean("is_muted").default(true).notNull(),
  joinedAt: timestamp("joined_at", { withTimezone: true }).defaultNow().notNull(),
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  uniqueIndex("room_participants_room_user_idx").on(table.roomId, table.userId),
  uniqueIndex("room_participants_room_agora_uid_idx").on(table.roomId, table.agoraUid),
  index("room_participants_room_role_idx").on(table.roomId, table.role),
]);

export const speakerRequests = pgTable("speaker_requests", {
  id: uuid("id").defaultRandom().primaryKey(),
  roomId: uuid("room_id").references(() => voiceRooms.id, { onDelete: "cascade" }).notNull(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  status: speakerRequestStatus("status").default("pending").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  uniqueIndex("speaker_requests_room_user_status_idx").on(table.roomId, table.userId, table.status),
  index("speaker_requests_room_status_idx").on(table.roomId, table.status, table.createdAt),
]);

export const communityPosts = pgTable("community_posts", {
  id: uuid("id").defaultRandom().primaryKey(),
  authorId: uuid("author_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  authorName: text("author_name").notNull(),
  isAnonymous: boolean("is_anonymous").default(false).notNull(),
  room: communityRoom("room").notNull(),
  body: text("body").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
}, (table) => [
  index("community_posts_feed_idx").on(table.deletedAt, table.createdAt),
  index("community_posts_room_idx").on(table.room),
]);

export const postLikes = pgTable("post_likes", {
  id: uuid("id").defaultRandom().primaryKey(),
  postId: uuid("post_id").references(() => communityPosts.id, { onDelete: "cascade" }).notNull(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  uniqueIndex("post_likes_post_user_idx").on(table.postId, table.userId),
]);

export const postComments = pgTable("post_comments", {
  id: uuid("id").defaultRandom().primaryKey(),
  postId: uuid("post_id").references(() => communityPosts.id, { onDelete: "cascade" }).notNull(),
  authorId: uuid("author_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  authorName: text("author_name").notNull(),
  isAnonymous: boolean("is_anonymous").default(false).notNull(),
  body: text("body").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
}, (table) => [
  index("post_comments_post_created_idx").on(table.postId, table.createdAt),
]);
