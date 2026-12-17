import { RtcTokenBuilder } from "agora-token";

const TOKEN_TTL_SECONDS = 60 * 60;

export function createAgoraToken(channel: string, uid: number, canPublish: boolean) {
  const appId = process.env.NEXT_PUBLIC_AGORA_APP_ID;
  const certificate = process.env.AGORA_APP_CERTIFICATE;
  if (!appId || !certificate) throw new Error("Agora server credentials are not configured.");

  const now = Math.floor(Date.now() / 1000);
  const expiresAt = now + TOKEN_TTL_SECONDS;
  const publishAt = canPublish ? expiresAt : 0;
  return {
    token: RtcTokenBuilder.buildTokenWithUidAndPrivilege(
      appId,
      certificate,
      channel,
      uid,
      TOKEN_TTL_SECONDS,
      TOKEN_TTL_SECONDS,
      publishAt,
      0,
      0,
    ),
    expiresAt,
    appId,
  };
}
