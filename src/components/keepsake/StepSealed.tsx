import React, { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Check, Copy, Feather, RotateCcw } from "lucide-react";
import { InvitationTicket } from "./InvitationTicket";
import { BrassPaperclip } from "./CraftDetails";
import { MODE_CHOICES, UI_COPY } from "../../data/content";
import {
  formatReadableDate,
  formatReadableTime,
  triggerKeepsakeConfetti,
} from "../../lib/utils";
import type { AppLang, NotePayload, ReceiptRecord } from "../../types";

interface StepSealedProps {
  payload: NotePayload;
  lang: AppLang;
  receipt: ReceiptRecord;
  onReplay: () => void;
  onCreateOwn: () => void;
}

export const StepSealed: React.FC<StepSealedProps> = ({
  payload,
  lang,
  receipt,
  onReplay,
  onCreateOwn,
}) => {
  const copy = UI_COPY[lang];
  const [copied, setCopied] = useState(false);
  const baseChoice =
    MODE_CHOICES[payload.mode].find((c) => c.id === receipt.dateType) ??
    MODE_CHOICES[payload.mode][0];
  const customOverride = payload.customChoices?.find((c) => c.id === baseChoice.id);
  const resolvedChoiceTitle =
    customOverride?.title?.trim() ||
    (lang === "bn" ? baseChoice.titleBn : baseChoice.titleEn);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      triggerKeepsakeConfetti();
    }, 180);
    return () => window.clearTimeout(timer);
  }, []);

  const handleCopy = async () => {
    const lines = [
      `Reply from ${receipt.fullName} (2027 Note)`,
      `Choice: ${resolvedChoiceTitle}`,
      ...(receipt.dateType !== "note"
        ? [
            `Preferred Day: ${formatReadableDate(receipt.preferredDate)}`,
            `Preferred Time: ${formatReadableTime(receipt.preferredTime)}`,
            ...(receipt.preferredPlace ? [`Place: ${receipt.preferredPlace}`] : []),
          ]
        : []),
      ...(receipt.message ? [`Note: ${receipt.message}`] : []),
    ];

    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section
      aria-labelledby="sealed-heading"
      className="min-h-[calc(100vh-5rem)] flex flex-col items-center justify-center py-10 px-4 sm:px-6"
    >
      <div className="w-full max-w-lg mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="text-center mb-10"
        >
          <p className="text-[12px] tracking-[0.2em] uppercase text-[#70645A] mb-3">
            {lang === "bn" ? "অধ্যায় ০৬" : "Chapter 06"} · {receipt.submittedAt}
          </p>
          <h1
            id="sealed-heading"
            className="font-serif text-4xl sm:text-5xl font-medium text-[#211D1A] text-balance mb-3"
          >
            {copy.sealedHeading}
          </h1>
          <p className="text-[15px] text-[#564C44]">
            {receipt.deliveredVia === "cloud"
              ? lang === "bn"
                ? "তোমার উত্তরটি প্রেরকের ব্যক্তিগত ইনবক্সে নিরাপদে পৌঁছে গেছে।"
                : "Your sealed reply has been delivered to the sender's private inbox."
              : copy.sealedSub}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          className="relative"
        >
          <div
            aria-hidden="true"
            className="hidden sm:block absolute -inset-2.5 bg-[#ECE2D0] border border-[#D4C7B2] torn-sheet -rotate-[1.6deg] shadow-sm"
          />
          <div
            aria-hidden="true"
            className="washi-tape washi-rose absolute -top-3 left-8 w-20 h-6 -rotate-[8deg] z-30"
          />
          <BrassPaperclip className="hidden sm:block absolute -top-6 right-7 w-7 h-16 rotate-[6deg] z-30" />

          <InvitationTicket
            mode={payload.mode}
            lang={lang}
            customChoices={payload.customChoices}
            choice={receipt.dateType}
            guestName={receipt.fullName}
            preferredDate={receipt.preferredDate}
            preferredTime={receipt.preferredTime}
            preferredPlace={receipt.preferredPlace}
            note={receipt.message}
            stamped
          />
        </motion.div>

        <div className="mt-9 flex flex-col gap-3">
          <button
            type="button"
            onClick={handleCopy}
            className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-[#8C3A45] text-[#FCF9F2] text-sm font-medium hover:bg-[#732D37] transition-colors cursor-pointer min-h-[46px]"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4" strokeWidth={1.8} />
                <span>{copy.copied}</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" strokeWidth={1.6} />
                <span>{copy.copyReply}</span>
              </>
            )}
          </button>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onCreateOwn}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 border border-[#8C3A45]/45 bg-[#FCF9F2] text-[#8C3A45] text-sm font-medium hover:bg-[#8C3A45]/8 transition-colors cursor-pointer min-h-[44px]"
            >
              <Feather className="w-4 h-4" strokeWidth={1.6} />
              <span>{copy.sendOneBack}</span>
            </button>

            <button
              type="button"
              onClick={onReplay}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 border border-[#D5C9B6] bg-[#FCF9F2] text-[#211D1A] text-sm font-medium hover:border-[#8C3A45]/60 hover:text-[#8C3A45] transition-colors cursor-pointer min-h-[44px]"
            >
              <RotateCcw className="w-4 h-4" strokeWidth={1.6} />
              <span>{copy.replay}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
