import { DEMO_CLIPS } from '../core/seed';

export const MAX_PTT_SECONDS = 10;

export interface TranscribeResult {
  transcript: string;
  mode: 'live' | 'demo';
  notice: string | null;
  clipLabel?: string;
  /** Seeded clip played in demo mode (its recording plays while it streams). */
  clipId?: string;
}

export function hasSpeechApiKey(): boolean {
  const key = process.env.EXPO_PUBLIC_SPEECH_API_KEY?.trim();
  const url = process.env.EXPO_PUBLIC_SPEECH_API_URL?.trim();
  return Boolean(key && url);
}

/**
 * Swappable speech-to-text adapter.
 * - With EXPO_PUBLIC_SPEECH_API_KEY + EXPO_PUBLIC_SPEECH_API_URL set: uploads recorded audio.
 * - With no keys (default hackathon demo): returns the next offline demo clip cleanly.
 */
export async function transcribeAudio(params: {
  audioUri: string | null;
  demoClipIndex: number;
  permissionDenied?: boolean;
}): Promise<TranscribeResult> {
  const clip = DEMO_CLIPS[params.demoClipIndex % DEMO_CLIPS.length];
  const apiKey = process.env.EXPO_PUBLIC_SPEECH_API_KEY?.trim();
  const apiUrl = process.env.EXPO_PUBLIC_SPEECH_API_URL?.trim();

  if (params.permissionDenied) {
    return {
      transcript: clip.transcript,
      mode: 'demo',
      notice: `Mic permission denied — playing offline clip (${clip.label})`,
      clipLabel: clip.label,
      clipId: clip.id,
    };
  }

  if (!apiKey || !apiUrl) {
    return {
      transcript: clip.transcript,
      mode: 'demo',
      notice: 'Speech key not set - demo mode',
      clipLabel: clip.label,
      clipId: clip.id,
    };
  }

  if (!params.audioUri) {
    return {
      transcript: clip.transcript,
      mode: 'demo',
      notice: 'No audio captured — playing offline clip',
      clipLabel: clip.label,
      clipId: clip.id,
    };
  }

  try {
    const formData = new FormData();
    formData.append('file', {
      uri: params.audioUri,
      name: 'ptt-clip.m4a',
      type: 'audio/m4a',
    } as unknown as Blob);
    formData.append('language', 'hi');

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`Speech endpoint returned ${response.status}`);
    }

    const data = (await response.json()) as { text?: string; transcript?: string };
    const text = (data.text ?? data.transcript ?? '').trim();
    if (!text) {
      throw new Error('Empty transcript returned');
    }

    return {
      transcript: text,
      mode: 'live',
      notice: null,
    };
  } catch {
    return {
      transcript: clip.transcript,
      mode: 'demo',
      notice: `Speech endpoint unreachable — demo clip (${clip.label})`,
      clipLabel: clip.label,
      clipId: clip.id,
    };
  }
}
