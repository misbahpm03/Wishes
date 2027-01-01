export type NoteMode = "newyear" | "friends" | "crush";

export type AppLang = "en" | "bn"; // "en" = English, "bn" = বাংলা

export type DateChoice = "primary" | "secondary" | "note";

export type StepId = 0 | 1 | 2 | 3 | 4 | 5;

export type AppView =
  | "landing"
  | "create"
  | "open"
  | "inbox"
  | "my-notes"
  | "invalid";

export interface StepDefinition {
  id: StepId;
  index: string;
  labelEn: string;
  labelBn: string;
  titleEn: string;
  titleBn: string;
}

export interface CustomChoiceDef {
  id: DateChoice;
  title: string;
  subtitle: string;
  description: string;
  tabLabel: string;
}

export interface UploadedAudioDraft {
  name: string;
  mimeType: "audio/mpeg" | "audio/mp4" | "audio/wav" | "audio/ogg" | "audio/webm";
  sizeBytes: number;
  chunks: string[];
  previewDataUrl: string;
}

export interface NotePayload {
  v: 1 | 2;
  noteId?: string;
  replyBoxId?: string;
  replyPublicKey?: string; // SPKI base64 public key for encrypting replies
  mode: NoteMode;
  lang: AppLang;
  to: string;
  isAnonymous?: boolean;
  from: string;
  anonymousHint?: string;
  envelopeHeading?: string;
  note: string;
  ask: boolean;
  cards?: string[]; // legacy v1 alias for captions
  cardTitles?: string[]; // 4 optional custom print titles
  cardCaptions?: string[]; // 4 optional custom front captions
  cardBackNotes?: string[]; // 4 optional custom back-of-card notes
  cardImages?: string[]; // 4 optional custom compressed JPEG data URLs (in-memory/loaded)
  photoSlots?: string[]; // slot IDs ('0'..'3') stored in Firestore subcollection
  customChoices?: CustomChoiceDef[]; // 0 or 3 custom Chapter 04 options
  hasAudio?: boolean;
  audioName?: string;
  audioMime?: "audio/mpeg" | "audio/mp4" | "audio/wav" | "audio/ogg" | "audio/webm";
  audioChunks?: number;
  audioDataUrl?: string; // in-memory preview or reassembled data URL
}

export interface CloudNoteDraft {
  mode: NoteMode;
  lang: AppLang;
  to: string;
  isAnonymous: boolean;
  from: string;
  anonymousHint: string;
  envelopeHeading: string;
  note: string;
  ask: boolean;
  cardTitles: string[];
  cardCaptions: string[];
  cardBackNotes: string[];
  cardImages: string[]; // 4 entries ('' if no custom upload)
  customChoices: CustomChoiceDef[]; // 0 or 3 items
  audio?: UploadedAudioDraft | null;
}

export interface NoteReplyPayload {
  choiceId: DateChoice;
  choiceTitle: string;
  guestName: string;
  preferredDate: string;
  preferredTime: string;
  preferredPlace: string;
  message: string;
}

export interface InboxResponseItem {
  responseId: string;
  createdAtMs: number | null;
  reply: NoteReplyPayload;
}

export type InboxStatus = "sent" | "opened" | "replied";

export interface InboxRecord {
  inboxKey: string;
  noteId: string;
  recipientName: string;
  mode: NoteMode;
  lang: AppLang;
  isAnonymous: boolean;
  encrypted: boolean;
  status: InboxStatus;
  openCount: number;
  replyCount: number;
  createdAtMs: number | null;
  firstOpenedAtMs: number | null;
  openedAtMs: number | null;
  repliedAtMs: number | null;
  reply?: NoteReplyPayload; // legacy single-reply compatibility
}

export interface SentNoteEntry {
  noteId: string;
  inboxKey: string;
  privateKey?: string; // stored strictly in localStorage (never in Firestore)
  recipientName: string;
  mode: NoteMode;
  lang: AppLang;
  isAnonymous: boolean;
  createdAtMs: number;
}

export interface StarterTemplate {
  id: string;
  label: string;
  text: string;
}

export interface ChoiceOptionDef {
  id: DateChoice;
  indexEn: string;
  indexBn: string;
  titleEn: string;
  titleBn: string;
  subtitleEn: string;
  subtitleBn: string;
  descriptionEn: string;
  descriptionBn: string;
  tabEn: string;
  tabBn: string;
  stubEn: string;
  stubBn: string;
  image: string;
  alt: string;
}

export interface KeepsakeCardData {
  id: string;
  number: string;
  titleEn: string;
  titleBn: string;
  captionEn: string;
  captionBn: string;
  backHeadingEn: string;
  backHeadingBn: string;
  backNoteEn: string;
  backNoteBn: string;
  locationHintEn: string;
  locationHintBn: string;
  image: string;
  alt: string;
  tilt: number;
}

export interface RSVPFormData {
  fullName: string;
  dateType: DateChoice;
  preferredDate: string;
  preferredTime: string;
  preferredPlace: string;
  message?: string;
}

export interface ReceiptRecord extends RSVPFormData {
  submittedAt: string;
  deliveredVia: "cloud" | "local";
}
