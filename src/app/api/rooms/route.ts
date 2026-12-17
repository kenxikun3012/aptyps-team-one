import { NextResponse } from "next/server";
import { and, desc, eq, ilike, or } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { roomParticipants, voiceRooms } from "@/db/schema";
import { resolveDisplayNames } from "@/lib/member-names";
import { badRequest, requireAuthenticatedUser, uidForUser } from "@/lib/voice-rooms";

const createRoomSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(500).default(""),
  category: z.string().trim().min(2).max(40).default("community"),
  isPrivate: z.boolean().default(false),
  maxParticipants: z.number().int().min(2).max(1000).default(100),
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q")?.trim();
  const category = searchParams.get("category")?.trim();
  const user = await requireAuthenticatedUser();
  const visibility = "response" in user
    ? eq(voiceRooms.isPrivate, false)
    : or(eq(voiceRooms.isPrivate, false), eq(voiceRooms.hostId, user.user.id));
  const filters = [eq(voiceRooms.status, "live"), visibility];
  if (category && category.toLowerCase() !== "all") filters.push(eq(voiceRooms.category, category));
  if (query) filters.push(or(ilike(voiceRooms.name, `%${query}%`), ilike(voiceRooms.description, `%${query}%`), ilike(voiceRooms.category, `%${query}%`))!);

  const rooms = await getDb().select({
    id: voiceRooms.id,
    name: voiceRooms.name,
    description: voiceRooms.description,
    hostId: voiceRooms.hostId,
    groupId: voiceRooms.groupId,
    category: voiceRooms.category,
    status: voiceRooms.status,
    isPrivate: voiceRooms.isPrivate,
    maxParticipants: voiceRooms.maxParticipants,
    createdAt: voiceRooms.createdAt,
  }).from(voiceRooms).where(and(...filters)).orderBy(desc(voiceRooms.createdAt));

  const hostNames = await resolveDisplayNames(rooms.map((room) => room.hostId));
  const counts = await Promise.all(rooms.map(async (room) => {
    const participants = await getDb().select({ role: roomParticipants.role, userId: roomParticipants.userId })
      .from(roomParticipants).where(eq(roomParticipants.roomId, room.id));
    const speakerIds = participants.filter((p) => p.role !== "listener").map((p) => p.userId);
    const speakerNamesMap = await resolveDisplayNames(speakerIds.slice(0, 4));
    return {
      ...room,
      hostName: hostNames[room.hostId] ?? "Host",
      speakerNames: speakerIds.slice(0, 4).map((id) => speakerNamesMap[id] ?? "Speaker"),
      speakers: speakerIds.length,
      listeners: participants.filter((participant) => participant.role === "listener").length,
    };
  }));
  return NextResponse.json({ rooms: counts });
}

export async function POST(request: Request) {
  const auth = await requireAuthenticatedUser();
  if ("response" in auth) return auth.response;

  const parsed = createRoomSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest("Please provide a valid room name and settings.");

  const roomId = crypto.randomUUID();
  const agoraChannel = `heridea-${roomId.replaceAll("-", "").slice(0, 32)}`;
  const db = getDb();
  const room = await db.transaction(async (tx) => {
    const [created] = await tx.insert(voiceRooms).values({
      id: roomId,
      name: parsed.data.name,
      description: parsed.data.description,
      hostId: auth.user.id,
      agoraChannel,
      category: parsed.data.category,
      isPrivate: parsed.data.isPrivate,
      maxParticipants: parsed.data.maxParticipants,
    }).returning();
    await tx.insert(roomParticipants).values({
      roomId,
      userId: auth.user.id,
      agoraUid: uidForUser(auth.user.id, roomId),
      role: "host",
      isMuted: true,
    });
    return created;
  });
  return NextResponse.json({ room }, { status: 201 });
}
