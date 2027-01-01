import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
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

type CreatorStep = 0 | 1 | 2 | 3;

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
  onLangChange,
  onPreviewNote,
  onOpenInbox,
  onBackHome,
}) => {
  const copy = UI_COPY[lang];
  const [step, setStep] = useState<CreatorStep>(0);
  const [mode, setMode] = useState<NoteMode>("newyear");
  const [to, setTo] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [from, setFrom] = useState("");
  const [anonymousHint, setAnonymousHint] = useState("");
  const [envelopeHeading, setEnvelopeHeading] = useState("");
  const [note, setNote] = useState(STARTER_TEMPLATES.newyear[lang][0].text);
  const [ask, setAsk] = useState(MODE_INFO.newyear.defaultAsk);

  // Full 4 keepsake prints customization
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

  // Full Chapter 04 Choice Options customization
  const [customChoices, setCustomChoices] = useState<CustomChoiceDef[]>(() =>
    buildDefaultChoices("newyear", lang),
  );
  const [choicesCustomized, setChoicesCustomized] = useState(false);

  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedResult, setSavedResult] = useState<SaveNoteResult | null>(null);

  const [copiedShare, setCopiedShare] = useState(false);
  const [copiedMessenger, setCopiedMessenger] = useState(false);
  const [copiedInbox, setCopiedInbox] = useState(false);
  const [storyLoading, setStoryLoading] = useState(false);
  const [storySaved, setStorySaved] = useState(false);

  const modeCards = MODE_CARDS[mode];

  // Keep unedited choice options and starter template synced even when the top header EN | বাংলা switch is used
  useEffect(() => {
    if (!choicesCustomized) {
      setCustomChoices(buildDefaultChoices(mode, lang));
    }
    const otherLang: AppLang = lang === "bn" ? "en" : "bn";
    const otherTemplates = STARTER_TEMPLATES[mode][otherLang].map((t) => t.text);
    if (otherTemplates.includes(note)) {
      const idx = otherTemplates.indexOf(note);
      setNote(STARTER_TEMPLATES[mode][lang][idx]?.text ?? STARTER_TEMPLATES[mode][lang][0].text);
    }
  }, [lang, mode, choicesCustomized]);

  const handleModeSelect = (nextMode: NoteMode) => {
    setMode(nextMode);
    setAsk(MODE_INFO[nextMode].defaultAsk);
    setNote(STARTER_TEMPLATES[nextMode][lang][0].text);
    if (!choicesCustomized) {
      setCustomChoices(buildDefaultChoices(nextMode, lang));
    }
    setSavedResult(null);
  };

  const handleLangSelect = (nextLang: AppLang) => {
    onLangChange(nextLang);
    const allCurrentTemplates = STARTER_TEMPLATES[mode][lang].map((t) => t.text);
    if (allCurrentTemplates.includes(note)) {
      setNote(STARTER_TEMPLATES[mode][nextLang][0].text);
    }
    if (!choicesCustomized) {
      setCustomChoices(buildDefaultChoices(mode, nextLang));
    }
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
              ? `গানটির সাইজ বেশি বড়। সর্বোচ্চ ${formatAudioSize(MAX_AUDIO_FILE_BYTES)} (প্রায় ৩০–৯০ সেকেন্ডের ক্লিপ) আপলোড করো।`
              : `This file is too large. Please upload a short clip up to ${formatAudioSize(MAX_AUDIO_FILE_BYTES)} (around 30–90 seconds).`,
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

  const validateLetterStep = (): boolean => {
    if (!to.trim()) {
      setFormError(
        lang === "bn"
          ? "যার জন্য বানাচ্ছো তার নাম লেখো।"
          : "Please add the recipient's name.",
      );
      return false;
    }
    if (!note.trim()) {
      setFormError(
        lang === "bn"
          ? "একটি ছোট চিঠি লিখে দাও।"
          : "Please write a short note before continuing.",
      );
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
    if (!validateLetterStep()) {
      setStep(1);
      return;
    }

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
      setStep(3);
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

  const handleCreateAnother = () => {
    setTo("");
    setSavedResult(null);
    setSaveError(null);
    setCopiedShare(false);
    setCopiedInbox(false);
    setStorySaved(false);
    setUploadedAudio(null);
    setAudioError(null);
    setStep(1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const shareTextEncoded = encodeURIComponent(
    savedResult
      ? isAnonymous
        ? lang === "bn"
          ? `কেউ একজন তোমার জন্য একটি গোপন ২০২৭ চিঠি রেখে গেছে — লিংকটি খুলে সিল ভেঙে দেখে নাও:\n${savedResult.shareUrl}`
          : `Someone left a sealed 2027 note for you — tap to break the seal and read:\n${savedResult.shareUrl}`
        : lang === "bn"
          ? `তোমার জন্য একটি ছোট ২০২৭ চিঠি বানিয়েছি — লিংকটি খুলে সিল ভেঙে দেখে নাও:\n${savedResult.shareUrl}`
          : `I crafted a small sealed 2027 note for you — tap to break the seal and read:\n${savedResult.shareUrl}`
      : "",
  );

  const whatsappHref = `https://wa.me/?text=${shareTextEncoded}`;
  const messengerCopyText = savedResult
    ? isAnonymous
      ? lang === "bn"
        ? `কেউ একজন তোমার জন্য একটি গোপন ২০২৭ চিঠি রেখে গেছে — লিংকটি খুলে সিল ভেঙে দেখে নাও:\n${savedResult.shareUrl}`
        : `Someone left a sealed 2027 note for you — tap to break the seal and read:\n${savedResult.shareUrl}`
      : lang === "bn"
        ? `তোমার জন্য একটি ছোট ২০২৭ চিঠি বানিয়েছি — লিংকটি খুলে সিল ভেঙে দেখে নাও:\n${savedResult.shareUrl}`
        : `I crafted a small sealed 2027 note for you — tap to break the seal and read:\n${savedResult.shareUrl}`
    : "";

  const uploadedCount = cardImages.filter(Boolean).length;

  return (
    <section className="min-h-[calc(100vh-5rem)] py-10 sm:py-12 px-4 sm:px-6">
      <div className="w-full max-w-4xl mx-auto">
        {/* Clean 4-step creator progress strip */}
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2.5 sm:gap-9 mb-8 sm:mb-10 text-[11px] sm:text-[12px] tracking-[0.12em] sm:tracking-[0.14em] uppercase">
          {[
            { id: 0, label: lang === "bn" ? "০১ আবহ" : "01 Mood" },
            { id: 1, label: lang === "bn" ? "০২ চিঠি" : "02 Letter" },
            { id: 2, label: lang === "bn" ? "০৩ ছবি ও পছন্দ" : "03 Photos & Choices" },
            { id: 3, label: lang === "bn" ? "০৪ শেয়ার" : "04 Share" },
          ].map((item) => {
            const active = step === item.id;
            const unlocked =
              item.id <= step || (item.id === 3 && Boolean(savedResult));
            return (
              <button
                key={item.id}
                type="button"
                disabled={!unlocked}
                onClick={() => {
                  if (!unlocked) return;
                  if (item.id < 3 && step === 3) setSavedResult(null);
                  setStep(item.id as CreatorStep);
                }}
                className={cn(
                  "relative pb-1.5 transition-colors whitespace-nowrap",
                  active
                    ? "text-[#8C3A45] font-semibold"
                    : unlocked
                      ? "text-[#564C44] hover:text-[#211D1A] cursor-pointer"
                      : "text-[#A79E95] cursor-not-allowed",
                )}
              >
                {item.label}
                {active && (
                  <span className="absolute left-0 right-0 bottom-0 h-[1.5px] bg-[#8C3A45]" />
                )}
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          {/* STEP 1: Pick Mode & Language */}
          {step === 0 && (
            <motion.div
              key="c-step-0"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="text-center max-w-2xl mx-auto mb-10">
                <h1 className="font-serif text-3xl sm:text-5xl font-medium text-[#211D1A] text-balance mb-3">
                  {copy.creatorHeading1}
                </h1>
                <p className="text-[15px] text-[#564C44] mb-6">
                  {copy.creatorSub1}
                </p>

                <div
                  role="group"
                  aria-label="Choose note language"
                  className="inline-flex items-center p-1 bg-[#E7DEC9] border border-[#CFC3AF]"
                >
                  <button
                    type="button"
                    onClick={() => handleLangSelect("en")}
                    className={cn(
                      "px-5 py-2 text-sm font-medium transition-colors cursor-pointer",
                      lang === "en"
                        ? "bg-[#FCF9F2] text-[#8C3A45] shadow-xs"
                        : "text-[#564C44] hover:text-[#211D1A]",
                    )}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLangSelect("bn")}
                    className={cn(
                      "px-5 py-2 text-sm font-medium transition-colors cursor-pointer",
                      lang === "bn"
                        ? "bg-[#FCF9F2] text-[#8C3A45] shadow-xs"
                        : "text-[#564C44] hover:text-[#211D1A]",
                    )}
                  >
                    বাংলা
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
                {MODES.map((m, idx) => {
                  const info = MODE_INFO[m];
                  const selected = mode === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => handleModeSelect(m)}
                      aria-pressed={selected}
                      className={cn(
                        "group relative flex flex-col h-full text-left cotton-sheet border transition-colors cursor-pointer overflow-visible",
                        selected
                          ? "border-[#8C3A45] shadow-[0_18px_40px_-20px_rgba(140,58,69,0.38)]"
                          : "border-[#D5C9B6] hover:border-[#9E7D4B]",
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "washi-tape absolute -top-2.5 left-1/2 -translate-x-1/2 w-14 h-4 z-20",
                          idx === 0
                            ? "washi-cream -rotate-[4deg]"
                            : idx === 1
                              ? "washi-sage rotate-[3deg]"
                              : "washi-rose -rotate-[2deg]",
                        )}
                      />
                      <div className="aspect-[4/3] w-full overflow-hidden bg-[#EAE3D7]">
                        <img
                          src={info.image}
                          alt={info.alt}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>
                      <div className="flex flex-col flex-1 p-5">
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="text-[11px] tracking-[0.16em] uppercase text-[#70645A]">
                            {lang === "bn" ? info.subtitleBn : info.subtitleEn}
                          </span>
                          {selected && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#8C3A45]">
                              <Check className="w-3.5 h-3.5" strokeWidth={2} />
                              {lang === "bn" ? "বাছাই হয়েছে" : "Selected"}
                            </span>
                          )}
                        </div>
                        <h2 className="font-serif text-2xl font-medium text-[#211D1A] mb-2">
                          {lang === "bn" ? info.titleBn : info.titleEn}
                        </h2>
                        <p className="text-sm leading-relaxed text-[#564C44] mt-auto">
                          {lang === "bn" ? info.descBn : info.descEn}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="mt-10 pt-6 border-t border-[#DFD5C3] flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={onBackHome}
                  className="inline-flex items-center gap-2 py-2.5 text-sm font-medium text-[#564C44] hover:text-[#211D1A] cursor-pointer min-h-[44px]"
                >
                  <ArrowLeft className="w-4 h-4" strokeWidth={1.6} />
                  <span>{copy.back}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="group inline-flex items-center gap-2 px-7 py-3 bg-[#8C3A45] text-[#FCF9F2] text-sm font-medium hover:bg-[#732D37] transition-colors cursor-pointer min-h-[46px]"
                >
                  <span>{lang === "bn" ? "চিঠি ও পরিচয় লেখো" : "Write Your Letter"}</span>
                  <ArrowRight
                    className="w-4 h-4 transition-transform group-hover:translate-x-1"
                    strokeWidth={1.7}
                  />
                </button>
              </div>
            </motion.div>
          )}

          {/* STEP 2: Identity (Named vs Anonymous + Hint), Envelope Heading & Letter */}
          {step === 1 && (
            <motion.div
              key="c-step-1"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-2xl mx-auto"
            >
              <div className="text-center mb-9">
                <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#211D1A] mb-2">
                  {copy.creatorHeading2}
                </h1>
                <p className="text-[15px] text-[#564C44]">{copy.creatorSub2}</p>
              </div>

              <div className="relative">
                <div
                  aria-hidden="true"
                  className="hidden sm:block absolute -inset-2.5 bg-[#ECE2D0] border border-[#D4C7B2] torn-sheet rotate-[1.2deg]"
                />
                <div
                  aria-hidden="true"
                  className="washi-tape washi-sage absolute -top-3 left-8 w-20 h-5 -rotate-[5deg] z-20"
                />
                <BrassPaperclip className="absolute -top-6 right-7 w-7 h-16 rotate-[5deg] z-20" />

                <div className="relative cotton-sheet border border-[#D5C9B6] p-6 sm:p-10 space-y-6">
                  {/* Recipient Name */}
                  <div>
                    <label
                      htmlFor="c-to"
                      className="block text-[11px] font-semibold tracking-[0.18em] uppercase text-[#564C44] mb-2"
                    >
                      {lang === "bn" ? "যার জন্য (প্রাপক) *" : "Recipient Name (To) *"}
                    </label>
                    <input
                      id="c-to"
                      type="text"
                      maxLength={40}
                      value={to}
                      onChange={(e) => {
                        setTo(e.target.value);
                        setFormError(null);
                      }}
                      placeholder={lang === "bn" ? "যেমন: নুসরাত, রাফি..." : "e.g., Sarah, Rafi..."}
                      className="w-full px-4 py-3 bg-[#FBF9F4] border border-[#D4C9B6] text-[15px] text-[#211D1A] placeholder:text-[#9A9087] focus:border-[#8C3A45] focus:outline-none"
                    />
                  </div>

                  {/* Sender Identity Mode: Named vs Anonymous Mystery */}
                  <div className="p-4 bg-[#F6F0E4] border border-[#DFD5C3] space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        {isAnonymous ? (
                          <EyeOff className="w-4 h-4 text-[#8C3A45]" strokeWidth={1.7} />
                        ) : (
                          <Eye className="w-4 h-4 text-[#564C44]" strokeWidth={1.7} />
                        )}
                        <span className="text-sm font-medium text-[#211D1A]">
                          {lang === "bn" ? "গোপন প্রেরক (Anonymous) মোড" : "Anonymous Mystery Mode"}
                        </span>
                      </div>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={isAnonymous}
                        onClick={() => setIsAnonymous((prev) => !prev)}
                        className={cn(
                          "relative w-12 h-7 shrink-0 border transition-colors cursor-pointer",
                          isAnonymous
                            ? "bg-[#8C3A45] border-[#8C3A45]"
                            : "bg-[#E7DEC9] border-[#CFC3AF]",
                        )}
                      >
                        <span
                          className={cn(
                            "block w-5 h-5 bg-[#FCF9F2] transition-transform duration-200 absolute top-[3px]",
                            isAnonymous ? "translate-x-[23px]" : "translate-x-[3px]",
                          )}
                        />
                      </button>
                    </div>

                    {isAnonymous ? (
                      <div className="space-y-2.5">
                        <p className="text-xs text-[#564C44] leading-relaxed">
                          {lang === "bn"
                            ? "খামে ও চিঠিতে তোমার নামের বদলে “গোপন একজন মানুষ” দেখাবে। চাইলে ছোট একটা ইঙ্গিত (hint) যোগ করতে পারো।"
                            : "The envelope and letter will show “Someone who cares” instead of your name. You can add an optional clue below."}
                        </p>
                        <label
                          htmlFor="c-hint"
                          className="block text-[11px] font-semibold tracking-[0.16em] uppercase text-[#564C44]"
                        >
                          {lang === "bn" ? "ছোট ইঙ্গিত / ক্লু (ঐচ্ছিক)" : "Mystery Hint / Clue (Optional)"}
                        </label>
                        <input
                          id="c-hint"
                          type="text"
                          maxLength={120}
                          value={anonymousHint}
                          onChange={(e) => setAnonymousHint(e.target.value)}
                          placeholder={
                            lang === "bn"
                              ? "যেমন: গত শীতে যে তোমাকে কফি খাইয়েছিল..."
                              : "e.g., Someone who always notices your laugh..."
                          }
                          className="w-full px-3.5 py-2.5 bg-[#FCF9F2] border border-[#D4C9B6] text-sm text-[#211D1A] placeholder:text-[#9A9087] focus:border-[#8C3A45] focus:outline-none"
                        />
                      </div>
                    ) : (
                      <div>
                        <label
                          htmlFor="c-from"
                          className="block text-[11px] font-semibold tracking-[0.16em] uppercase text-[#564C44] mb-1.5"
                        >
                          {lang === "bn" ? "তোমার নাম (প্রেরক)" : "Your Name (From)"}
                        </label>
                        <input
                          id="c-from"
                          type="text"
                          maxLength={40}
                          value={from}
                          onChange={(e) => setFrom(e.target.value)}
                          placeholder={
                            lang === "bn"
                              ? "যেমন: তানভীর, তোমার বন্ধু..."
                              : "e.g., Tanvir, Your Friend..."
                          }
                          className="w-full px-3.5 py-2.5 bg-[#FCF9F2] border border-[#D4C9B6] text-sm text-[#211D1A] placeholder:text-[#9A9087] focus:border-[#8C3A45] focus:outline-none"
                        />
                      </div>
                    )}
                  </div>

                  {/* Optional Custom Envelope Heading */}
                  <div>
                    <label
                      htmlFor="c-heading"
                      className="block text-[11px] font-semibold tracking-[0.18em] uppercase text-[#564C44] mb-2"
                    >
                      {lang === "bn"
                        ? "খামের উপরের শিরোনাম (ঐচ্ছিক)"
                        : "Custom Envelope Headline (Optional)"}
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
                      className="w-full px-4 py-2.5 bg-[#FBF9F4] border border-[#D4C9B6] text-sm text-[#211D1A] placeholder:text-[#9A9087] focus:border-[#8C3A45] focus:outline-none"
                    />
                  </div>

                  {/* 1-tap curated starters */}
                  <div>
                    <p className="text-[11px] font-semibold tracking-[0.18em] uppercase text-[#564C44] mb-2.5">
                      {lang === "bn" ? "তৈরি টেমপ্লেট" : "Quick Starters"}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {STARTER_TEMPLATES[mode][lang].map((tpl) => {
                        const active = note.trim() === tpl.text.trim();
                        return (
                          <button
                            key={tpl.id}
                            type="button"
                            onClick={() => setNote(tpl.text)}
                            className={cn(
                              "px-3.5 py-1.5 text-xs font-medium border transition-colors cursor-pointer",
                              active
                                ? "bg-[#8C3A45] text-[#FCF9F2] border-[#8C3A45]"
                                : "bg-[#FBF9F4] text-[#564C44] border-[#D4C9B6] hover:border-[#8C3A45]/60",
                            )}
                          >
                            {tpl.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Letter message */}
                  <div>
                    <div className="flex items-baseline justify-between mb-2">
                      <label
                        htmlFor="c-note"
                        className="block text-[11px] font-semibold tracking-[0.18em] uppercase text-[#564C44]"
                      >
                        {lang === "bn" ? "তোমার চিঠি *" : "Your Letter *"}
                      </label>
                      <span className="text-[11px] text-[#70645A] tabular-nums">
                        {note.length} / 800
                      </span>
                    </div>
                    <textarea
                      id="c-note"
                      rows={6}
                      maxLength={800}
                      value={note}
                      onChange={(e) => {
                        setNote(e.target.value);
                        setFormError(null);
                      }}
                      className="w-full px-4 py-3 bg-[#FBF9F4] border border-[#D4C9B6] font-serif text-[19px] leading-relaxed text-[#211D1A] focus:border-[#8C3A45] focus:outline-none resize-none"
                    />
                  </div>

                  {formError && (
                    <p
                      role="alert"
                      className="px-4 py-2.5 border border-[#8C3A45]/35 bg-[#8C3A45]/8 text-sm text-[#732D37]"
                    >
                      {formError}
                    </p>
                  )}

                  <div className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-[#E5DEC9]">
                    <button
                      type="button"
                      onClick={() => setStep(0)}
                      className="inline-flex items-center gap-2 py-2.5 text-sm font-medium text-[#564C44] hover:text-[#211D1A] cursor-pointer min-h-[44px]"
                    >
                      <ArrowLeft className="w-4 h-4" strokeWidth={1.6} />
                      <span>{copy.back}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (validateLetterStep()) {
                          setStep(2);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }
                      }}
                      className="group inline-flex items-center gap-2 px-7 py-3 bg-[#8C3A45] text-[#FCF9F2] text-sm font-medium hover:bg-[#732D37] transition-colors cursor-pointer min-h-[46px]"
                    >
                      <span>
                        {lang === "bn" ? "ছবি ও পছন্দ সাজাও" : "Photos & Choice Options"}
                      </span>
                      <ArrowRight
                        className="w-4 h-4 transition-transform group-hover:translate-x-1"
                        strokeWidth={1.7}
                      />
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* STEP 3: Full 4 Photo Card Uploads + Custom Choice Options Editor */}
          {step === 2 && (
            <motion.div
              key="c-step-2"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-3xl mx-auto space-y-8"
            >
              <div className="text-center max-w-2xl mx-auto">
                <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#211D1A] mb-2">
                  {lang === "bn"
                    ? "নিজের ছবি ও পছন্দের অপশন সাজাও"
                    : "Customize prints & choice options"}
                </h1>
                <p className="text-[15px] text-[#564C44]">
                  {lang === "bn"
                    ? "আপলোড করা ছবিগুলো স্বয়ংক্রিয়ভাবে কম্প্রেস হয়ে ক্লাউডে সেভ হবে — প্রাপক অন্য ফোনেও দেখতে পাবে।"
                    : "Uploaded photos are compressed automatically and saved securely so Person B sees them on any device."}
                </p>
              </div>

              {/* 4 Keepsake Prints Editor */}
              <div className="cotton-sheet border border-[#D5C9B6] p-6 sm:p-8 space-y-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[#E5DEC9]">
                  <div>
                    <h2 className="font-serif text-2xl font-medium text-[#211D1A]">
                      {lang === "bn"
                        ? "৪টি স্মৃতির ছবি কার্ড"
                        : "Four Keepsake Photo Prints"}
                    </h2>
                    <p className="text-xs text-[#70645A] mt-1">
                      {lang === "bn"
                        ? "প্রতিটি কার্ডে নিজের ছবি দাও আর চাইলে উপরের নাম (যেমন: প্রথম দেখা, সেরা স্মৃতি) নির্বাচন করো।"
                        : "Swap any photo and pick a quick preset title (or write your own). Blank fields use the defaults."}
                    </p>
                  </div>
                  <span className="text-xs text-[#70645A] tabular-nums">
                    {uploadedCount} / 4{" "}
                    {lang === "bn" ? "টি ছবি আপলোড হয়েছে" : "custom photos added"}
                  </span>
                </div>

                {uploadError && (
                  <p
                    role="alert"
                    className="text-xs text-[#732D37] bg-[#8C3A45]/8 border border-[#8C3A45]/30 px-3.5 py-2.5"
                  >
                    {uploadError}
                  </p>
                )}

                <div className="space-y-4">
                  {modeCards.map((c, idx) => {
                    const customImg = cardImages[idx];
                    const isBusy = uploadingIndex === idx;
                    return (
                      <div
                        key={c.id}
                        className="flex flex-col sm:flex-row gap-4 p-4 bg-[#FBF9F4] border border-[#DFD5C3]"
                      >
                        <div className="sm:w-36 shrink-0 space-y-2">
                          <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EAE3D7] border border-[#D4C9B6]">
                            <img
                              src={customImg || c.image}
                              alt={c.alt}
                              className="w-full h-full object-cover"
                            />
                            {customImg && (
                              <button
                                type="button"
                                onClick={() => handleRemoveImage(idx)}
                                aria-label={
                                  lang === "bn" ? "ছবি সরিয়ে ফেলো" : "Remove uploaded photo"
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
                            onChange={(e) => handleImagePick(idx, e.target.files?.[0])}
                          />
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => fileInputRefs.current[idx]?.click()}
                            className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium border border-[#CFC2AC] bg-[#FCF9F2] text-[#211D1A] hover:border-[#8C3A45] hover:text-[#8C3A45] transition-colors cursor-pointer disabled:opacity-60"
                          >
                            {isBusy ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <ImagePlus className="w-3.5 h-3.5" strokeWidth={1.7} />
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
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[#70645A] tabular-nums">
                              {lang === "bn" ? "স্মৃতি কার্ড" : "Memory Print"} {c.number}
                            </p>
                            <span className="text-[11px] text-[#8C7F73]">
                              {lang === "bn" ? "ঐচ্ছিক — ফাঁকা রাখলে ডিফল্ট দেখাবে" : "Optional — blanks use default"}
                            </span>
                          </div>

                          {/* 1-tap Memory Title Presets */}
                          <div className="space-y-1.5">
                            <span className="block text-[11px] font-medium text-[#564C44]">
                              {lang === "bn" ? "দ্রুত শিরোনাম বেছে নাও:" : "Quick memory labels:"}
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {MEMORY_PRESETS[lang].map((preset) => {
                                const isPicked = cardTitles[idx].trim() === preset;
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
                                      "px-2.5 py-1 text-[11px] font-medium border transition-colors cursor-pointer",
                                      isPicked
                                        ? "bg-[#8C3A45] text-[#FCF9F2] border-[#8C3A45]"
                                        : "bg-[#FCF9F2] text-[#564C44] border-[#D4C9B6] hover:border-[#8C3A45]/60 hover:text-[#211D1A]",
                                    )}
                                  >
                                    {preset}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <div>
                            <label
                              htmlFor={`c-card-title-${idx}`}
                              className="block text-[11px] font-semibold tracking-[0.1em] uppercase text-[#564C44] mb-1"
                            >
                              {lang === "bn"
                                ? "ছবির শিরোনাম (যেমন: প্রথম দেখা)"
                                : "Memory Title (e.g. First Meeting)"}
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
                              placeholder={lang === "bn" ? c.titleBn : c.titleEn}
                              className="w-full px-3 py-2 bg-[#FCF9F2] border border-[#D4C9B6] text-sm font-medium text-[#211D1A] placeholder:text-[#9A9087] focus:border-[#8C3A45] focus:outline-none"
                            />
                          </div>

                          <div>
                            <label
                              htmlFor={`c-card-caption-${idx}`}
                              className="block text-[11px] font-semibold tracking-[0.1em] uppercase text-[#564C44] mb-1"
                            >
                              {lang === "bn"
                                ? "ছবির নিচের ছোট ক্যাপশন"
                                : "Short Front Caption"}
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
                              placeholder={lang === "bn" ? c.captionBn : c.captionEn}
                              className="w-full px-3 py-2 bg-[#FCF9F2] border border-[#D4C9B6] text-sm text-[#211D1A] placeholder:text-[#9A9087] focus:border-[#8C3A45] focus:outline-none"
                            />
                          </div>

                          <div>
                            <label
                              htmlFor={`c-card-back-${idx}`}
                              className="block text-[11px] font-semibold tracking-[0.1em] uppercase text-[#564C44] mb-1"
                            >
                              {lang === "bn"
                                ? "কার্ড উল্টালে যে গোপন নোট দেখাবে"
                                : "Back-of-Card Secret Note"}
                            </label>
                            <textarea
                              id={`c-card-back-${idx}`}
                              rows={2}
                              maxLength={220}
                              value={cardBackNotes[idx]}
                              onChange={(e) => {
                                const next = [...cardBackNotes];
                                next[idx] = e.target.value;
                                setCardBackNotes(next);
                              }}
                              placeholder={
                                lang === "bn"
                                  ? c.backNoteBn
                                  : c.backNoteEn
                              }
                              className="w-full px-3 py-2 bg-[#FCF9F2] border border-[#D4C9B6] text-xs text-[#211D1A] placeholder:text-[#9A9087] focus:border-[#8C3A45] focus:outline-none resize-none"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Chapter 04 Custom Choice Options Editor */}
              <div className="cotton-sheet border border-[#D5C9B6] p-6 sm:p-8 space-y-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="font-serif text-2xl font-medium text-[#211D1A]">
                      {lang === "bn"
                        ? "দেখা / পছন্দের ৩টি অপশন"
                        : "Chapter 04 Choice Options"}
                    </h2>
                    <p className="text-xs text-[#70645A] mt-1">
                      {lang === "bn"
                        ? "প্রাপক কোনটি পছন্দ করে (যেমন: কফি, সিনেমা বা শুধু নোট) তা ইচ্ছেমতো পরিবর্তন করো।"
                        : "Turn this off for a pure New Year wish, or customize all 3 options Person B can choose from."}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={ask}
                    onClick={() => setAsk((prev) => !prev)}
                    className={cn(
                      "relative w-12 h-7 shrink-0 border transition-colors cursor-pointer",
                      ask
                        ? "bg-[#8C3A45] border-[#8C3A45]"
                        : "bg-[#E7DEC9] border-[#CFC3AF]",
                    )}
                  >
                    <span
                      className={cn(
                        "block w-5 h-5 bg-[#FCF9F2] transition-transform duration-200 absolute top-[3px]",
                        ask ? "translate-x-[23px]" : "translate-x-[3px]",
                      )}
                    />
                  </button>
                </div>

                {ask && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-[#E5DEC9]">
                    {customChoices.map((choice, idx) => (
                      <div
                        key={choice.id}
                        className="p-4 bg-[#FBF9F4] border border-[#DFD5C3] space-y-3"
                      >
                        <p className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[#70645A] tabular-nums">
                          {lang === "bn" ? `অপশন ০${idx + 1}` : `Option 0${idx + 1}`}
                        </p>

                        <div>
                          <label
                            htmlFor={`c-choice-title-${idx}`}
                            className="block text-[11px] font-semibold tracking-[0.08em] uppercase text-[#564C44] mb-1"
                          >
                            {lang === "bn" ? "অপশনের নাম" : "Option Title"}
                          </label>
                          <input
                            id={`c-choice-title-${idx}`}
                            type="text"
                            maxLength={60}
                            value={choice.title}
                            onChange={(e) =>
                              updateChoiceField(idx, "title", e.target.value)
                            }
                            placeholder={lang === "bn" ? "শিরোনাম" : "Title"}
                            className="w-full px-3 py-2 bg-[#FCF9F2] border border-[#D4C9B6] text-sm font-medium text-[#211D1A] focus:border-[#8C3A45] focus:outline-none"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor={`c-choice-subtitle-${idx}`}
                            className="block text-[11px] font-semibold tracking-[0.08em] uppercase text-[#564C44] mb-1"
                          >
                            {lang === "bn" ? "ছোট সাবটাইটেল" : "Short Subtitle"}
                          </label>
                          <input
                            id={`c-choice-subtitle-${idx}`}
                            type="text"
                            maxLength={80}
                            value={choice.subtitle}
                            onChange={(e) =>
                              updateChoiceField(idx, "subtitle", e.target.value)
                            }
                            placeholder={lang === "bn" ? "ছোট সাবটাইটেল" : "Subtitle"}
                            className="w-full px-3 py-2 bg-[#FCF9F2] border border-[#D4C9B6] text-xs text-[#211D1A] focus:border-[#8C3A45] focus:outline-none"
                          />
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
                              updateChoiceField(idx, "tabLabel", e.target.value)
                            }
                            placeholder={lang === "bn" ? "সংক্ষিপ্ত ট্যাব" : "Short tab"}
                            className="w-full px-3 py-2 bg-[#FCF9F2] border border-[#D4C9B6] text-xs text-[#211D1A] focus:border-[#8C3A45] focus:outline-none"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor={`c-choice-desc-${idx}`}
                            className="block text-[11px] font-semibold tracking-[0.08em] uppercase text-[#564C44] mb-1"
                          >
                            {lang === "bn" ? "বিস্তারিত বর্ণনা" : "Option Description"}
                          </label>
                          <textarea
                            id={`c-choice-desc-${idx}`}
                            rows={2}
                            maxLength={220}
                            value={choice.description}
                            onChange={(e) =>
                              updateChoiceField(idx, "description", e.target.value)
                            }
                            placeholder={lang === "bn" ? "বিস্তারিত বর্ণনা" : "Description"}
                            className="w-full px-3 py-2 bg-[#FCF9F2] border border-[#D4C9B6] text-xs text-[#211D1A] focus:border-[#8C3A45] focus:outline-none resize-none"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Favorite Song Upload (Recipient Only) */}
              <div className="cotton-sheet border border-[#D5C9B6] p-6 sm:p-8 space-y-4">
                <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#E5DEC9]">
                  <div className="flex items-start gap-3 min-w-0">
                    <Music className="w-5 h-5 text-[#8C3A45] shrink-0 mt-0.5" strokeWidth={1.6} />
                    <div className="min-w-0">
                      <h2 className="font-serif text-2xl font-medium text-[#211D1A]">
                        {lang === "bn"
                          ? "প্রিয় গান বা ব্যাকগ্রাউন্ড মিউজিক (ঐচ্ছিক)"
                          : "Favorite Song for Recipient (Optional)"}
                      </h2>
                      <p className="text-xs text-[#70645A] mt-1 leading-relaxed">
                        {lang === "bn"
                          ? "তোমার বানানোর সময় কোনো গান বাজবে না — শুধু প্রাপক চিঠির সিল ভাঙলেই এই গানটি শুনবে। সর্বোচ্চ সাইজ ১.৫ MB (MP3 / M4A / WAV, প্রায় ৩০–৯০ সেকেন্ড)।"
                          : "Music stays silent while you create — only Person B hears this song when they break the wax seal. Max size 1.5 MB (MP3 / M4A / WAV clip, ~30–90 sec)."}
                      </p>
                    </div>
                  </div>
                </div>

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
                    className="w-full flex flex-col sm:flex-row items-center justify-center gap-3 px-5 py-6 border border-dashed border-[#C7B8A0] bg-[#FBF9F4] text-[#564C44] hover:border-[#8C3A45] hover:text-[#8C3A45] transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {audioProcessing ? (
                      <Loader2 className="w-5 h-5 animate-spin text-[#8C3A45]" />
                    ) : (
                      <Music className="w-5 h-5" strokeWidth={1.6} />
                    )}
                    <div className="text-center sm:text-left">
                      <span className="block text-sm font-medium text-[#211D1A]">
                        {audioProcessing
                          ? lang === "bn"
                            ? "গানটি প্রস্তুত হচ্ছে..."
                            : "Preparing song clip..."
                          : lang === "bn"
                            ? "প্রিয় গান (MP3) আপলোড করো"
                            : "Upload a short MP3 clip"}
                      </span>
                      <span className="block text-[11px] text-[#70645A] mt-0.5">
                        {lang === "bn"
                          ? "ফাঁকা রাখলে প্রাপকের জন্য শান্ত পিয়ানো মিউজিক বাজবে"
                          : "Leave empty to use the default gentle piano track"}
                      </span>
                    </div>
                  </button>
                ) : (
                  <div className="p-4 bg-[#FBF9F4] border border-[#DFD5C3] space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#211D1A] truncate">
                          {uploadedAudio.name}
                        </p>
                        <p className="text-[11px] text-[#70645A] tabular-nums">
                          {formatAudioSize(uploadedAudio.sizeBytes)} ·{" "}
                          {lang === "bn"
                            ? "প্রাপকের চিঠির সাথে সংযুক্ত হয়েছে"
                            : "Attached for recipient"}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => audioInputRef.current?.click()}
                          className="px-3 py-1.5 text-xs font-medium border border-[#CFC2AC] bg-[#FCF9F2] text-[#211D1A] hover:border-[#8C3A45] hover:text-[#8C3A45] transition-colors cursor-pointer"
                        >
                          {lang === "bn" ? "বদলাও" : "Change"}
                        </button>
                        <button
                          type="button"
                          onClick={handleRemoveAudio}
                          aria-label={lang === "bn" ? "গান সরিয়ে ফেলো" : "Remove song"}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-[#8C3A45]/40 text-[#8C3A45] bg-[#FCF9F2] hover:bg-[#8C3A45]/8 transition-colors cursor-pointer"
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
                    className="text-xs text-[#732D37] bg-[#8C3A45]/8 border border-[#8C3A45]/30 px-3.5 py-2.5"
                  >
                    {audioError}
                  </p>
                )}
              </div>

              {saveError && (
                <p
                  role="alert"
                  className="px-4 py-3 border border-[#8C3A45]/35 bg-[#8C3A45]/8 text-sm text-[#732D37]"
                >
                  {saveError}
                </p>
              )}

              <div className="pt-4 border-t border-[#DFD5C3] flex flex-wrap items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-2 py-2.5 text-sm font-medium text-[#564C44] hover:text-[#211D1A] cursor-pointer min-h-[44px]"
                >
                  <ArrowLeft className="w-4 h-4" strokeWidth={1.6} />
                  <span>{copy.back}</span>
                </button>

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSealAndSave()}
                  className="inline-flex items-center gap-2.5 px-8 py-3.5 bg-[#8C3A45] text-[#FCF9F2] text-sm font-medium hover:bg-[#732D37] transition-colors cursor-pointer disabled:opacity-70 min-h-[48px] shadow-[0_12px_26px_-12px_rgba(140,58,69,0.55)]"
                >
                  {saving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>
                        {lang === "bn"
                          ? "ছবি ও চিঠি সেভ হচ্ছে..."
                          : "Saving note & photos..."}
                      </span>
                    </>
                  ) : (
                    <>
                      <span>
                        {lang === "bn"
                          ? "সিল করো ও ২টি লিংক বানাও"
                          : "Seal & Create Both Links"}
                      </span>
                      <ArrowRight className="w-4 h-4" strokeWidth={1.7} />
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          )}

          {/* STEP 4: Dual-Link Share Kit + Anonymous Delivery Guide */}
          {step === 3 && savedResult && (
            <motion.div
              key="c-step-3"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="text-center max-w-xl mx-auto mb-10">
                <h1 className="font-serif text-3xl sm:text-5xl font-medium text-[#211D1A] mb-2">
                  {copy.creatorHeading3}
                </h1>
                <p className="text-[15px] text-[#564C44]">
                  {lang === "bn"
                    ? "একই লিংক দিয়ে এক বা একাধিক জন উত্তর পাঠাতে পারবে। সব উত্তর এনক্রিপ্ট হয়ে শুধু তোমার সিক্রেট ইনবক্সে জমা হবে।"
                    : "Link 1 can collect one or many private replies (friends, groups, or IG Story). Replies are encrypted so only Link 2 can unlock them."}
                </p>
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
                      <polygon points="0,0 230,168 0,302" fill="#EAE1D1" stroke="#D4C9B6" strokeWidth="1" />
                      <polygon points="460,0 230,168 460,302" fill="#E6DCCB" stroke="#D4C9B6" strokeWidth="1" />
                      <polygon points="0,302 230,148 460,302" fill="#F2EBDE" stroke="#CFC3AE" strokeWidth="1" />
                      <polygon points="0,0 460,0 230,170" fill="#F4EEE3" stroke="#CFC3AE" strokeWidth="1" />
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
                    className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-[#8C3A45] hover:underline cursor-pointer"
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
                <div className="lg:col-span-7 space-y-6">
                  {/* Link 1: Share with Person B */}
                  <div className="relative cotton-sheet border border-[#D5C9B6] p-6 sm:p-7 space-y-5">
                    <div
                      aria-hidden="true"
                      className="washi-tape washi-sage absolute -top-3 right-8 w-20 h-5 rotate-[5deg]"
                    />

                    <div>
                      <p className="text-[11px] font-semibold tracking-[0.18em] uppercase text-[#564C44] mb-1">
                        {lang === "bn"
                          ? "লিংক ১ · প্রাপকের জন্য (Person B)"
                          : "Link 1 · Send to Person B"}
                      </p>
                      <div className="flex flex-col sm:flex-row gap-2 mt-2">
                        <input
                          type="text"
                          readOnly
                          value={savedResult.shareUrl}
                          onFocus={(e) => e.currentTarget.select()}
                          className="min-w-0 flex-1 px-3.5 py-2.5 bg-[#FBF9F4] border border-[#D4C9B6] text-xs text-[#564C44] truncate"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            void handleCopy(savedResult.shareUrl, setCopiedShare)
                          }
                          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#8C3A45] text-[#FCF9F2] text-sm font-medium hover:bg-[#732D37] transition-colors cursor-pointer shrink-0 min-h-[42px]"
                        >
                          {copiedShare ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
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
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-[#CFC2AC] bg-[#FBF9F4] text-sm font-medium text-[#211D1A] hover:border-[#8C3A45]/60 hover:text-[#8C3A45] transition-colors cursor-pointer min-h-[44px]"
                      >
                        <Share2 className="w-4 h-4" strokeWidth={1.6} />
                        <span>{lang === "bn" ? "মোবাইলে শেয়ার" : "Share via Device"}</span>
                      </button>

                      <button
                        type="button"
                        disabled={storyLoading}
                        onClick={() => void handleDownloadStory()}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-[#CFC2AC] bg-[#FBF9F4] text-sm font-medium text-[#211D1A] hover:border-[#8C3A45]/60 hover:text-[#8C3A45] transition-colors cursor-pointer disabled:opacity-60 min-h-[44px]"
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
                                ? "স্টোরি টিজার PNG"
                                : "9:16 Story PNG"}
                        </span>
                      </button>

                      <a
                        href={whatsappHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-[#CFC2AC] bg-[#FBF9F4] text-sm font-medium text-[#211D1A] hover:border-[#8C3A45]/60 hover:text-[#8C3A45] transition-colors min-h-[44px]"
                      >
                        <MessageCircle className="w-4 h-4" strokeWidth={1.6} />
                        <span>WhatsApp</span>
                      </a>

                      <button
                        type="button"
                        onClick={() =>
                          void handleCopy(messengerCopyText, setCopiedMessenger)
                        }
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-[#CFC2AC] bg-[#FBF9F4] text-sm font-medium text-[#211D1A] hover:border-[#8C3A45]/60 hover:text-[#8C3A45] transition-colors cursor-pointer min-h-[44px]"
                      >
                        {copiedMessenger ? (
                          <Check className="w-4 h-4 text-[#8C3A45]" strokeWidth={1.8} />
                        ) : (
                          <MessageCircle className="w-4 h-4" strokeWidth={1.6} />
                        )}
                        <span>
                          {copiedMessenger
                            ? lang === "bn"
                              ? "কপি হয়েছে — পেস্ট করো"
                              : "Copied for Messenger"
                            : lang === "bn"
                              ? "মেসেঞ্জার মেসেজ কপি"
                              : "Copy for Messenger"}
                        </span>
                      </button>
                    </div>

                    {isAnonymous && (
                      <div className="p-4 bg-[#F6F0E4] border border-[#DFD5C3] text-xs text-[#463F39] leading-relaxed space-y-1.5">
                        <p className="font-semibold text-[#211D1A]">
                          {lang === "bn"
                            ? "নাম গোপন রেখে কীভাবে পাঠাবে?"
                            : "How to send anonymously:"}
                        </p>
                        <p>
                          {lang === "bn"
                            ? "১. কোনো বিশ্বস্ত বন্ধুর মাধ্যমে লিংকটি ফরোয়ার্ড করো, যাতে তোমার নাম না যায়।"
                            : "1. Ask a mutual friend to forward the short link without naming you."}
                        </p>
                        <p>
                          {lang === "bn"
                            ? "২. আলাদা একটি অ্যাকাউন্ট, SMS বা বেনামী মেসেজ বক্স থেকে লিংকটি পাঠাও।"
                            : "2. Send it from a secondary account, SMS, or anonymous message box."}
                        </p>
                        <p>
                          {lang === "bn"
                            ? "৩. স্টোরি টিজার PNG-টি Link Sticker সহ পোস্ট করো — চিঠিটি আগে ফাঁস হবে না।"
                            : "3. Post the 9:16 Story PNG with a link sticker — your name never appears."}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Link 2: Secret Inbox Link (Person A Only!) */}
                  <div className="cotton-sheet border border-[#8C3A45]/45 p-6 sm:p-7 space-y-4">
                    <div className="flex items-start gap-2.5">
                      <Lock className="w-4 h-4 text-[#8C3A45] shrink-0 mt-0.5" strokeWidth={1.7} />
                      <div>
                        <p className="text-[11px] font-semibold tracking-[0.18em] uppercase text-[#8C3A45]">
                          {lang === "bn"
                            ? "লিংক ২ · তোমার সিক্রেট ইনবক্স (শুধু নিজের জন্য)"
                            : "Link 2 · Your Secret Inbox (Keep Private)"}
                        </p>
                        <p className="text-xs text-[#564C44] mt-1 leading-relaxed">
                          {lang === "bn"
                            ? "এখানে মোট কতবার খোলা হলো এবং সবগুলো এনক্রিপ্টেড উত্তর আলাদা আলাদা দেখা যাবে। এই লিংকটি কাউকে দিও না — এটি এই ডিভাইসের 'আমার চিঠি'-তেও সেভ হয়েছে।"
                            : "Track total opens and unlock every incoming encrypted reply privately here. Never share this link — it is also saved under My Notes on this device."}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        readOnly
                        value={savedResult.inboxUrl}
                        onFocus={(e) => e.currentTarget.select()}
                        className="min-w-0 flex-1 px-3.5 py-2.5 bg-[#FBF9F4] border border-[#8C3A45]/35 text-xs text-[#564C44] truncate"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          void handleCopy(savedResult.inboxUrl, setCopiedInbox)
                        }
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-[#8C3A45] text-[#8C3A45] bg-[#FCF9F2] text-xs font-medium hover:bg-[#8C3A45]/8 transition-colors cursor-pointer shrink-0 min-h-[42px]"
                      >
                        {copiedInbox ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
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
                      className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#8C3A45] text-[#FCF9F2] text-sm font-medium hover:bg-[#732D37] transition-colors cursor-pointer"
                    >
                      <Inbox className="w-4 h-4" strokeWidth={1.6} />
                      <span>
                        {lang === "bn" ? "সিক্রেট ইনবক্স খোলো" : "Open My Secret Inbox"}
                      </span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <button
                      type="button"
                      onClick={onBackHome}
                      className="inline-flex items-center gap-2 py-2 text-sm font-medium text-[#564C44] hover:text-[#211D1A] cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" strokeWidth={1.6} />
                      <span>{lang === "bn" ? "হোমে ফিরে যাও" : "Back Home"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleCreateAnother}
                      className="inline-flex items-center gap-1.5 py-2 text-sm font-medium text-[#8C3A45] hover:underline cursor-pointer"
                    >
                      <Plus className="w-4 h-4" strokeWidth={1.8} />
                      <span>
                        {lang === "bn"
                          ? "আরেকজনের জন্য বানাও"
                          : "Make Another for a Friend"}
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
