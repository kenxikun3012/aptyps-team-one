import { boolean, integer, index, jsonb, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { communityRooms } from "@/lib/community";

export const userRole = pgEnum("user_role", ["learner", "instructor", "admin"]);
export const profileVisibility = pgEnum("profile_visibility", ["public", "members_only", "private"]);
export const voiceRoomStatus = pgEnum("voice_room_status", ["live", "ended"]);
export const roomParticipantRole = pgEnum("room_participant_role", ["host", "speaker", "listener"]);
export const speakerRequestStatus = pgEnum("speaker_request_status", ["pending", "approved", "rejected", "cancelled"]);
export const communityRoom = pgEnum("community_room", communityRooms);
export const discussionGroupVisibility = pgEnum("discussion_group_visibility", ["public", "private"]);
export const discussionGroupJoinPolicy = pgEnum("discussion_group_join_policy", ["open", "approval", "invite_only"]);
export const discussionMemberRole = pgEnum("discussion_member_role", ["owner", "admin", "member"]);
export const discussionMemberStatus = pgEnum("discussion_member_status", ["active", "pending", "invited", "blocked"]);
export const discussionMessageType = pgEnum("discussion_message_type", ["text", "image", "system"]);
export const discussionInviteStatus = pgEnum("discussion_invite_status", ["pending", "accepted", "declined", "expired"]);
export const userSkillSource = pgEnum("user_skill_source", ["manual", "academy"]);
export const connectionStatus = pgEnum("connection_status", ["pending", "accepted", "declined", "cancelled", "blocked"]);
export const profileGender = pgEnum("profile_gender", ["female", "male"]);
export const identityProfileType = pgEnum("identity_profile_type", ["main", "secondary"]);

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
  interests: jsonb("interests").$type<string[]>().default(sql`'[]'::jsonb`).notNull(),
  avatarDataUrl: text("avatar_data_url"),
  skillProfile: jsonb("skill_profile").$type<Record<string, unknown>>(),
  publicAchievementCourseIds: jsonb("public_achievement_course_ids").$type<string[]>().default(sql`'[]'::jsonb`).notNull(),
  professionalTitle: text("professional_title"),
  phone: text("phone"),
  gender: profileGender("gender"),
  avatarKey: text("avatar_key"),
  preferredLanguage: text("preferred_language").default("my").notNull(),
  visibility: profileVisibility("visibility").default("members_only").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const secondaryProfiles = pgTable("secondary_profiles", {
  id: uuid("id").defaultRandom().primaryKey(),
  ownerUserId: uuid("owner_user_id").references(() => users.id, { onDelete: "cascade" }).notNull().unique(),
  displayName: text("display_name").notNull(),
  avatarPreset: text("avatar_preset").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  index("secondary_profiles_owner_idx").on(table.ownerUserId),
]);

export const skills = pgTable("skills", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull().unique(),
  nameMy: text("name_my"),
  category: text("category").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
});

export const academyCourses = pgTable("academy_courses", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  titleMy: text("title_my").notNull(),
  instructor: text("instructor").notNull(),
  level: text("level").notNull(),
  levelMy: text("level_my").notNull(),
  duration: integer("duration").notNull(),
  category: text("category").notNull(),
  categoryMy: text("category_my").notNull(),
  description: text("description").notNull(),
  descriptionMy: text("description_my").notNull(),
  details: text("details").notNull(),
  detailsMy: text("details_my").notNull(),
  objectives: jsonb("objectives").$type<string[]>().notNull(),
  objectivesMy: jsonb("objectives_my").$type<string[]>().notNull(),
  image: text("image").notNull(),
  isPublished: boolean("is_published").default(true).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const academyLessons = pgTable("academy_lessons", {
  id: text("id").primaryKey(),
  courseId: text("course_id").references(() => academyCourses.id, { onDelete: "cascade" }).notNull(),
  position: integer("position").notNull(),
  title: text("title").notNull(),
  titleMy: text("title_my").notNull(),
  readingMinutes: integer("reading_minutes").default(5).notNull(),
  content: jsonb("content").$type<Record<string, unknown>>().notNull(),
}, (table) => [
  uniqueIndex("academy_lessons_course_position_idx").on(table.courseId, table.position),
  index("academy_lessons_course_idx").on(table.courseId),
]);

export const academyCourseSkills = pgTable("academy_course_skills", {
  id: uuid("id").defaultRandom().primaryKey(),
  courseId: text("course_id").references(() => academyCourses.id, { onDelete: "cascade" }).notNull(),
  skillId: uuid("skill_id").references(() => skills.id, { onDelete: "cascade" }).notNull(),
  position: integer("position").default(0).notNull(),
}, (table) => [
  uniqueIndex("academy_course_skills_course_skill_idx").on(table.courseId, table.skillId),
  index("academy_course_skills_skill_idx").on(table.skillId),
]);

export const userEnrollments = pgTable("user_enrollments", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  courseId: text("course_id").references(() => academyCourses.id, { onDelete: "cascade" }).notNull(),
  enrolledAt: timestamp("enrolled_at", { withTimezone: true }).defaultNow().notNull(),
  lastAccessedLessonId: text("last_accessed_lesson_id"),
  lastAccessedAt: timestamp("last_accessed_at", { withTimezone: true }),
  completedAt: timestamp("completed_at", { withTimezone: true }),
}, (table) => [
  uniqueIndex("user_enrollments_user_course_idx").on(table.userId, table.courseId),
  index("user_enrollments_course_idx").on(table.courseId),
]);

export const academyLessonProgress = pgTable("academy_lesson_progress", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  lessonId: text("lesson_id").references(() => academyLessons.id, { onDelete: "cascade" }).notNull(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  lastAccessedAt: timestamp("last_accessed_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  uniqueIndex("academy_lesson_progress_user_lesson_idx").on(table.userId, table.lessonId),
  index("academy_lesson_progress_user_idx").on(table.userId),
]);

export const userSkills = pgTable("user_skills", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  skillId: uuid("skill_id").references(() => skills.id, { onDelete: "cascade" }).notNull(),
  source: userSkillSource("source").default("manual").notNull(),
  sourceCourseId: text("source_course_id").references(() => academyCourses.id, { onDelete: "cascade" }),
  proficiency: integer("proficiency").default(1).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  uniqueIndex("user_skills_manual_unique_idx").on(table.userId, table.skillId).where(sql`${table.source} = 'manual'`),
  uniqueIndex("user_skills_academy_unique_idx").on(table.userId, table.skillId, table.sourceCourseId).where(sql`${table.source} = 'academy'`),
  index("user_skills_user_source_idx").on(table.userId, table.source),
]);

export const userConnections = pgTable("user_connections", {
  id: uuid("id").defaultRandom().primaryKey(),
  userAId: uuid("user_a_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  userBId: uuid("user_b_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  requestedById: uuid("requested_by_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  status: connectionStatus("status").default("pending").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  uniqueIndex("user_connections_pair_idx").on(table.userAId, table.userBId),
  index("user_connections_user_a_status_idx").on(table.userAId, table.status),
  index("user_connections_user_b_status_idx").on(table.userBId, table.status),
]);

export const privateMessages = pgTable("private_messages", {
  id: uuid("id").defaultRandom().primaryKey(),
  connectionId: uuid("connection_id").references(() => userConnections.id, { onDelete: "cascade" }).notNull(),
  senderId: uuid("sender_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  body: text("body").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  index("private_messages_connection_created_idx").on(table.connectionId, table.createdAt),
]);

export const discussionGroups = pgTable("discussion_groups", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description").notNull().default(""),
  category: text("category").notNull().default("general"),
  avatarUrl: text("avatar_url"),
  coverUrl: text("cover_url"),
  rules: text("rules"),
  visibility: discussionGroupVisibility("visibility").default("public").notNull(),
  joinPolicy: discussionGroupJoinPolicy("join_policy").default("open").notNull(),
  ownerId: uuid("owner_id").references(() => users.id, { onDelete: "restrict" }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
}, (table) => [
  index("discussion_groups_category_idx").on(table.category),
  index("discussion_groups_owner_idx").on(table.ownerId),
  index("discussion_groups_updated_idx").on(table.updatedAt),
]);

export const discussionGroupMembers = pgTable("discussion_group_members", {
  id: uuid("id").defaultRandom().primaryKey(),
  groupId: uuid("group_id").references(() => discussionGroups.id, { onDelete: "cascade" }).notNull(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  role: discussionMemberRole("role").default("member").notNull(),
  status: discussionMemberStatus("status").default("active").notNull(),
  profileType: identityProfileType("profile_type").default("main").notNull(),
  secondaryProfileId: uuid("secondary_profile_id").references(() => secondaryProfiles.id, { onDelete: "set null" }),
  joinedAt: timestamp("joined_at", { withTimezone: true }),
  lastReadMessageId: uuid("last_read_message_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  uniqueIndex("discussion_group_members_group_user_idx").on(table.groupId, table.userId),
  index("discussion_group_members_user_idx").on(table.userId),
  index("discussion_group_members_status_idx").on(table.groupId, table.status),
]);

export const discussionMessages = pgTable("discussion_messages", {
  id: uuid("id").defaultRandom().primaryKey(),
  groupId: uuid("group_id").references(() => discussionGroups.id, { onDelete: "cascade" }).notNull(),
  senderId: uuid("sender_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  body: text("body"),
  messageType: discussionMessageType("message_type").default("text").notNull(),
  imageUrl: text("image_url"),
  imageKey: text("image_key"),
  replyToId: uuid("reply_to_id"),
  profileType: identityProfileType("profile_type").default("main").notNull(),
  secondaryProfileId: uuid("secondary_profile_id").references(() => secondaryProfiles.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
}, (table) => [
  index("discussion_messages_group_created_idx").on(table.groupId, table.createdAt),
  index("discussion_messages_sender_idx").on(table.senderId),
]);

export const discussionMessageReactions = pgTable("discussion_message_reactions", {
  id: uuid("id").defaultRandom().primaryKey(),
  messageId: uuid("message_id").references(() => discussionMessages.id, { onDelete: "cascade" }).notNull(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  emoji: text("emoji").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  uniqueIndex("discussion_message_reactions_unique_idx").on(table.messageId, table.userId, table.emoji),
  index("discussion_message_reactions_message_idx").on(table.messageId),
]);

export const discussionGroupInvites = pgTable("discussion_group_invites", {
  id: uuid("id").defaultRandom().primaryKey(),
  groupId: uuid("group_id").references(() => discussionGroups.id, { onDelete: "cascade" }).notNull(),
  inviterId: uuid("inviter_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  inviteeId: uuid("invitee_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  status: discussionInviteStatus("status").default("pending").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  uniqueIndex("discussion_group_invites_pending_idx").on(table.groupId, table.inviteeId, table.status),
  index("discussion_group_invites_invitee_idx").on(table.inviteeId, table.status),
]);

export const voiceRooms = pgTable("voice_rooms", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  coverUrl: text("cover_url"),
  hostId: uuid("host_id").references(() => users.id, { onDelete: "restrict" }).notNull(),
  groupId: uuid("group_id").references(() => discussionGroups.id, { onDelete: "set null" }),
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
  index("voice_rooms_group_idx").on(table.groupId),
]);

export const roomParticipants = pgTable("room_participants", {
  id: uuid("id").defaultRandom().primaryKey(),
  roomId: uuid("room_id").references(() => voiceRooms.id, { onDelete: "cascade" }).notNull(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  agoraUid: integer("agora_uid").notNull(),
  role: roomParticipantRole("role").notNull(),
  isMuted: boolean("is_muted").default(true).notNull(),
  profileType: identityProfileType("profile_type").default("main").notNull(),
  secondaryProfileId: uuid("secondary_profile_id").references(() => secondaryProfiles.id, { onDelete: "set null" }),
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

export const bestieConversations = pgTable("bestie_conversations", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, t => [index("bestie_conversations_user_idx").on(t.userId, t.updatedAt)]);
export const bestieMessages = pgTable("bestie_messages", {
  id: uuid("id").defaultRandom().primaryKey(),
  conversationId: uuid("conversation_id").notNull().references(() => bestieConversations.id, { onDelete: "cascade" }),
  role: text("role").notNull(),
  content: text("content").notNull(),
  model: text("model"),
  inputTokens: integer("input_tokens"),
  outputTokens: integer("output_tokens"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, t => [index("bestie_messages_conversation_idx").on(t.conversationId, t.createdAt)]);
export const bestiePreferences = pgTable("bestie_preferences", {
  userId: uuid("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  preferredName: text("preferred_name").notNull().default(""),
  preferredLanguage: text("preferred_language").notNull().default("auto"),
  companionEnabled: boolean("companion_enabled").notNull().default(true),
  memoryEnabled: boolean("memory_enabled").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});
export const bestieMemories = pgTable("bestie_memories", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  memoryType: text("memory_type").notNull().default("user_note"),
  content: text("content").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, t => [index("bestie_memories_user_idx").on(t.userId)]);
