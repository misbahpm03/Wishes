export const MAX_AUDIO_FILE_BYTES = 1_500_000;
export const AUDIO_CHUNK_SIZE = 550_000;
export const MAX_AUDIO_CHUNKS = 4;

export type AllowedAudioMime =
  | "audio/mpeg"
  | "audio/mp4"
  | "audio/wav"
  | "audio/ogg"
  | "audio/webm";

export type AudioUploadErrorCode = "INVALID_TYPE" | "TOO_LARGE" | "READ_FAILED";

export class AudioUploadError extends Error {
  code: AudioUploadErrorCode;
  constructor(code: AudioUploadErrorCode, message?: string) {
    super(message || code);
    this.code = code;
    this.name = "AudioUploadError";
  }
}

export interface PreparedAudioUpload {
  name: string;
  mimeType: AllowedAudioMime;
  sizeBytes: number;
  chunks: string[];
  previewDataUrl: string;
}

const ALLOWED_MIMES: readonly AllowedAudioMime[] = [
  "audio/mpeg",
  "audio/mp4",
  "audio/wav",
  "audio/ogg",
  "audio/webm",
];

function normalizeAudioMime(file: File): AllowedAudioMime | null {
  const raw = (file.type || "").toLowerCase().split(";")[0].trim();
  if (raw === "audio/mp3" || raw === "audio/mpeg") return "audio/mpeg";
  if (raw === "audio/x-m4a" || raw === "audio/m4a" || raw === "audio/mp4") {
    return "audio/mp4";
  }
  if (raw === "audio/x-wav" || raw === "audio/wave" || raw === "audio/wav") {
    return "audio/wav";
  }
  if (raw === "audio/ogg" || raw === "audio/vorbis") return "audio/ogg";
  if (raw === "audio/webm") return "audio/webm";

  const ext = file.name.toLowerCase().split(".").pop() || "";
  if (ext === "mp3") return "audio/mpeg";
  if (ext === "m4a" || ext === "mp4" || ext === "aac") return "audio/mp4";
  if (ext === "wav") return "audio/wav";
  if (ext === "ogg" || ext === "oga") return "audio/ogg";
  if (ext === "webm") return "audio/webm";

  return ALLOWED_MIMES.includes(raw as AllowedAudioMime)
    ? (raw as AllowedAudioMime)
    : null;
}

function sanitizeAudioName(rawName: string): string {
  const cleaned = rawName.trim().replace(/\s+/g, " ");
  if (!cleaned) return "song.mp3";
  return cleaned.length > 80 ? cleaned.slice(0, 77) + "..." : cleaned;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () =>
      reject(new AudioUploadError("READ_FAILED", "Could not read audio file."));
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new AudioUploadError("READ_FAILED", "Unexpected reader output."));
      }
    };
    reader.readAsDataURL(file);
  });
}

export async function prepareUploadedAudio(
  file: File
): Promise<PreparedAudioUpload> {
  const mimeType = normalizeAudioMime(file);
  if (!mimeType) {
    throw new AudioUploadError("INVALID_TYPE");
  }
  if (file.size <= 0) {
    throw new AudioUploadError("READ_FAILED");
  }
  if (file.size > MAX_AUDIO_FILE_BYTES) {
    throw new AudioUploadError("TOO_LARGE");
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const commaIdx = rawDataUrl.indexOf(",");
  if (commaIdx === -1) {
    throw new AudioUploadError("READ_FAILED");
  }

  const base64Body = rawDataUrl.slice(commaIdx + 1).replace(/\s+/g, "");
  if (!base64Body || base64Body.length < 16) {
    throw new AudioUploadError("READ_FAILED");
  }

  const chunks: string[] = [];
  for (let i = 0; i < base64Body.length; i += AUDIO_CHUNK_SIZE) {
    chunks.push(base64Body.slice(i, i + AUDIO_CHUNK_SIZE));
  }

  if (chunks.length > MAX_AUDIO_CHUNKS) {
    throw new AudioUploadError("TOO_LARGE");
  }

  return {
    name: sanitizeAudioName(file.name),
    mimeType,
    sizeBytes: file.size,
    chunks,
    previewDataUrl: `data:${mimeType};base64,${base64Body}`,
  };
}

export function formatAudioSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}
