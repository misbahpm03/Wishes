import React, { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  ArrowLeft,
  Check,
  Copy,
  Eye,
  Feather,
  KeyRound,
  Loader2,
  Lock,
  MailCheck,
  MailOpen,
  Send,
} from "lucide-react";
import {
  buildInboxUrl,
  buildShareUrl,
  findLocalPrivateKey,
  subscribeToInbox,
  subscribeToInboxResponses,
} from "../../lib/noteStore";
import { formatReadableDate, formatReadableTime, cn } from "../../lib/utils";
import { BrassPaperclip } from "./CraftDetails";
import type { AppLang, InboxRecord, InboxResponseItem } from "../../types";

interface SecretInboxViewProps {
  inboxKey: string;
  privateKey?: string;
  lang: AppLang;
  onOpenNote: (noteId: string) => void;
  onCreateNew: () => void;
  onOpenMyNotes: () => void;
}

function formatTs(ms: number | null, lang: AppLang): string {
  if (!ms) return lang === "bn" ? "অপেক্ষায় আছে" : "Waiting";
  try {
    return new Date(ms).toLocaleString(lang === "bn" ? "bn-BD" : "en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return new Date(ms).toLocaleString();
  }
}

export const SecretInboxView: React.FC<SecretInboxViewProps> = ({
  inboxKey,
  privateKey: propPrivateKey,
  lang,
  onOpenNote,
  onCreateNew,
  onOpenMyNotes,
}) => {
  const effectivePrivateKey = propPrivateKey || findLocalPrivateKey(inboxKey);
  const [record, setRecord] = useState<InboxRecord | null>(null);
  const [responses, setResponses] = useState<InboxResponseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [responsesLoading, setResponsesLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [decryptError, setDecryptError] = useState<string | null>(null);
  const [copiedInbox, setCopiedInbox] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [copiedResponseId, setCopiedResponseId] = useState<string | null>(null);
  const langRef = useRef<AppLang>(lang);
  langRef.current = lang;

  useEffect(() => {
    setLoading(true);
    setError(null);
    const unsubscribe = subscribeToInbox(
      inboxKey,
      (data) => {
        setRecord(data);
        setLoading(false);
      },
      () => {
        setError(
          langRef.current === "bn"
            ? "এই ইনবক্সটি এখন লোড করা যায়নি। ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করো।"
            : "Could not load this secret inbox right now. Please check your connection and try again.",
        );
        setLoading(false);
      },
    );
    return unsubscribe;
  }, [inboxKey]);

  useEffect(() => {
    if (!record?.encrypted || !effectivePrivateKey) {
      setResponses([]);
      setResponsesLoading(false);
      setDecryptError(null);
      return;
    }

    setResponsesLoading(true);
    setDecryptError(null);
    const unsubscribe = subscribeToInboxResponses(
      inboxKey,
      effectivePrivateKey,
      (items) => {
        setResponses(items);
        setResponsesLoading(false);
      },
      () => {
        setDecryptError(
          langRef.current === "bn"
            ? "উত্তরগুলো আনলক করা যায়নি। সম্পূর্ণ সিক্রেট ইনবক্স লিংকটি ব্যবহার করো।"
            : "Could not unlock these replies. Please make sure you opened the complete Secret Inbox link.",
        );
        setResponsesLoading(false);
      },
    );
    return unsubscribe;
  }, [inboxKey, record?.encrypted, effectivePrivateKey]);

  const copyText = async (text: string, setter: (v: boolean) => void) => {
    try {
      await navigator.clipboard.writeText(text);
      setter(true);
      window.setTimeout(() => setter(false), 2400);
    } catch {
      setter(false);
    }
  };

  if (loading) {
    return (
      <section className="min-h-[calc(100vh-5rem)] flex items-center justify-center px-4 py-16">
        <div className="cotton-sheet border border-[#D5C9B6] p-10 text-center max-w-sm w-full">
          <Loader2 className="w-6 h-6 animate-spin text-[#8C3A45] mx-auto mb-3" />
          <p className="font-serif text-xl text-[#211D1A]">
            {lang === "bn" ? "সিক্রেট ইনবক্স খোলা হচ্ছে..." : "Opening your secret inbox..."}
          </p>
        </div>
      </section>
    );
  }

  if (error || !record) {
    return (
      <section className="min-h-[calc(100vh-5rem)] flex items-center justify-center px-4 py-16">
        <div className="cotton-sheet border border-[#D5C9B6] p-8 sm:p-10 text-center max-w-md w-full">
          <p className="text-[11px] tracking-[0.2em] uppercase text-[#70645A] mb-3">
            {lang === "bn" ? "সিক্রেট ইনবক্স" : "Secret Inbox"}
          </p>
          <h1 className="font-serif text-3xl font-medium text-[#211D1A] mb-3">
            {error
              ? lang === "bn"
                ? "লোড করতে সমস্যা হয়েছে"
                : "Unable to load inbox"
              : lang === "bn"
                ? "ইনবক্সটি খুঁজে পাওয়া যায়নি"
                : "Inbox not found"}
          </h1>
          <p className="text-sm text-[#564C44] leading-relaxed mb-7">
            {error ??
              (lang === "bn"
                ? "লিংকটি সঠিক আছে কি না যাচাই করো, অথবা নতুন একটি চিঠি তৈরি করো।"
                : "Please check that you opened the complete secret inbox link, or craft a new 2027 note.")}
          </p>
          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onCreateNew}
              className="w-full py-3 px-6 bg-[#8C3A45] text-[#FCF9F2] text-sm font-medium hover:bg-[#732D37] transition-colors cursor-pointer"
            >
              {lang === "bn" ? "নতুন ২০২৭ চিঠি বানাও" : "Create a New Note"}
            </button>
            <button
              type="button"
              onClick={onOpenMyNotes}
              className="w-full py-3 px-6 border border-[#CFC2AC] bg-[#FCF9F2] text-[#211D1A] text-sm font-medium hover:border-[#8C3A45]/60 cursor-pointer"
            >
              {lang === "bn" ? "আমার পাঠানো চিঠিগুলো" : "My Sent Notes"}
            </button>
          </div>
        </div>
      </section>
    );
  }

  const inboxUrl = buildInboxUrl(record.inboxKey, effectivePrivateKey);
  const shareUrl = buildShareUrl(record.noteId);

  // Merge encrypted multi-responses with any legacy single reply for older notes
  const displayResponses: InboxResponseItem[] = record.encrypted
    ? responses
    : record.reply
      ? [
          {
            responseId: "legacy",
            createdAtMs: record.repliedAtMs,
            reply: record.reply,
          },
        ]
      : [];

  const totalOpens = Math.max(record.openCount, record.status === "sent" ? 0 : 1);
  const totalReplies = Math.max(record.replyCount, displayResponses.length);
  const isOpened = totalOpens > 0 || record.status === "opened" || record.status === "replied";
  const isReplied = totalReplies > 0 || record.status === "replied";
  const missingKeyForEncrypted = record.encrypted && !effectivePrivateKey;

  const stages = [
    {
      id: "sent",
      label: lang === "bn" ? "পাঠানো হয়েছে" : "Sent",
      time: formatTs(record.createdAtMs, lang),
      done: true,
      icon: Send,
    },
    {
      id: "opened",
      label:
        totalOpens > 1
          ? lang === "bn"
            ? `খোলা হয়েছে (${totalOpens} বার)`
            : `Opened (${totalOpens} times)`
          : lang === "bn"
            ? "খুলে দেখেছে"
            : "Opened",
      time: formatTs(record.openedAtMs ?? record.firstOpenedAtMs, lang),
      done: isOpened,
      icon: MailOpen,
    },
    {
      id: "replied",
      label:
        totalReplies > 1
          ? lang === "bn"
            ? `উত্তর এসেছে (${totalReplies}টি)`
            : `Replies (${totalReplies})`
          : lang === "bn"
            ? "উত্তর দিয়েছে"
            : "Replied",
      time: formatTs(record.repliedAtMs, lang),
      done: isReplied,
      icon: MailCheck,
    },
  ];

  const handleCopyOneReply = (item: InboxResponseItem) => {
    const r = item.reply;
    const lines = [
      `Reply from ${r.guestName} (2027 Note)`,
      `Choice: ${r.choiceTitle}`,
      ...(r.choiceId !== "note"
        ? [
            ...(r.preferredDate ? [`Day: ${formatReadableDate(r.preferredDate)}`] : []),
            ...(r.preferredTime ? [`Time: ${formatReadableTime(r.preferredTime)}`] : []),
            ...(r.preferredPlace ? [`Place: ${r.preferredPlace}`] : []),
          ]
        : []),
      ...(r.message ? [`Message: ${r.message}`] : []),
    ];
    void navigator.clipboard
      ?.writeText(lines.join("\n"))
      .then(() => {
        setCopiedResponseId(item.responseId);
        window.setTimeout(() => setCopiedResponseId(null), 2400);
      })
      .catch(() => setCopiedResponseId(null));
  };

  return (
    <section className="min-h-[calc(100vh-5rem)] py-10 sm:py-14 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
          <button
            type="button"
            onClick={onOpenMyNotes}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#564C44] hover:text-[#211D1A] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.6} />
            <span>{lang === "bn" ? "আমার চিঠিগুলো" : "My Sent Notes"}</span>
          </button>

          <span className="inline-flex items-center gap-1.5 text-xs text-[#70645A]">
            <Lock className="w-3.5 h-3.5 text-[#8C3A45]" strokeWidth={1.7} />
            <span>
              {record.encrypted
                ? lang === "bn"
                  ? "এনক্রিপ্টেড ইনবক্স · শুধু তোমার চাবিতে খোলে"
                  : "Encrypted inbox · Readable only with your private link"
                : lang === "bn"
                  ? "শুধু তোমার ব্যক্তিগত ইনবক্স"
                  : "Private inbox · Keep this link secret"}
            </span>
          </span>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="text-center mb-10"
        >
          <p className="text-[12px] tracking-[0.2em] uppercase text-[#70645A] mb-2">
            {record.isAnonymous
              ? lang === "bn"
                ? "গোপন চিঠি · "
                : "Anonymous Note · "
              : ""}
            {lang === "bn" ? "প্রাপক:" : "For"} {record.recipientName}
          </p>
          <h1 className="font-serif text-3xl sm:text-5xl font-medium text-[#211D1A] text-balance mb-3">
            {totalReplies > 1
              ? lang === "bn"
                ? `মোট ${totalReplies}টি উত্তর পৌঁছেছে`
                : `${totalReplies} sealed replies arrived`
              : isReplied
                ? lang === "bn"
                  ? `${record.recipientName}-এর চিঠিতে উত্তর এসেছে`
                  : `A sealed reply arrived`
                : isOpened
                  ? lang === "bn"
                    ? `${record.recipientName} খামটি খুলে দেখেছে`
                    : `${record.recipientName} opened your envelope`
                  : lang === "bn"
                    ? "চিঠিটি এখনো খোলা হয়নি"
                    : "Waiting for the seal to be broken"}
          </h1>
          <p className="text-[15px] text-[#564C44]">
            {isReplied
              ? lang === "bn"
                ? "একই লিংক দিয়ে যতজন উত্তর পাঠাবে, প্রতিটি উত্তর নিচে আলাদাভাবে জমা হবে।"
                : "Every reply sent through your share link arrives privately right below."
              : lang === "bn"
                ? "এই পেজটি লাইভ আপডেট হবে — কেউ খাম খুললে বা উত্তর দিলেই সাথে সাথে দেখা যাবে।"
                : "This page updates live the moment someone opens your envelope or seals a reply."}
          </p>
        </motion.div>

        {/* Clean 3-stage reading timeline with live counts */}
        <div className="cotton-sheet border border-[#D5C9B6] p-6 sm:p-8 mb-8">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {stages.map((s) => {
              const Icon = s.icon;
              return (
                <div
                  key={s.id}
                  className={cn(
                    "flex sm:flex-col items-center sm:items-start gap-3 sm:gap-2 pb-4 sm:pb-0 border-b sm:border-b-0 border-[#E5DEC9] last:border-b-0 last:pb-0",
                    s.done ? "text-[#211D1A]" : "text-[#9A9087]",
                  )}
                >
                  <div
                    className={cn(
                      "w-9 h-9 border flex items-center justify-center shrink-0",
                      s.done
                        ? "border-[#8C3A45] bg-[#8C3A45]/8 text-[#8C3A45]"
                        : "border-[#DDD5C7] bg-[#F6F2EA] text-[#A79E95]",
                    )}
                  >
                    <Icon className="w-4 h-4" strokeWidth={1.7} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{s.label}</p>
                    <p className="text-xs text-[#70645A] tabular-nums">{s.time}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Missing Decryption Key Guard (Privacy Working!) */}
        {missingKeyForEncrypted && (
          <div className="cotton-sheet border border-[#8C3A45]/45 p-7 sm:p-8 mb-8 text-center space-y-3">
            <KeyRound className="w-7 h-7 text-[#8C3A45] mx-auto" strokeWidth={1.6} />
            <h2 className="font-serif text-2xl font-medium text-[#211D1A]">
              {lang === "bn"
                ? "উত্তরগুলো লক করা আছে"
                : "Replies are locked with your private key"}
            </h2>
            <p className="text-sm text-[#564C44] max-w-md mx-auto leading-relaxed">
              {lang === "bn"
                ? "নিরাপত্তার জন্য উত্তরগুলো এনক্রিপ্ট করে রাখা হয়েছে। পড়তে হলে সম্পূর্ণ সিক্রেট ইনবক্স লিংকটি খোলো অথবা যে ডিভাইস থেকে চিঠিটি বানিয়েছিলে সেখান থেকে 'আমার চিঠি' ওপেন করো।"
                : "Replies are encrypted so no one with only the share link can read them. Open the complete Secret Inbox link (including the secret key after the dot) or visit My Notes on the device that created this note."}
            </p>
          </div>
        )}

        {decryptError && (
          <div
            role="alert"
            className="px-5 py-4 mb-8 border border-[#8C3A45]/35 bg-[#8C3A45]/8 text-sm text-[#732D37]"
          >
            {decryptError}
          </div>
        )}

        {responsesLoading && !missingKeyForEncrypted && (
          <div className="cotton-sheet border border-[#D5C9B6] p-8 mb-8 text-center">
            <Loader2 className="w-5 h-5 animate-spin text-[#8C3A45] mx-auto mb-2" />
            <p className="text-sm text-[#564C44]">
              {lang === "bn" ? "উত্তরগুলো আনলক করা হচ্ছে..." : "Unlocking sealed replies..."}
            </p>
          </div>
        )}

        {/* All Received Sealed Replies (newest first) */}
        {!missingKeyForEncrypted && displayResponses.length > 0 && (
          <div className="space-y-6 mb-9">
            {displayResponses.map((item, idx) => {
              const r = item.reply;
              const isCopied = copiedResponseId === item.responseId;
              return (
                <motion.div
                  key={item.responseId}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.45,
                    delay: Math.min(idx * 0.06, 0.25),
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="relative"
                >
                  {idx === 0 && (
                    <>
                      <div
                        aria-hidden="true"
                        className="washi-tape washi-rose absolute -top-2.5 left-5 sm:-top-3 sm:left-8 w-16 sm:w-20 h-4 sm:h-5 -rotate-[6deg] z-20"
                      />
                      <BrassPaperclip className="hidden sm:block absolute -top-6 right-6 w-7 h-16 rotate-[5deg] z-20" />
                    </>
                  )}

                  <div className="cotton-sheet border border-[#CFC3AF] p-7 sm:p-9">
                    <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#E5DEC9]">
                      <div>
                        <p className="text-[11px] tracking-[0.2em] uppercase text-[#70645A] mb-1 tabular-nums">
                          {lang === "bn"
                            ? `উত্তর #${displayResponses.length - idx}`
                            : `Reply #${displayResponses.length - idx}`}{" "}
                          · {formatTs(item.createdAtMs, lang)}
                        </p>
                        <h2 className="font-serif text-3xl font-medium text-[#211D1A]">
                          {r.choiceTitle}
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyOneReply(item)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#CFC2AC] bg-[#FBF9F4] text-xs font-medium text-[#211D1A] hover:border-[#8C3A45] hover:text-[#8C3A45] transition-colors cursor-pointer"
                      >
                        {isCopied ? (
                          <Check className="w-3.5 h-3.5 text-[#8C3A45]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {isCopied
                            ? lang === "bn"
                              ? "কপি হয়েছে"
                              : "Copied"
                            : lang === "bn"
                              ? "উত্তর কপি"
                              : "Copy Reply"}
                        </span>
                      </button>
                    </div>

                    <dl className="divide-y divide-[#ECE6DA] text-sm mt-2">
                      <div className="py-3.5 flex items-baseline justify-between gap-4">
                        <dt className="text-[11px] tracking-[0.16em] uppercase text-[#70645A]">
                          {lang === "bn" ? "উত্তরদাতা" : "From"}
                        </dt>
                        <dd className="font-serif text-lg sm:text-xl text-[#211D1A] text-right break-words min-w-0">
                          {r.guestName}
                        </dd>
                      </div>

                      {r.choiceId !== "note" && (
                        <>
                          {r.preferredDate && (
                            <div className="py-3.5 flex items-baseline justify-between gap-4">
                              <dt className="text-[11px] tracking-[0.16em] uppercase text-[#70645A] shrink-0">
                                {lang === "bn" ? "পছন্দের দিন" : "Preferred Day"}
                              </dt>
                              <dd className="text-[#211D1A] tabular-nums text-right">
                                {formatReadableDate(r.preferredDate)}
                              </dd>
                            </div>
                          )}
                          {r.preferredTime && (
                            <div className="py-3.5 flex items-baseline justify-between gap-4">
                              <dt className="text-[11px] tracking-[0.16em] uppercase text-[#70645A] shrink-0">
                                {lang === "bn" ? "পছন্দের সময়" : "Preferred Time"}
                              </dt>
                              <dd className="text-[#211D1A] tabular-nums text-right">
                                {formatReadableTime(r.preferredTime)}
                              </dd>
                            </div>
                          )}
                          {r.preferredPlace && (
                            <div className="py-3.5 flex items-baseline justify-between gap-4">
                              <dt className="text-[11px] tracking-[0.16em] uppercase text-[#70645A] shrink-0">
                                {lang === "bn" ? "পছন্দের জায়গা" : "Favorite Spot"}
                              </dt>
                              <dd className="text-[#211D1A] text-right break-words min-w-0">
                                {r.preferredPlace}
                              </dd>
                            </div>
                          )}
                        </>
                      )}
                    </dl>

                    {r.message && (
                      <div className="mt-5 pt-5 border-t border-[#E5DEC9]">
                        <p className="text-[11px] tracking-[0.16em] uppercase text-[#70645A] mb-2">
                          {lang === "bn" ? "তার লেখা নোট" : "Their Note"}
                        </p>
                        <p className="font-serif text-[18px] sm:text-[20px] leading-relaxed text-[#2F2A26] whitespace-pre-wrap break-words">
                          “{r.message}”
                        </p>
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}

        {/* Quick Link Controls */}
        <div className="cotton-sheet border border-[#D5C9B6] p-6 sm:p-8 space-y-5">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.18em] uppercase text-[#564C44] mb-1">
              {lang === "bn"
                ? "প্রাপকের লিংক (এক বা একাধিক জনকে পাঠাও)"
                : "Share Link (Accepts multiple private replies)"}
            </p>
            <div className="flex flex-col sm:flex-row gap-2 mt-2">
              <input
                type="text"
                readOnly
                value={shareUrl}
                onFocus={(e) => e.currentTarget.select()}
                className="min-w-0 flex-1 px-3.5 py-2.5 bg-[#FBF9F4] border border-[#D4C9B6] text-xs text-[#564C44] truncate"
              />
              <button
                type="button"
                onClick={() => void copyText(shareUrl, setCopiedShare)}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 border border-[#CFC2AC] bg-[#FCF9F2] text-xs font-medium text-[#211D1A] hover:border-[#8C3A45] hover:text-[#8C3A45] transition-colors cursor-pointer shrink-0"
              >
                {copiedShare ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>
                  {copiedShare
                    ? lang === "bn"
                      ? "কপি হয়েছে"
                      : "Copied"
                    : lang === "bn"
                      ? "লিংক কপি"
                      : "Copy Link"}
                </span>
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-[#E5DEC9]">
            <p className="text-[11px] font-semibold tracking-[0.18em] uppercase text-[#8C3A45] mb-1">
              {lang === "bn"
                ? "তোমার সিক্রেট ইনবক্স লিংক (কারো সাথে শেয়ার করো না)"
                : "Your Secret Inbox Link (Keep Private)"}
            </p>
            <div className="flex flex-col sm:flex-row gap-2 mt-2">
              <input
                type="text"
                readOnly
                value={inboxUrl}
                onFocus={(e) => e.currentTarget.select()}
                className="min-w-0 flex-1 px-3.5 py-2.5 bg-[#FBF9F4] border border-[#8C3A45]/35 text-xs text-[#564C44] truncate"
              />
              <button
                type="button"
                onClick={() => void copyText(inboxUrl, setCopiedInbox)}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#8C3A45] text-[#FCF9F2] text-xs font-medium hover:bg-[#732D37] transition-colors cursor-pointer shrink-0"
              >
                {copiedInbox ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>
                  {copiedInbox
                    ? lang === "bn"
                      ? "কপি হয়েছে"
                      : "Copied"
                    : lang === "bn"
                      ? "ইনবক্স লিংক কপি"
                      : "Copy Secret Link"}
                </span>
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-[#E5DEC9] flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onOpenNote(record.noteId)}
              className="inline-flex items-center gap-2 text-sm font-medium text-[#564C44] hover:text-[#8C3A45] cursor-pointer"
            >
              <Eye className="w-4 h-4" strokeWidth={1.6} />
              <span>
                {lang === "bn" ? "পাঠানো খামটি দেখো" : "Preview Sent Envelope"}
              </span>
            </button>

            <button
              type="button"
              onClick={onCreateNew}
              className="inline-flex items-center gap-2 text-sm font-medium text-[#8C3A45] hover:underline cursor-pointer"
            >
              <Feather className="w-4 h-4" strokeWidth={1.6} />
              <span>
                {lang === "bn" ? "আরেকটি চিঠি বানাও" : "Create Another Note"}
              </span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
