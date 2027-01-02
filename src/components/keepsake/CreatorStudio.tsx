import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  Copy,
  Download,
  Eye,
  EyeOff,
  ImagePlus,
  Inbox,
  Loader2,
  Lock,
  MessageCircle,
  Music,
  Plus,
  Share2,
  X,
} from "lucide-react";
import {
  MODE_CARDS,
  MODE_CHOICES,
  MODE_INFO,
  POSTAGE_STAMP_IMAGE,
  STARTER_TEMPLATES,
  UI_COPY,
} from "../../data/content";
import {
  AudioUploadError,
  formatAudioSize,
  MAX_AUDIO_FILE_BYTES,
  prepareUploadedAudio,
} from "../../lib/audioUpload";
import { compressUploadedImage } from "../../lib/imageUpload";
import { saveNoteToCloud, type SaveNoteResult } from "../../lib/noteStore";
import { generateStoryCardDataUrl, triggerImageDownload } from "../../lib/storyCard";
import { BrassPaperclip } from "./CraftDetails";
import { cn } from "../../lib/utils";
import type {
  AppLang,
  CustomChoiceDef,
  NoteMode,
  NotePayload,
  UploadedAudioDraft,
} from "../../types";

interface CreatorStudioProps {
  lang: AppLang;
  onLangChange: (lang: AppLang) => void;
  onPreviewNote: (payload: NotePayload) => void;
  onOpenInbox: (inboxKey: string, privateKey?: string) => void;
  onBackHome: () => void;
}

type CreatorView = "compose" | "share";
type ExtraKey = "photos" | "choices" | "audio";

const MODES: NoteMode[] = ["newyear", "friends", "crush"];

const MEMORY_PRESETS: Record<AppLang, string[]> = {
  bn: [
    "প্রথম দেখা",
    "সেরা স্মৃতি",
    "প্রিয় আড্ডা",
    "বিশেষ দিন",
    "একসাথে হাসি",
    "২০২৭-এর স্বপ্ন",
  ],
  en: [
    "First Meeting",
    "Best Memory",
    "Favorite Day",
    "Special Moment",
    "Our Laughs",
    "2027 Wish",
  ],
};

function buildDefaultChoices(mode: NoteMode, lang: AppLang): CustomChoiceDef[] {
  return MODE_CHOICES[mode].map((c) => ({
    id: c.id,
    title: lang === "bn" ? c.titleBn : c.titleEn,
    subtitle: lang === "bn" ? c.subtitleBn : c.subtitleEn,
    description: lang === "bn" ? c.descriptionBn : c.descriptionEn,
    tabLabel: lang === "bn" ? c.tabBn : c.tabEn,
  }));
}

export const CreatorStudio: React.FC<CreatorStudioProps> = ({
  lang,
  onPreviewNote,
  onOpenInbox,
  onBackHome,
}) => {
  const copy = UI_COPY[lang];
  const [creatorView, setCreatorView] = useState<CreatorView>("compose");
  const [mode, setMode] = useState<NoteMode>("newyear");
  const [to, setTo] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [from, setFrom] = useState("");
  const [anonymousHint, setAnonymousHint] = useState("");
  const [envelopeHeading, setEnvelopeHeading] = useState("");
  const [note, setNote] = useState(STARTER_TEMPLATES.newyear[lang][0].text);
  const [ask, setAsk] = useState(MODE_INFO.newyear.defaultAsk);

  // All optional extras start collapsed for a fast 3-click compose flow
  const [openExtra, setOpenExtra] = useState<Record<ExtraKey, boolean>>({
    photos: false,
    choices: false,
    audio: false,
  });

  // 4 keepsake prints customization
  const [cardTitles, setCardTitles] = useState<string[]>(["", "", "", ""]);
  const [cardCaptions, setCardCaptions] = useState<string[]>(["", "", "", ""]);
  const [cardBackNotes, setCardBackNotes] = useState<string[]>(["", "", "", ""]);
  const [cardImages, setCardImages] = useState<string[]>(["", "", "", ""]);
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRefs = useRef<Array<HTMLInputElement | null>>([]);

  // Optional custom song upload (recipient hears it on open)
  const [uploadedAudio, setUploadedAudio] = useState<UploadedAudioDraft | null>(null);
  const [audioProcessing, setAudioProcessing] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);

  // Reply choice options customization
  const [customChoices, setCustomChoices] = useState<CustomChoiceDef[]>(() =>
    buildDefaultChoices("newyear", lang),
  );
  const [choicesCustomized, setChoicesCustomized] = useState(false);
  const [activePhotoIdx, setActivePhotoIdx] = useState<number>(0);
  const [activeChoiceIdx, setActiveChoiceIdx] = useState<number>(0);

  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedResult, setSavedResult] = useState<SaveNoteResult | null>(null);

  const [copiedShare, setCopiedShare] = useState(false);
  const [copiedMessenger, setCopiedMessenger] = useState(false);
  const [copiedInbox, setCopiedInbox] = useState(false);
  const [storyLoading, setStoryLoading] = useState(false);
  const [storySaved, setStorySaved] = useState(false);

  const toInputRef = useRef<HTMLInputElement | null>(null);
  const noteInputRef = useRef<HTMLTextAreaElement | null>(null);

  const modeCards = MODE_CARDS[mode];

  // Keep unedited choice options and starter template synced when EN | বাংলা switches
  useEffect(() => {
    if (!choicesCustomized) {
      setCustomChoices(buildDefaultChoices(mode, lang));
    }
    const otherLang: AppLang = lang === "bn" ? "en" : "bn";
    const otherTemplates = STARTER_TEMPLATES[mode][otherLang].map((t) => t.text);
    if (otherTemplates.includes(note)) {
      const idx = otherTemplates.indexOf(note);
      setNote(
        STARTER_TEMPLATES[mode][lang][idx]?.text ??
          STARTER_TEMPLATES[mode][lang][0].text,
      );
    }
  }, [lang, mode, choicesCustomized]);

  const toggleExtra = (key: ExtraKey) => {
    setOpenExtra((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleModeSelect = (nextMode: NoteMode) => {
    setMode(nextMode);
    setAsk(MODE_INFO[nextMode].defaultAsk);
    setNote(STARTER_TEMPLATES[nextMode][lang][0].text);
    if (!choicesCustomized) {
      setCustomChoices(buildDefaultChoices(nextMode, lang));
    }
    setSavedResult(null);
  };

  const handleImagePick = async (index: number, file: File | undefined) => {
    if (!file) return;
    setUploadError(null);
    setUploadingIndex(index);
    try {
      const compressed = await compressUploadedImage(file, 760, 0.78);
      setCardImages((prev) => {
        const next = [...prev];
        next[index] = compressed;
        return next;
      });
    } catch {
      setUploadError(
        lang === "bn"
          ? "ছবিটি লোড করা যায়নি। অন্য একটি JPG বা PNG ছবি চেষ্টা করো।"
          : "Could not load that image. Please choose a valid JPG or PNG photo.",
      );
    } finally {
      setUploadingIndex(null);
      const input = fileInputRefs.current[index];
      if (input) input.value = "";
    }
  };

  const handleRemoveImage = (index: number) => {
    setCardImages((prev) => {
      const next = [...prev];
      next[index] = "";
      return next;
    });
    setUploadError(null);
  };

  const handleAudioPick = async (file: File | undefined) => {
    if (!file) return;
    setAudioError(null);
    setAudioProcessing(true);
    try {
      const prepared = await prepareUploadedAudio(file);
      setUploadedAudio(prepared);
    } catch (err) {
      if (err instanceof AudioUploadError) {
        if (err.code === "TOO_LARGE") {
          setAudioError(
            lang === "bn"
              ? `গানটির সাইজ বেশি বড়। সর্বোচ্চ ${formatAudioSize(MAX_AUDIO_FILE_BYTES)} আপলোড করো।`
              : `This file is too large. Please upload a clip up to ${formatAudioSize(MAX_AUDIO_FILE_BYTES)}.`,
          );
        } else if (err.code === "INVALID_TYPE") {
          setAudioError(
            lang === "bn"
              ? "শুধু MP3, M4A, WAV, OGG বা WebM অডিও ফাইল আপলোড করো।"
              : "Please choose an MP3, M4A, WAV, OGG, or WebM audio file.",
          );
        } else {
          setAudioError(
            lang === "bn"
              ? "অডিও ফাইলটি পড়া যায়নি। অন্য একটি MP3 ফাইল চেষ্টা করো।"
              : "Could not read that audio file. Please try another MP3 clip.",
          );
        }
      } else {
        setAudioError(
          lang === "bn"
            ? "অডিও ফাইলটি আপলোড করা যায়নি।"
            : "Could not load that audio file.",
        );
      }
    } finally {
      setAudioProcessing(false);
      if (audioInputRef.current) {
        audioInputRef.current.value = "";
      }
    }
  };

  const handleRemoveAudio = () => {
    setUploadedAudio(null);
    setAudioError(null);
    if (audioInputRef.current) {
      audioInputRef.current.value = "";
    }
  };

  const updateChoiceField = (
    idx: number,
    field: keyof Omit<CustomChoiceDef, "id">,
    value: string,
  ) => {
    setChoicesCustomized(true);
    setCustomChoices((prev) => {
      const next = [...prev];
      next[idx] = { ...next[idx], [field]: value };
      return next;
    });
  };

  const validateCompose = (): boolean => {
    if (!to.trim()) {
      setFormError(
        lang === "bn"
          ? "যার জন্য বানাচ্ছো তার নাম লেখো।"
          : "Please add the recipient's name.",
      );
      toInputRef.current?.focus();
      return false;
    }
    if (!note.trim()) {
      setFormError(
        lang === "bn"
          ? "একটি ছোট চিঠি লিখে দাও।"
          : "Please write a short note before continuing.",
      );
      noteInputRef.current?.focus();
      return false;
    }
    setFormError(null);
    return true;
  };

  const previewPayload = useMemo<NotePayload>(
    () => ({
      v: 2,
      mode,
      lang,
      to: to.trim() || (lang === "bn" ? "প্রিয়" : "Friend"),
      isAnonymous,
      from: isAnonymous ? "" : from.trim(),
      anonymousHint: isAnonymous ? anonymousHint.trim() : "",
      envelopeHeading: envelopeHeading.trim(),
      note: note.trim(),
      ask,
      cardTitles,
      cardCaptions,
      cardBackNotes,
      cardImages,
      customChoices: ask && choicesCustomized ? customChoices : [],
      ...(uploadedAudio
        ? {
            hasAudio: true,
            audioName: uploadedAudio.name,
            audioMime: uploadedAudio.mimeType,
            audioChunks: uploadedAudio.chunks.length,
            audioDataUrl: uploadedAudio.previewDataUrl,
          }
        : {}),
    }),
    [
      mode,
      lang,
      to,
      isAnonymous,
      from,
      anonymousHint,
      envelopeHeading,
      note,
      ask,
      cardTitles,
      cardCaptions,
      cardBackNotes,
      cardImages,
      customChoices,
      choicesCustomized,
      uploadedAudio,
    ],
  );

  const handleSealAndSave = async () => {
    if (!validateCompose()) return;

    setSaveError(null);
    setSaving(true);
    try {
      const result = await saveNoteToCloud({
        mode,
        lang,
        to: to.trim(),
        isAnonymous,
        from: isAnonymous ? "" : from.trim(),
        anonymousHint: isAnonymous ? anonymousHint.trim() : "",
        envelopeHeading: envelopeHeading.trim(),
        note: note.trim(),
        ask,
        cardTitles,
        cardCaptions,
        cardBackNotes,
        cardImages,
        customChoices: ask && choicesCustomized ? customChoices : [],
        audio: uploadedAudio,
      });
      setSavedResult(result);
      setCreatorView("share");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      console.error("Failed saving note:", err);
      setSaveError(
        lang === "bn"
          ? "চিঠিটি সেভ করতে সমস্যা হয়েছে। ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করো।"
          : "Could not save your note right now. Please check your connection and try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCopy = async (text: string, setter: (v: boolean) => void) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setter(true);
      window.setTimeout(() => setter(false), 2600);
    } catch {
      setter(false);
    }
  };

  const handleNativeShare = async () => {
    if (!savedResult) return;
    const shareText = isAnonymous
      ? lang === "bn"
        ? `কেউ একজন তোমার জন্য একটি সিল করা ২০২৭ চিঠি রেখে গেছে (${to.trim()}):`
        : `Someone left a sealed 2027 note for you (${to.trim()}):`
      : lang === "bn"
        ? `তোমার জন্য একটি সিল করা ২০২৭ চিঠি রেখেছি (${to.trim()}):`
        : `I made a sealed 2027 note just for you (${to.trim()}):`;

    if (typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: lang === "bn" ? "একটি ছোট চিঠি ২০২৭" : "A Sealed 2027 Note",
          text: shareText,
          url: savedResult.shareUrl,
        });
        return;
      } catch {
        // cancelled or fallback
      }
    }
    void handleCopy(savedResult.shareUrl, setCopiedShare);
  };

  const handleDownloadStory = async () => {
    setStoryLoading(true);
    try {
      const dataUrl = await generateStoryCardDataUrl({
        ...previewPayload,
        to: to.trim() || (lang === "bn" ? "তুমি" : "You"),
      });
      triggerImageDownload(
        dataUrl,
        `a-little-note-2027-${(to.trim() || "note").toLowerCase().replace(/\s+/g, "-")}.png`,
      );
      setStorySaved(true);
      window.setTimeout(() => setStorySaved(false), 2800);
    } finally {
      setStoryLoading(false);
    }
  };

  const handleEditNote = () => {
    setCreatorView("compose");
    setSaveError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCreateAnother = () => {
    setTo("");
    setFrom("");
    setAnonymousHint("");
    setEnvelopeHeading("");
    setCardTitles(["", "", "", ""]);
    setCardCaptions(["", "", "", ""]);
    setCardBackNotes(["", "", "", ""]);
    setCardImages(["", "", "", ""]);
    setChoicesCustomized(false);
    setCustomChoices(buildDefaultChoices(mode, lang));
    setNote(STARTER_TEMPLATES[mode][lang][0].text);
    setSavedResult(null);
    setSaveError(null);
    setFormError(null);
    setCopiedShare(false);
    setCopiedMessenger(false);
    setCopiedInbox(false);
    setStorySaved(false);
    setUploadedAudio(null);
    setAudioError(null);
    setOpenExtra({ photos: false, choices: false, audio: false });
    setActivePhotoIdx(0);
    setActiveChoiceIdx(0);
    setCreatorView("compose");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const shareMessage = savedResult
    ? isAnonymous
      ? lang === "bn"
        ? `কেউ একজন তোমার জন্য একটি গোপন ২০২৭ চিঠি রেখে গেছে। লিংকটি খুলে সিল ভেঙে দেখে নাও:\n${savedResult.shareUrl}`
        : `Someone left a sealed 2027 note for you. Tap to break the seal and read:\n${savedResult.shareUrl}`
      : lang === "bn"
        ? `তোমার জন্য একটি ছোট ২০২৭ চিঠি বানিয়েছি। লিংকটি খুলে সিল ভেঙে দেখে নাও:\n${savedResult.shareUrl}`
        : `I crafted a small sealed 2027 note for you. Tap to break the seal and read:\n${savedResult.shareUrl}`
    : "";

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(shareMessage)}`;
  const uploadedCount = cardImages.filter(Boolean).length;
  const customizedCardTextCount = cardTitles.filter((t, i) =>
    Boolean(t.trim() || cardCaptions[i]?.trim() || cardBackNotes[i]?.trim()),
  ).length;
  const photosSummary =
    uploadedCount > 0
      ? lang === "bn"
        ? `${uploadedCount}/৪ টি ছবি`
        : `${uploadedCount}/4 added`
      : customizedCardTextCount > 0
        ? lang === "bn"
          ? "ক্যাপশন যোগ করা হয়েছে"
          : "Captions edited"
        : lang === "bn"
          ? "০/৪ · ডিফল্ট"
          : "0/4 · Defaults";

  const choicesSummary = ask
    ? choicesCustomized
      ? lang === "bn"
        ? "চালু · কাস্টম"
        : "On · Custom"
      : lang === "bn"
        ? "চালু · ৩টি ডিফল্ট"
        : "On · 3 defaults"
    : lang === "bn"
      ? "বন্ধ"
      : "Off";

  const audioSummary = uploadedAudio
    ? uploadedAudio.name
    : lang === "bn"
      ? "ডিফল্ট পিয়ানো"
      : "Default piano";

  return (
    <section className="min-h-[calc(100vh-4.5rem)] py-6 sm:py-10 px-4 sm:px-6">
      <div className="w-full max-w-4xl mx-auto">
        <AnimatePresence mode="wait">
          {/* SINGLE COMPACT COMPOSER */}
          {creatorView === "compose" && (
            <motion.div
              key="c-compose"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-2xl mx-auto"
            >
              <div className="text-center mb-5 sm:mb-6">
                <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#211D1A] text-balance">
                  {copy.creatorHeading2}
                </h1>
              </div>

              <div className="relative">
                <div
                  aria-hidden="true"
                  className="hidden sm:block absolute -inset-2 bg-[#ECE2D0] border border-[#D4C7B2] torn-sheet rotate-[0.9deg]"
                />
                <div
                  aria-hidden="true"
                  className="washi-tape washi-sage absolute -top-3 left-8 w-20 h-5 -rotate-[5deg] z-20"
                />
                <BrassPaperclip className="hidden sm:block absolute -top-6 right-7 w-7 h-16 rotate-[5deg] z-20" />

                <div className="relative cotton-sheet border border-[#D5C9B6] p-5 sm:p-8 space-y-5">
                  {/* Row 1: Compact 1-tap Mood Switcher */}
                  <div
                    role="group"
                    aria-label={lang === "bn" ? "চিঠির ধরন" : "Choose note mood"}
                    className="grid grid-cols-3 gap-1 p-1 bg-[#EFE9DE] border border-[#DDD5C7]"
                  >
                    {MODES.map((m) => {
                      const selected = mode === m;
                      const shortLabel =
                        m === "newyear"
                          ? lang === "bn"
                            ? "নববর্ষ"
                            : "New Year"
                          : m === "friends"
                            ? lang === "bn"
                              ? "বন্ধু"
                              : "Friend"
                            : lang === "bn"
                              ? "তোমার ক্রাশ"
                              : "Crush";
                      return (
                        <button
                          key={m}
                          type="button"
                          onClick={() => handleModeSelect(m)}
                          aria-pressed={selected}
                          className={cn(
                            "min-h-[42px] py-2 px-2 text-[12px] sm:text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0",
                            selected
                              ? "bg-[#FCF9F2] text-[#8C3A45] shadow-xs border border-[#DDD5C7]"
                              : "text-[#564C44] hover:text-[#211D1A] border border-transparent",
                          )}
                        >
                          {shortLabel}
                        </button>
                      );
                    })}
                  </div>

                  {/* Row 2: Recipient Name & Sender / Anonymous side-by-side on desktop */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="c-to"
                        className="block text-[11px] font-semibold tracking-[0.12em] uppercase text-[#564C44] mb-1.5"
                      >
                        {lang === "bn" ? "প্রাপকের নাম *" : "To (Name) *"}
                      </label>
                      <input
                        ref={toInputRef}
                        id="c-to"
                        type="text"
                        maxLength={40}
                        value={to}
                        onChange={(e) => {
                          setTo(e.target.value);
                          setFormError(null);
                        }}
                        placeholder={
                          lang === "bn" ? "যেমন: নুসরাত, রাফি..." : "e.g., Sarah, Rafi..."
                        }
                        className="w-full min-h-[44px] px-3.5 py-2.5 bg-[#FBF9F4] border border-[#D4C9B6] text-[15px] text-[#211D1A] placeholder:text-[#9A9087] focus:border-[#8C3A45] focus:outline-none"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <label
                          htmlFor={isAnonymous ? "c-hint" : "c-from"}
                          className="text-[11px] font-semibold tracking-[0.12em] uppercase text-[#564C44] truncate"
                        >
                          {isAnonymous
                            ? lang === "bn"
                              ? "ছোট ইঙ্গিত (ঐচ্ছিক)"
                              : "Clue (Optional)"
                            : lang === "bn"
                              ? "তোমার নাম"
                              : "From (Optional)"}
                        </label>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={isAnonymous}
                          onClick={() => setIsAnonymous((prev) => !prev)}
                          className={cn(
                            "inline-flex items-center gap-1.5 text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors",
                            isAnonymous
                              ? "text-[#8C3A45]"
                              : "text-[#70645A] hover:text-[#211D1A]",
                          )}
                        >
                          {isAnonymous ? (
                            <EyeOff className="w-3.5 h-3.5" strokeWidth={1.7} />
                          ) : (
                            <Eye className="w-3.5 h-3.5" strokeWidth={1.7} />
                          )}
                          <span>{lang === "bn" ? "গোপন" : "Anonymous"}</span>
                        </button>
                      </div>

                      {isAnonymous ? (
                        <input
                          id="c-hint"
                          type="text"
                          maxLength={120}
                          value={anonymousHint}
                          onChange={(e) => setAnonymousHint(e.target.value)}
                          placeholder={
                            lang === "bn"
                              ? "যেমন: কফি খাইয়েছিল..."
                              : "e.g., Always loves your laugh..."
                          }
                          className="w-full min-h-[44px] px-3.5 py-2.5 bg-[#FBF9F4] border border-[#D4C9B6] text-[15px] text-[#211D1A] placeholder:text-[#9A9087] focus:border-[#8C3A45] focus:outline-none"
                        />
                      ) : (
                        <input
                          id="c-from"
                          type="text"
                          maxLength={40}
                          value={from}
                          onChange={(e) => setFrom(e.target.value)}
                          placeholder={
                            lang === "bn" ? "যেমন: তানভীর..." : "e.g., Tanvir..."
                          }
                          className="w-full min-h-[44px] px-3.5 py-2.5 bg-[#FBF9F4] border border-[#D4C9B6] text-[15px] text-[#211D1A] placeholder:text-[#9A9087] focus:border-[#8C3A45] focus:outline-none"
                        />
                      )}
                    </div>
                  </div>

                  {/* Row 3: Compact Optional Envelope Headline */}
                  <div>
                    <label
                      htmlFor="c-heading"
                      className="block text-[11px] font-semibold tracking-[0.12em] uppercase text-[#564C44] mb-1.5"
                    >
                      {lang === "bn"
                        ? "খামের শিরোনাম (ঐচ্ছিক)"
                        : "Envelope Headline (Optional)"}
                    </label>
                    <input
                      id="c-heading"
                      type="text"
                      maxLength={90}
                      value={envelopeHeading}
                      onChange={(e) => setEnvelopeHeading(e.target.value)}
                      placeholder={
                        lang === "bn"
                          ? "একটি ছোট চিঠি, শুধু তোমার জন্য।"
                          : "Something quiet, made just for you."
                      }
                      className="w-full min-h-[42px] px-3.5 py-2 bg-[#FBF9F4] border border-[#D4C9B6] text-sm text-[#211D1A] placeholder:text-[#9A9087] focus:border-[#8C3A45] focus:outline-none"
                    />
                  </div>

                  {/* Row 4: Quick Starters + Letter Prose */}
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label
                        htmlFor="c-note"
                        className="text-[11px] font-semibold tracking-[0.12em] uppercase text-[#564C44]"
                      >
                        {lang === "bn" ? "তোমার চিঠি *" : "Your Letter *"}
                      </label>
                      <span className="text-[11px] text-[#70645A] tabular-nums">
                        {note.length} / 800
                      </span>
                    </div>

                    <div
                      role="group"
                      aria-label={lang === "bn" ? "চিঠির নমুনা" : "Quick letter starters"}
                      className="grid grid-cols-3 gap-1 p-1 bg-[#EFE9DE] border border-[#DDD5C7]"
                    >
                      {STARTER_TEMPLATES[mode][lang].map((tpl) => {
                        const active = note.trim() === tpl.text.trim();
                        return (
                          <button
                            key={tpl.id}
                            type="button"
                            onClick={() => {
                              setNote(tpl.text);
                              setFormError(null);
                            }}
                            aria-pressed={active}
                            className={cn(
                              "min-h-[38px] py-1.5 px-2 text-[11px] sm:text-xs font-medium transition-colors cursor-pointer truncate",
                              active
                                ? "bg-[#FCF9F2] text-[#8C3A45] shadow-xs border border-[#DDD5C7]"
                                : "text-[#564C44] hover:text-[#211D1A] border border-transparent",
                            )}
                          >
                            {tpl.label}
                          </button>
                        );
                      })}
                    </div>

                    <textarea
                      ref={noteInputRef}
                      id="c-note"
                      rows={4}
                      maxLength={800}
                      value={note}
                      onChange={(e) => {
                        setNote(e.target.value);
                        setFormError(null);
                      }}
                      className="w-full px-3.5 py-2.5 bg-[#FBF9F4] border border-[#D4C9B6] font-serif text-[18px] leading-relaxed text-[#211D1A] focus:border-[#8C3A45] focus:outline-none resize-none"
                    />
                  </div>

                  {/* Hidden Optional Extras (Hairline Accordions, 0 nested boxes when closed) */}
                  <div className="border-t border-[#E5DEC9] divide-y divide-[#E5DEC9]">
                    {/* Drawer 1: 4 Memory Photos */}
                    <div>
                      <button
                        type="button"
                        aria-expanded={openExtra.photos}
                        onClick={() => toggleExtra("photos")}
                        className="w-full min-h-[50px] py-3 flex items-center justify-between gap-3 text-left cursor-pointer group"
                      >
                        <span className="inline-flex items-center gap-2.5 text-sm font-medium text-[#211D1A] group-hover:text-[#8C3A45] transition-colors min-w-0">
                          <ImagePlus
                            className="w-4 h-4 text-[#70645A] group-hover:text-[#8C3A45] shrink-0"
                            strokeWidth={1.6}
                          />
                          <span className="truncate">
                            {lang === "bn" ? "প্রিয়জনের মুহূর্ত" : "Memory Photos"}
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-2 text-xs text-[#70645A] shrink-0 tabular-nums">
                          <span>{photosSummary}</span>
                          <ChevronDown
                            className={cn(
                              "w-4 h-4 transition-transform duration-200",
                              openExtra.photos && "rotate-180 text-[#8C3A45]",
                            )}
                            strokeWidth={1.7}
                          />
                        </span>
                      </button>

                      <AnimatePresence initial={false}>
                        {openExtra.photos && (
                          <motion.div
                            key="extra-photos"
                            initial={{ opacity: 0, y: -4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                            className="pb-5 pt-1 space-y-4"
                          >
                            {uploadError && (
                              <p
                                role="alert"
                                className="text-xs text-[#732D37] bg-[#8C3A45]/8 border border-[#8C3A45]/30 px-3.5 py-2"
                              >
                                {uploadError}
                              </p>
                            )}

                            {/* Segmented switcher for the 4 memory prints */}
                            <div
                              role="group"
                              aria-label={lang === "bn" ? "প্রিয়জনের মুহূর্ত নির্বাচন" : "Select memory photo"}
                              className="grid grid-cols-4 gap-1 p-1 bg-[#EFE9DE] border border-[#DDD5C7]"
                            >
                              {modeCards.map((card, idx) => {
                                const selected = activePhotoIdx === idx;
                                const hasCustom = Boolean(cardImages[idx]);
                                const tabNum =
                                  lang === "bn"
                                    ? ["০১", "০২", "০৩", "০৪"][idx]
                                    : `0${idx + 1}`;
                                return (
                                  <button
                                    key={card.id}
                                    type="button"
                                    onClick={() => setActivePhotoIdx(idx)}
                                    aria-pressed={selected}
                                    className={cn(
                                      "min-h-[38px] py-1.5 px-2 text-xs font-medium transition-colors cursor-pointer inline-flex items-center justify-center gap-1 whitespace-nowrap tabular-nums",
                                      selected
                                        ? "bg-[#FCF9F2] text-[#8C3A45] shadow-xs border border-[#DDD5C7]"
                                        : "text-[#564C44] hover:text-[#211D1A] border border-transparent",
                                    )}
                                  >
                                    <span>{tabNum}</span>
                                    {hasCustom && (
                                      <Check className="w-3 h-3 shrink-0" strokeWidth={2.2} />
                                    )}
                                  </button>
                                );
                              })}
                            </div>

                            {(() => {
                              const idx = activePhotoIdx;
                              const c = modeCards[idx];
                              const customImg = cardImages[idx];
                              const isBusy = uploadingIndex === idx;
                              return (
                                <div className="flex flex-col sm:flex-row gap-4 pt-1">
                                  <div className="sm:w-36 shrink-0 space-y-2">
                                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EAE3D7] border border-[#D4C9B6]">
                                      <img
                                        src={customImg || c.image}
                                        alt={c.alt}
                                        referrerPolicy="no-referrer"
                                        className="w-full h-full object-cover"
                                      />
                                      {customImg && (
                                        <button
                                          type="button"
                                          onClick={() => handleRemoveImage(idx)}
                                          aria-label={
                                            lang === "bn"
                                              ? "ছবি সরিয়ে ফেলো"
                                              : "Remove uploaded photo"
                                          }
                                          className="absolute top-1 right-1 w-6 h-6 bg-[#211D1A]/85 text-[#FCF9F2] flex items-center justify-center hover:bg-[#8C3A45] transition-colors cursor-pointer"
                                        >
                                          <X className="w-3.5 h-3.5" />
                                        </button>
                                      )}
                                    </div>

                                    <input
                                      ref={(el) => {
                                        fileInputRefs.current[idx] = el;
                                      }}
                                      type="file"
                                      accept="image/*"
                                      className="hidden"
                                      onChange={(e) =>
                                        handleImagePick(idx, e.target.files?.[0])
                                      }
                                    />
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() => fileInputRefs.current[idx]?.click()}
                                      className="w-full min-h-[38px] inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border border-[#CFC2AC] bg-[#FCF9F2] text-[#211D1A] hover:border-[#8C3A45] hover:text-[#8C3A45] transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
                                    >
                                      {isBusy ? (
                                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                      ) : (
                                        <ImagePlus
                                          className="w-3.5 h-3.5"
                                          strokeWidth={1.7}
                                        />
                                      )}
                                      <span>
                                        {customImg
                                          ? lang === "bn"
                                            ? "ছবি বদলাও"
                                            : "Change"
                                          : lang === "bn"
                                            ? "ছবি আপলোড"
                                            : "Upload"}
                                      </span>
                                    </button>
                                  </div>

                                  <div className="flex-1 min-w-0 space-y-3">
                                    <div>
                                      <span className="block text-[11px] font-semibold tracking-[0.08em] uppercase text-[#564C44] mb-1.5">
                                        {lang === "bn" ? "দ্রুত শিরোনাম" : "Quick Title"}
                                      </span>
                                      <div className="flex flex-wrap gap-1.5">
                                        {MEMORY_PRESETS[lang].map((preset) => {
                                          const isPicked =
                                            cardTitles[idx].trim() === preset;
                                          return (
                                            <button
                                              key={preset}
                                              type="button"
                                              onClick={() => {
                                                const next = [...cardTitles];
                                                next[idx] = preset;
                                                setCardTitles(next);
                                              }}
                                              className={cn(
                                                "px-2.5 py-1 text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap",
                                                isPicked
                                                  ? "bg-[#8C3A45] text-[#FCF9F2] border-[#8C3A45]"
                                                  : "bg-[#FBF9F4] text-[#564C44] border-[#D4C9B6] hover:border-[#8C3A45]/60 hover:text-[#211D1A]",
                                              )}
                                            >
                                              {preset}
                                            </button>
                                          );
                                        })}
                                      </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                      <div>
                                        <label
                                          htmlFor={`c-card-title-${idx}`}
                                          className="block text-[11px] font-semibold tracking-[0.08em] uppercase text-[#564C44] mb-1"
                                        >
                                          {lang === "bn" ? "শিরোনাম" : "Title"}
                                        </label>
                                        <input
                                          id={`c-card-title-${idx}`}
                                          type="text"
                                          maxLength={60}
                                          value={cardTitles[idx]}
                                          onChange={(e) => {
                                            const next = [...cardTitles];
                                            next[idx] = e.target.value;
                                            setCardTitles(next);
                                          }}
                                          placeholder={
                                            lang === "bn" ? c.titleBn : c.titleEn
                                          }
                                          className="w-full min-h-[40px] px-3 py-2 bg-[#FBF9F4] border border-[#D4C9B6] text-xs font-medium text-[#211D1A] placeholder:text-[#9A9087] focus:border-[#8C3A45] focus:outline-none"
                                        />
                                      </div>
                                      <div>
                                        <label
                                          htmlFor={`c-card-caption-${idx}`}
                                          className="block text-[11px] font-semibold tracking-[0.08em] uppercase text-[#564C44] mb-1"
                                        >
                                          {lang === "bn" ? "ছোট ক্যাপশন" : "Caption"}
                                        </label>
                                        <input
                                          id={`c-card-caption-${idx}`}
                                          type="text"
                                          maxLength={140}
                                          value={cardCaptions[idx]}
                                          onChange={(e) => {
                                            const next = [...cardCaptions];
                                            next[idx] = e.target.value;
                                            setCardCaptions(next);
                                          }}
                                          placeholder={
                                            lang === "bn" ? c.captionBn : c.captionEn
                                          }
                                          className="w-full min-h-[40px] px-3 py-2 bg-[#FBF9F4] border border-[#D4C9B6] text-xs text-[#211D1A] placeholder:text-[#9A9087] focus:border-[#8C3A45] focus:outline-none"
                                        />
                                      </div>
                                    </div>

                                    <div>
                                      <label
                                        htmlFor={`c-card-back-${idx}`}
                                        className="block text-[11px] font-semibold tracking-[0.08em] uppercase text-[#564C44] mb-1"
                                      >
                                        {lang === "bn"
                                          ? "কার্ডের পিছনের নোট"
                                          : "Back-of-Card Note"}
                                      </label>
                                      <input
                                        id={`c-card-back-${idx}`}
                                        type="text"
                                        maxLength={220}
                                        value={cardBackNotes[idx]}
                                        onChange={(e) => {
                                          const next = [...cardBackNotes];
                                          next[idx] = e.target.value;
                                          setCardBackNotes(next);
                                        }}
                                        placeholder={
                                          lang === "bn" ? c.backNoteBn : c.backNoteEn
                                        }
                                        className="w-full min-h-[40px] px-3 py-2 bg-[#FBF9F4] border border-[#D4C9B6] text-xs text-[#211D1A] placeholder:text-[#9A9087] focus:border-[#8C3A45] focus:outline-none"
                                      />
                                    </div>
                                  </div>
                                </div>
                              );
                            })()}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Drawer 2: Reply Choice Options */}
                    <div>
                      <button
                        type="button"
                        aria-expanded={openExtra.choices}
                        onClick={() => toggleExtra("choices")}
                        className="w-full min-h-[50px] py-3 flex items-center justify-between gap-3 text-left cursor-pointer group"
                      >
                        <span className="inline-flex items-center gap-2.5 text-sm font-medium text-[#211D1A] group-hover:text-[#8C3A45] transition-colors min-w-0">
                          <MessageCircle
                            className="w-4 h-4 text-[#70645A] group-hover:text-[#8C3A45] shrink-0"
                            strokeWidth={1.6}
                          />
                          <span className="truncate">
                            {lang === "bn" ? "উত্তরের অপশন" : "Reply Options"}
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-2 text-xs text-[#70645A] shrink-0">
                          <span>{choicesSummary}</span>
                          <ChevronDown
                            className={cn(
                              "w-4 h-4 transition-transform duration-200",
                              openExtra.choices && "rotate-180 text-[#8C3A45]",
                            )}
                            strokeWidth={1.7}
                          />
                        </span>
                      </button>

                      <AnimatePresence initial={false}>
                        {openExtra.choices && (
                          <motion.div
                            key="extra-choices"
                            initial={{ opacity: 0, y: -4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                            className="pb-5 pt-1 space-y-4"
                          >
                            <div className="flex items-center justify-between gap-3">
                              <span className="text-xs text-[#564C44]">
                                {lang === "bn"
                                  ? "প্রাপককে ৩টি অপশন দেখাবে"
                                  : "Show 3 pickable choices before replying"}
                              </span>
                              <button
                                type="button"
                                role="switch"
                                aria-checked={ask}
                                onClick={() => setAsk((prev) => !prev)}
                                className={cn(
                                  "relative w-11 h-6 shrink-0 border transition-colors cursor-pointer",
                                  ask
                                    ? "bg-[#8C3A45] border-[#8C3A45]"
                                    : "bg-[#E7DEC9] border-[#CFC3AF]",
                                )}
                              >
                                <span
                                  className={cn(
                                    "block w-4 h-4 bg-[#FCF9F2] transition-transform duration-200 absolute top-[3px]",
                                    ask ? "translate-x-[21px]" : "translate-x-[3px]",
                                  )}
                                />
                              </button>
                            </div>

                            {ask && (
                              <div className="space-y-4">
                                {/* Segmented switcher for the 3 pickable options */}
                                <div
                                  role="group"
                                  aria-label={
                                    lang === "bn"
                                      ? "উত্তরের অপশন নির্বাচন"
                                      : "Select reply option"
                                  }
                                  className="grid grid-cols-3 gap-1 p-1 bg-[#EFE9DE] border border-[#DDD5C7]"
                                >
                                  {customChoices.map((opt, idx) => {
                                    const selected = activeChoiceIdx === idx;
                                    const tabText =
                                      opt.tabLabel.trim() ||
                                      opt.title.trim() ||
                                      (lang === "bn"
                                        ? `অপশন ০${idx + 1}`
                                        : `Option 0${idx + 1}`);
                                    return (
                                      <button
                                        key={opt.id}
                                        type="button"
                                        onClick={() => setActiveChoiceIdx(idx)}
                                        aria-pressed={selected}
                                        className={cn(
                                          "min-h-[40px] py-2 px-2 text-xs font-medium transition-colors cursor-pointer truncate",
                                          selected
                                            ? "bg-[#FCF9F2] text-[#8C3A45] shadow-xs border border-[#DDD5C7]"
                                            : "text-[#564C44] hover:text-[#211D1A] border border-transparent",
                                        )}
                                      >
                                        {tabText}
                                      </button>
                                    );
                                  })}
                                </div>

                                {(() => {
                                  const idx = activeChoiceIdx;
                                  const choice = customChoices[idx];
                                  if (!choice) return null;
                                  return (
                                    <div className="space-y-3 pt-1">
                                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <div>
                                          <label
                                            htmlFor={`c-choice-title-${idx}`}
                                            className="block text-[11px] font-semibold tracking-[0.08em] uppercase text-[#564C44] mb-1"
                                          >
                                            {lang === "bn" ? "শিরোনাম" : "Title"}
                                          </label>
                                          <input
                                            id={`c-choice-title-${idx}`}
                                            type="text"
                                            maxLength={60}
                                            value={choice.title}
                                            onChange={(e) =>
                                              updateChoiceField(
                                                idx,
                                                "title",
                                                e.target.value,
                                              )
                                            }
                                            placeholder={
                                              lang === "bn"
                                                ? "যেমন: এক কাপ কফি"
                                                : "e.g., A Proper Coffee"
                                            }
                                            className="w-full min-h-[40px] px-3 py-2 bg-[#FBF9F4] border border-[#D4C9B6] text-xs font-medium text-[#211D1A] placeholder:text-[#9A9087] focus:border-[#8C3A45] focus:outline-none"
                                          />
                                        </div>

                                        <div>
                                          <label
                                            htmlFor={`c-choice-subtitle-${idx}`}
                                            className="block text-[11px] font-semibold tracking-[0.08em] uppercase text-[#564C44] mb-1"
                                          >
                                            {lang === "bn" ? "সাবটাইটেল" : "Subtitle"}
                                          </label>
                                          <input
                                            id={`c-choice-subtitle-${idx}`}
                                            type="text"
                                            maxLength={80}
                                            value={choice.subtitle}
                                            onChange={(e) =>
                                              updateChoiceField(
                                                idx,
                                                "subtitle",
                                                e.target.value,
                                              )
                                            }
                                            placeholder={
                                              lang === "bn"
                                                ? "যেমন: শান্ত টেবিল · সহজ আড্ডা"
                                                : "e.g., Quiet table · Easy pace"
                                            }
                                            className="w-full min-h-[40px] px-3 py-2 bg-[#FBF9F4] border border-[#D4C9B6] text-xs text-[#211D1A] placeholder:text-[#9A9087] focus:border-[#8C3A45] focus:outline-none"
                                          />
                                        </div>
                                      </div>

                                      <div>
                                        <label
                                          htmlFor={`c-choice-tab-${idx}`}
                                          className="block text-[11px] font-semibold tracking-[0.08em] uppercase text-[#564C44] mb-1"
                                        >
                                          {lang === "bn"
                                            ? "সংক্ষিপ্ত ট্যাব নাম (রিপ্লাই পেজে)"
                                            : "Short Tab Label (Reply Page)"}
                                        </label>
                                        <input
                                          id={`c-choice-tab-${idx}`}
                                          type="text"
                                          maxLength={30}
                                          value={choice.tabLabel}
                                          onChange={(e) =>
                                            updateChoiceField(
                                              idx,
                                              "tabLabel",
                                              e.target.value,
                                            )
                                          }
                                          placeholder={
                                            lang === "bn"
                                              ? "যেমন: কফি"
                                              : "e.g., Coffee"
                                          }
                                          className="w-full min-h-[40px] px-3 py-2 bg-[#FBF9F4] border border-[#D4C9B6] text-xs text-[#211D1A] placeholder:text-[#9A9087] focus:border-[#8C3A45] focus:outline-none"
                                        />
                                      </div>

                                      <div>
                                        <label
                                          htmlFor={`c-choice-desc-${idx}`}
                                          className="block text-[11px] font-semibold tracking-[0.08em] uppercase text-[#564C44] mb-1"
                                        >
                                          {lang === "bn" ? "বর্ণনা" : "Description"}
                                        </label>
                                        <textarea
                                          id={`c-choice-desc-${idx}`}
                                          rows={2}
                                          maxLength={220}
                                          value={choice.description}
                                          onChange={(e) =>
                                            updateChoiceField(
                                              idx,
                                              "description",
                                              e.target.value,
                                            )
                                          }
                                          placeholder={
                                            lang === "bn"
                                              ? "অপশনটি সম্পর্কে ছোট বর্ণনা"
                                              : "A short line describing this option"
                                          }
                                          className="w-full px-3 py-2 bg-[#FBF9F4] border border-[#D4C9B6] text-xs text-[#211D1A] placeholder:text-[#9A9087] focus:border-[#8C3A45] focus:outline-none resize-none"
                                        />
                                      </div>
                                      <p className="text-xs text-[#70645A] pt-1">
                                        {choice.id === "note"
                                          ? lang === "bn"
                                            ? "এই অপশনে প্রাপক শুধু বার্তা পাঠাবে (দিন, সময় বা জায়গা দেখাবে না)।"
                                            : "Message-only reply (no day, time, or place fields)."
                                          : lang === "bn"
                                            ? "এই অপশন বেছে নিলে প্রাপক দিন, সময় ও জায়গাও জানাতে পারবে।"
                                            : "Recipient can also submit day, time & place for this option."}
                                      </p>
                                    </div>
                                  );
                                })()}
                              </div>
                            )}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Drawer 3: Custom Song Upload (Recipient Only) */}
                    <div>
                      <button
                        type="button"
                        aria-expanded={openExtra.audio}
                        onClick={() => toggleExtra("audio")}
                        className="w-full min-h-[50px] py-3 flex items-center justify-between gap-3 text-left cursor-pointer group"
                      >
                        <span className="inline-flex items-center gap-2.5 text-sm font-medium text-[#211D1A] group-hover:text-[#8C3A45] transition-colors min-w-0">
                          <Music
                            className="w-4 h-4 text-[#70645A] group-hover:text-[#8C3A45] shrink-0"
                            strokeWidth={1.6}
                          />
                          <span className="truncate">
                            {lang === "bn" ? "ব্যাকগ্রাউন্ড গান" : "Background Song"}
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-2 text-xs text-[#70645A] min-w-0 max-w-[48%]">
                          <span className="truncate">{audioSummary}</span>
                          <ChevronDown
                            className={cn(
                              "w-4 h-4 shrink-0 transition-transform duration-200",
                              openExtra.audio && "rotate-180 text-[#8C3A45]",
                            )}
                            strokeWidth={1.7}
                          />
                        </span>
                      </button>

                      <AnimatePresence initial={false}>
                        {openExtra.audio && (
                          <motion.div
                            key="extra-audio"
                            initial={{ opacity: 0, y: -4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                            className="pb-5 pt-1 space-y-3"
                          >
                            <input
                              ref={audioInputRef}
                              type="file"
                              accept="audio/mpeg,audio/mp3,audio/mp4,audio/x-m4a,audio/wav,audio/ogg,audio/webm,.mp3,.m4a,.wav,.ogg,.webm"
                              className="hidden"
                              onChange={(e) => void handleAudioPick(e.target.files?.[0])}
                            />

                            {!uploadedAudio ? (
                              <button
                                type="button"
                                disabled={audioProcessing}
                                onClick={() => audioInputRef.current?.click()}
                                className="w-full min-h-[56px] flex items-center justify-center gap-2.5 px-4 py-4 border border-dashed border-[#C7B8A0] bg-[#FBF9F4] text-sm text-[#564C44] hover:border-[#8C3A45] hover:text-[#8C3A45] transition-colors cursor-pointer disabled:opacity-60"
                              >
                                {audioProcessing ? (
                                  <Loader2 className="w-4 h-4 animate-spin text-[#8C3A45]" />
                                ) : (
                                  <Music className="w-4 h-4" strokeWidth={1.6} />
                                )}
                                <span>
                                  {audioProcessing
                                    ? lang === "bn"
                                      ? "গানটি প্রস্তুত হচ্ছে..."
                                      : "Preparing clip..."
                                    : lang === "bn"
                                      ? "MP3 আপলোড করো (সর্বোচ্চ ১.৫ MB)"
                                      : "Upload MP3 clip (max 1.5 MB)"}
                                </span>
                              </button>
                            ) : (
                              <div className="space-y-2.5">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="min-w-0">
                                    <p className="text-sm font-medium text-[#211D1A] truncate">
                                      {uploadedAudio.name}
                                    </p>
                                    <p className="text-[11px] text-[#70645A] tabular-nums">
                                      {formatAudioSize(uploadedAudio.sizeBytes)}
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-2 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => audioInputRef.current?.click()}
                                      className="px-3 py-1.5 min-h-[34px] text-xs font-medium border border-[#CFC2AC] bg-[#FCF9F2] text-[#211D1A] hover:border-[#8C3A45] hover:text-[#8C3A45] transition-colors cursor-pointer whitespace-nowrap"
                                    >
                                      {lang === "bn" ? "বদলাও" : "Change"}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={handleRemoveAudio}
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] text-xs font-medium border border-[#8C3A45]/40 text-[#8C3A45] bg-[#FCF9F2] hover:bg-[#8C3A45]/8 transition-colors cursor-pointer whitespace-nowrap"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                      <span>{lang === "bn" ? "সরাও" : "Remove"}</span>
                                    </button>
                                  </div>
                                </div>
                                <audio
                                  controls
                                  preload="metadata"
                                  src={uploadedAudio.previewDataUrl}
                                  className="w-full h-9"
                                />
                              </div>
                            )}

                            {audioError && (
                              <p
                                role="alert"
                                className="text-xs text-[#732D37] bg-[#8C3A45]/8 border border-[#8C3A45]/30 px-3.5 py-2"
                              >
                                {audioError}
                              </p>
                            )}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>

                  {formError && (
                    <p
                      role="alert"
                      className="px-4 py-2.5 border border-[#8C3A45]/35 bg-[#8C3A45]/8 text-sm text-[#732D37]"
                    >
                      {formError}
                    </p>
                  )}

                  {saveError && (
                    <p
                      role="alert"
                      className="px-4 py-2.5 border border-[#8C3A45]/35 bg-[#8C3A45]/8 text-sm text-[#732D37]"
                    >
                      {saveError}
                    </p>
                  )}

                  {/* Single Unmistakable Primary CTA */}
                  <div className="pt-2 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={onBackHome}
                      className="inline-flex items-center gap-2 py-2.5 text-sm font-medium text-[#564C44] hover:text-[#211D1A] cursor-pointer min-h-[44px] whitespace-nowrap shrink-0"
                    >
                      <ArrowLeft className="w-4 h-4" strokeWidth={1.6} />
                      <span>{copy.back}</span>
                    </button>

                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleSealAndSave()}
                      className="group inline-flex items-center justify-center gap-2 px-7 py-3 bg-[#8C3A45] text-[#FCF9F2] text-sm font-medium hover:bg-[#732D37] transition-colors cursor-pointer min-h-[48px] disabled:opacity-65 shadow-[0_12px_26px_-12px_rgba(140,58,69,0.55)] whitespace-nowrap shrink-0"
                    >
                      {saving ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>
                            {lang === "bn" ? "তৈরি হচ্ছে..." : "Creating..."}
                          </span>
                        </>
                      ) : (
                        <>
                          <span>
                            {lang === "bn" ? "লিংক তৈরি করো" : "Create Link"}
                          </span>
                          <ArrowRight
                            className="w-4 h-4 transition-transform group-hover:translate-x-1"
                            strokeWidth={1.7}
                          />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* SHARE READY VIEW */}
          {creatorView === "share" && savedResult && (
            <motion.div
              key="c-share"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="text-center max-w-xl mx-auto mb-8">
                <h1 className="font-serif text-3xl sm:text-5xl font-medium text-[#211D1A] text-balance">
                  {copy.creatorHeading3}
                </h1>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Envelope Preview */}
                <div className="lg:col-span-5 flex flex-col items-center">
                  <div className="relative w-full max-w-[360px] aspect-[1.52/1] envelope-linen border border-[#CFC2AC] shadow-[0_20px_44px_-20px_rgba(52,39,28,0.32)]">
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 460 302"
                      preserveAspectRatio="none"
                      className="absolute inset-0 w-full h-full pointer-events-none"
                    >
                      <polygon
                        points="0,0 230,168 0,302"
                        fill="#EAE1D1"
                        stroke="#D4C9B6"
                        strokeWidth="1"
                      />
                      <polygon
                        points="460,0 230,168 460,302"
                        fill="#E6DCCB"
                        stroke="#D4C9B6"
                        strokeWidth="1"
                      />
                      <polygon
                        points="0,302 230,148 460,302"
                        fill="#F2EBDE"
                        stroke="#CFC3AE"
                        strokeWidth="1"
                      />
                      <polygon
                        points="0,0 460,0 230,170"
                        fill="#F4EEE3"
                        stroke="#CFC3AE"
                        strokeWidth="1"
                      />
                    </svg>
                    <div className="absolute top-3 right-4 postage-frame w-9 h-11 overflow-hidden rotate-[2deg]">
                      <img
                        src={POSTAGE_STAMP_IMAGE}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="absolute left-1/2 top-[41%] sm:top-[45%] -translate-x-1/2 -translate-y-1/2">
                      <div className="wax-seal w-11 h-11 sm:w-14 sm:h-14 rounded-full flex items-center justify-center">
                        <div className="wax-seal-ring w-8 h-8 sm:w-10 sm:h-10 rounded-full border border-[#F5D6DA]/30 flex items-center justify-center">
                          <span className="font-cursive text-base sm:text-xl text-[#F8E9E4] pt-0.5">
                            {(to.trim()[0] || "S").toUpperCase()}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="absolute inset-x-0 bottom-3 sm:bottom-5 text-center px-4">
                      <span className="block text-[9px] tracking-[0.22em] uppercase text-[#70645A]">
                        {copy.preparedFor}
                      </span>
                      <span className="font-cursive text-2xl sm:text-3xl text-[#211D1A] leading-tight block truncate">
                        {to.trim()}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onPreviewNote(savedResult.payload)}
                    className="mt-5 inline-flex items-center gap-2 min-h-[44px] text-sm font-medium text-[#8C3A45] hover:underline cursor-pointer whitespace-nowrap"
                  >
                    <Eye className="w-4 h-4" strokeWidth={1.6} />
                    <span>
                      {lang === "bn"
                        ? "প্রাপকের মতো খুলে দেখো"
                        : "Preview as recipient"}
                    </span>
                  </button>
                </div>

                {/* Dual-Link Toolkit */}
                <div className="lg:col-span-7 space-y-5">
                  <div className="relative cotton-sheet border border-[#D5C9B6] p-5 sm:p-7 space-y-4">
                    <div
                      aria-hidden="true"
                      className="washi-tape washi-sage absolute -top-3 right-8 w-20 h-5 rotate-[5deg]"
                    />

                    <div>
                      <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#564C44] mb-2">
                        {lang === "bn" ? "প্রাপকের লিংক" : "Share Link"}
                      </p>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          readOnly
                          value={savedResult.shareUrl}
                          onFocus={(e) => e.currentTarget.select()}
                          className="min-w-0 flex-1 min-h-[44px] px-3.5 py-2.5 bg-[#FBF9F4] border border-[#D4C9B6] text-xs text-[#564C44] truncate"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            void handleCopy(savedResult.shareUrl, setCopiedShare)
                          }
                          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#8C3A45] text-[#FCF9F2] text-sm font-medium hover:bg-[#732D37] transition-colors cursor-pointer shrink-0 min-h-[44px] whitespace-nowrap"
                        >
                          {copiedShare ? (
                            <Check className="w-4 h-4" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                          <span>
                            {copiedShare
                              ? copy.copied
                              : lang === "bn"
                                ? "লিংক কপি"
                                : "Copy Link"}
                          </span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => void handleNativeShare()}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-[#CFC2AC] bg-[#FBF9F4] text-sm font-medium text-[#211D1A] hover:border-[#8C3A45]/60 hover:text-[#8C3A45] transition-colors cursor-pointer min-h-[44px] whitespace-nowrap"
                      >
                        <Share2 className="w-4 h-4" strokeWidth={1.6} />
                        <span>
                          {lang === "bn" ? "মোবাইলে শেয়ার" : "Share via Device"}
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={storyLoading}
                        onClick={() => void handleDownloadStory()}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-[#CFC2AC] bg-[#FBF9F4] text-sm font-medium text-[#211D1A] hover:border-[#8C3A45]/60 hover:text-[#8C3A45] transition-colors cursor-pointer disabled:opacity-60 min-h-[44px] whitespace-nowrap"
                      >
                        {storySaved ? (
                          <Check className="w-4 h-4 text-[#8C3A45]" />
                        ) : (
                          <Download className="w-4 h-4" strokeWidth={1.6} />
                        )}
                        <span>
                          {storyLoading
                            ? lang === "bn"
                              ? "তৈরি হচ্ছে..."
                              : "Generating..."
                            : storySaved
                              ? lang === "bn"
                                ? "সেভ হয়েছে"
                                : "Story Saved"
                              : lang === "bn"
                                ? "স্টোরি PNG"
                                : "Story PNG"}
                        </span>
                      </button>

                      <a
                        href={whatsappHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-[#CFC2AC] bg-[#FBF9F4] text-sm font-medium text-[#211D1A] hover:border-[#8C3A45]/60 hover:text-[#8C3A45] transition-colors min-h-[44px] whitespace-nowrap"
                      >
                        <MessageCircle className="w-4 h-4" strokeWidth={1.6} />
                        <span>WhatsApp</span>
                      </a>

                      <button
                        type="button"
                        onClick={() =>
                          void handleCopy(shareMessage, setCopiedMessenger)
                        }
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-[#CFC2AC] bg-[#FBF9F4] text-sm font-medium text-[#211D1A] hover:border-[#8C3A45]/60 hover:text-[#8C3A45] transition-colors cursor-pointer min-h-[44px] whitespace-nowrap"
                      >
                        {copiedMessenger ? (
                          <Check className="w-4 h-4 text-[#8C3A45]" strokeWidth={1.8} />
                        ) : (
                          <MessageCircle className="w-4 h-4" strokeWidth={1.6} />
                        )}
                        <span>
                          {copiedMessenger
                            ? lang === "bn"
                              ? "কপি হয়েছে"
                              : "Copied"
                            : lang === "bn"
                              ? "মেসেঞ্জার মেসেজ"
                              : "Messenger Text"}
                        </span>
                      </button>
                    </div>

                    {isAnonymous && (
                      <p className="text-xs text-[#564C44] bg-[#F6F0E4] border border-[#DFD5C3] px-3.5 py-2.5">
                        {lang === "bn"
                          ? "নাম গোপন রাখতে বন্ধুর মাধ্যমে, আলাদা আইডি বা স্টোরি লিংকে পাঠাও।"
                          : "Send via a friend, alternate account, or Story link to stay anonymous."}
                      </p>
                    )}
                  </div>

                  {/* Private Inbox Link */}
                  <div className="cotton-sheet border border-[#8C3A45]/45 p-5 sm:p-7 space-y-4">
                    <div className="flex items-start gap-2.5">
                      <Lock
                        className="w-4 h-4 text-[#8C3A45] shrink-0 mt-0.5"
                        strokeWidth={1.7}
                      />
                      <div>
                        <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#8C3A45]">
                          {lang === "bn"
                            ? "গোপন ইনবক্স (কাউকে দিও না)"
                            : "Private Inbox (Keep Private)"}
                        </p>
                        <p className="text-xs text-[#564C44] mt-1">
                          {lang === "bn"
                            ? "সব উত্তর এখানে দেখা যাবে। 'আমার চিঠি'-তেও সেভ আছে।"
                            : "Read replies here, also saved under My Notes."}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        readOnly
                        value={savedResult.inboxUrl}
                        onFocus={(e) => e.currentTarget.select()}
                        className="min-w-0 flex-1 min-h-[42px] px-3.5 py-2 bg-[#FBF9F4] border border-[#8C3A45]/35 text-xs text-[#564C44] truncate"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          void handleCopy(savedResult.inboxUrl, setCopiedInbox)
                        }
                        className="inline-flex items-center justify-center gap-2 px-4 py-2 border border-[#8C3A45] text-[#8C3A45] bg-[#FCF9F2] text-xs font-medium hover:bg-[#8C3A45]/8 transition-colors cursor-pointer shrink-0 min-h-[42px] whitespace-nowrap"
                      >
                        {copiedInbox ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {copiedInbox
                            ? lang === "bn"
                              ? "কপি হয়েছে"
                              : "Copied"
                            : lang === "bn"
                              ? "ইনবক্স কপি"
                              : "Copy Inbox"}
                        </span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onOpenInbox(savedResult.inboxKey, savedResult.privateKey)
                      }
                      className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#8C3A45] text-[#FCF9F2] text-sm font-medium hover:bg-[#732D37] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Inbox className="w-4 h-4" strokeWidth={1.6} />
                      <span>
                        {lang === "bn" ? "সিক্রেট ইনবক্স খোলো" : "Open My Secret Inbox"}
                      </span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <button
                      type="button"
                      onClick={handleEditNote}
                      className="inline-flex items-center gap-2 py-2 min-h-[44px] text-sm font-medium text-[#564C44] hover:text-[#211D1A] cursor-pointer whitespace-nowrap"
                    >
                      <ArrowLeft className="w-4 h-4" strokeWidth={1.6} />
                      <span>{lang === "bn" ? "চিঠি সম্পাদনা" : "Edit Note"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleCreateAnother}
                      className="inline-flex items-center gap-1.5 py-2 min-h-[44px] text-sm font-medium text-[#8C3A45] hover:underline cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-4 h-4" strokeWidth={1.8} />
                      <span>
                        {lang === "bn"
                          ? "আরেকজনের জন্য বানাও"
                          : "Make Another Note"}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
};
