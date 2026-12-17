export function uidForUser(userId: string, roomId = "", salt = 0) {
  const input = `${roomId}:${userId}:${salt}`.replaceAll("-", "");
  let hash = 2_166_136_261;
  for (const character of input) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 16_777_619);
  }
  return (hash >>> 0) % 2_147_483_646 + 1;
}
