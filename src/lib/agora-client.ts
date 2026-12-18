"use client";

import AgoraRTC, { type IAgoraRTCClient, type IAgoraRTCRemoteUser, type IMicrophoneAudioTrack } from "agora-rtc-sdk-ng";

export type AgoraVoiceCallbacks = {
  onRemoteUser?: (user: IAgoraRTCRemoteUser) => void;
  onRemoteUserUnpublished?: (user: IAgoraRTCRemoteUser) => void;
  onRemoteUserLeft?: (user: IAgoraRTCRemoteUser) => void;
  onVolumeIndicator?: (speakingUids: Set<string | number>) => void;
  onState?: (state: string) => void;
  onTokenWillExpire?: () => void;
  onTokenDidExpire?: () => void;
  onError?: (error: unknown) => void;
};

export class AgoraVoiceClient {
  private readonly client: IAgoraRTCClient;
  private localTrack: IMicrophoneAudioTrack | null = null;
  private callbacks: AgoraVoiceCallbacks;
  private readonly remoteUsers = new Set<string | number>();
  private microphonePublished = false;
  private remoteAudioMuted = false;

  constructor(callbacks: AgoraVoiceCallbacks = {}) {
    this.callbacks = callbacks;
    this.client = AgoraRTC.createClient({ mode: "live", codec: "vp8" });
    this.client.on("user-published", async (user, mediaType) => {
      if (mediaType !== "audio") return;
      try {
        await this.client.subscribe(user, mediaType);
        user.audioTrack?.setVolume(this.remoteAudioMuted ? 0 : 100);
        user.audioTrack?.play();
        if (!this.remoteUsers.has(user.uid)) {
          this.remoteUsers.add(user.uid);
          this.callbacks.onRemoteUser?.(user);
        }
      } catch (error) {
        this.callbacks.onError?.(error);
      }
    });
    this.client.on("user-unpublished", (user) => {
      this.remoteUsers.delete(user.uid);
      this.callbacks.onRemoteUserUnpublished?.(user);
    });
    this.client.on("user-left", (user) => {
      this.remoteUsers.delete(user.uid);
      this.callbacks.onRemoteUserLeft?.(user);
    });
    this.client.on("volume-indicator", (volumes) => {
      const speaking = new Set<string | number>();
      for (const item of volumes) {
        if (item.level > 5) speaking.add(item.uid);
      }
      this.callbacks.onVolumeIndicator?.(speaking);
    });
    this.client.on("connection-state-change", (cur) => {
      this.callbacks.onState?.(cur);
    });
    this.client.on("token-privilege-will-expire", () => this.callbacks.onTokenWillExpire?.());
    this.client.on("token-privilege-did-expire", () => this.callbacks.onTokenDidExpire?.());
  }

  async join(appId: string, channel: string, token: string, uid: number, role: "host" | "audience") {
    await this.client.setClientRole(role);
    await this.client.join(appId, channel, token, uid);
    try {
      this.client.enableAudioVolumeIndicator();
    } catch {
      // Optional visual indicator; ignore if unsupported in environment.
    }
  }

  setRemoteAudioMuted(muted: boolean) {
    this.remoteAudioMuted = muted;
    for (const user of this.client.remoteUsers) {
      user.audioTrack?.setVolume(muted ? 0 : 100);
    }
  }

  async publishMicrophone() {
    if (!this.localTrack) this.localTrack = await AgoraRTC.createMicrophoneAudioTrack();
    if (!this.microphonePublished) {
      await this.client.publish([this.localTrack]);
      this.microphonePublished = true;
    }
    this.localTrack.setEnabled(true);
  }

  async unpublishMicrophone() {
    if (!this.localTrack) return;
    if (this.microphonePublished) await this.client.unpublish([this.localTrack]);
    this.microphonePublished = false;
    this.localTrack.setEnabled(false);
  }

  async setMuted(muted: boolean) {
    if (!this.localTrack) return;
    await this.localTrack.setEnabled(!muted);
  }

  async becomeAudience() {
    await this.unpublishMicrophone();
    await this.client.setClientRole("audience");
  }

  async becomeHost() {
    await this.client.setClientRole("host");
  }

  async renewToken(token: string) {
    await this.client.renewToken(token);
  }

  async leave() {
    this.localTrack?.stop();
    this.localTrack?.close();
    this.localTrack = null;
    this.microphonePublished = false;
    this.remoteUsers.clear();
    this.client.removeAllListeners();
    await this.client.leave();
  }
}
