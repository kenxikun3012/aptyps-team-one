"use client";

import AgoraRTC, { type IAgoraRTCClient, type IAgoraRTCRemoteUser, type IMicrophoneAudioTrack } from "agora-rtc-sdk-ng";

export type AgoraVoiceCallbacks = {
  onRemoteUser?: (user: IAgoraRTCRemoteUser) => void;
  onRemoteUserLeft?: (user: IAgoraRTCRemoteUser) => void;
  onState?: (state: string) => void;
  onError?: (error: unknown) => void;
};

export class AgoraVoiceClient {
  private readonly client: IAgoraRTCClient;
  private localTrack: IMicrophoneAudioTrack | null = null;
  private callbacks: AgoraVoiceCallbacks;

  constructor(callbacks: AgoraVoiceCallbacks = {}) {
    this.callbacks = callbacks;
    this.client = AgoraRTC.createClient({ mode: "live", codec: "vp8" });
    this.client.on("user-published", async (user, mediaType) => {
      if (mediaType !== "audio") return;
      try {
        await this.client.subscribe(user, mediaType);
        user.audioTrack?.play();
        this.callbacks.onRemoteUser?.(user);
      } catch (error) {
        this.callbacks.onError?.(error);
      }
    });
    this.client.on("user-unpublished", (user) => this.callbacks.onRemoteUser?.(user));
    this.client.on("user-left", (user) => this.callbacks.onRemoteUserLeft?.(user));
    this.client.on("connection-state-change", (cur) => {
      this.callbacks.onState?.(cur);
    });
  }

  async join(appId: string, channel: string, token: string, uid: number, role: "host" | "audience") {
    await this.client.setClientRole(role);
    await this.client.join(appId, channel, token, uid);
  }

  async publishMicrophone() {
    if (!this.localTrack) this.localTrack = await AgoraRTC.createMicrophoneAudioTrack();
    await this.client.publish([this.localTrack]);
    this.localTrack.setEnabled(true);
  }

  async unpublishMicrophone() {
    if (!this.localTrack) return;
    await this.client.unpublish([this.localTrack]);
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
    this.client.removeAllListeners();
    await this.client.leave();
  }
}
