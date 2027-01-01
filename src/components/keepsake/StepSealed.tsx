import React, { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Check, Copy, Feather, RotateCcw } from "lucide-react";
import { BrassPaperclip } from "./CraftDetails";
import { UI_COPY } from "../../data/content";
import { resolveChoiceOptions } from "../../lib/choiceText";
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
  const resolvedOptions = resolveChoiceOptions(
    payload.mode,
    lang,
    payload.customChoices,
  );
  const selectedOption =
    resolvedOptions.find((c) => c.id === receipt.dateType) ?? resolvedOptions[0];
  const resolvedChoiceTitle =
    lang === "bn" ? selectedOption.titleBn : selectedOption.titleEn;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      triggerKeepsakeConfetti();
    }, 180);
    return () => window.clearTimeout(timer);
  }, []);

  const hasPlanDetails =
    receipt.dateType !== "note" &&
    Boolean(
      receipt.preferredDate ||
        receipt.preferredTime ||
        receipt.preferredPlace?.trim(),
    );

  const handleCopy = async () => {
    const lines = [
      `Reply from ${receipt.fullName}`,
      ...(payload.ask ? [`Choice: ${resolvedChoiceTitle}`] : []),
      ...(receipt.dateType !== "note" && receipt.preferredDate
        ? [`Day: ${formatReadableDate(receipt.preferredDate)}`]
        : []),
      ...(receipt.dateType !== "note" && receipt.preferredTime
        ? [`Time: ${formatReadableTime(receipt.preferredTime)}`]
        : []),
      ...(receipt.dateType !== "note" && receipt.preferredPlace?.trim()
        ? [`Place: ${receipt.preferredPlace.trim()}`]
        : []),
      ...(receipt.message?.trim() ? [`Note: ${receipt.message.trim()}`] : []),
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
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="text-center mb-10"
        >
          <div className="w-12 h-12 mx-auto mb-5 rounded-full bg-[#8C3A45]/10 border border-[#8C3A45]/30 flex items-center justify-center text-[#8C3A45]">
            <Check className="w-5 h-5" strokeWidth={2} />
          </div>
          <h1
            id="sealed-heading"
            className="font-serif text-4xl sm:text-5xl font-medium text-[#211D1A] text-balance mb-3"
          >
            {copy.sealedHeading}
          </h1>
          <p className="text-[15px] text-[#564C44]">
            {receipt.deliveredVia === "cloud"
              ? lang === "bn"
                ? "তোমার উত্তরটি গোপনে পৌঁছে গেছে।"
                : "Your reply has been sent privately."
              : copy.sealedSub}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="relative"
        >
          <div
            aria-hidden="true"
            className="hidden sm:block absolute -inset-2.5 bg-[#ECE2D0] border border-[#D4C7B2] torn-sheet -rotate-[1.2deg]"
          />
          <div
            aria-hidden="true"
            className="washi-tape washi-rose absolute -top-3 left-8 w-20 h-5 -rotate-[6deg] z-20"
          />
          <BrassPaperclip className="hidden sm:block absolute -top-6 right-7 w-7 h-16 rotate-[5deg] z-20" />

          <div className="relative cotton-sheet border border-[#D5C9B6] p-7 sm:p-10 space-y-5">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-3 border border-[#E5DEC9]"
            />

            <div className="relative z-10 space-y-5">
              {payload.ask && (
                <div>
                  <p className="text-[11px] tracking-[0.16em] uppercase text-[#8C7F73]">
                    {lang === "bn" ? "পছন্দ" : "Choice"}
                  </p>
                  <p className="font-serif text-2xl sm:text-3xl font-medium text-[#211D1A] mt-0.5">
                    {resolvedChoiceTitle}
                  </p>
                </div>
              )}

              {hasPlanDetails && (
                <div className="flex flex-wrap gap-x-6 gap-y-2 pt-3 border-t border-[#E5DEC9] text-sm text-[#463F39]">
                  {receipt.preferredDate && (
                    <span>{formatReadableDate(receipt.preferredDate)}</span>
                  )}
                  {receipt.preferredTime && (
                    <span>{formatReadableTime(receipt.preferredTime)}</span>
                  )}
                  {receipt.preferredPlace?.trim() && (
                    <span>{receipt.preferredPlace.trim()}</span>
                  )}
                </div>
              )}

              {receipt.message?.trim() && (
                <blockquote className="pt-4 border-t border-[#E5DEC9] font-serif italic text-[18px] sm:text-[20px] leading-[1.68] text-[#2F2A26] break-words">
                  “{receipt.message.trim()}”
                </blockquote>
              )}

              <div className="pt-3 border-t border-[#E5DEC9] flex items-baseline justify-end">
                <span className="font-cursive text-3xl text-[#8C3A45] leading-none">
                  — {receipt.fullName}
                </span>
              </div>
            </div>
          </div>
        </motion.div>

        <div className="mt-9 space-y-3">
          {receipt.deliveredVia !== "cloud" && (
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
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onCreateOwn}
              className={
                receipt.deliveredVia === "cloud"
                  ? "inline-flex items-center justify-center gap-2 px-5 py-3.5 bg-[#8C3A45] text-[#FCF9F2] text-sm font-medium hover:bg-[#732D37] transition-colors cursor-pointer min-h-[46px]"
                  : "inline-flex items-center justify-center gap-2 px-5 py-3 border border-[#8C3A45]/45 bg-[#FCF9F2] text-[#8C3A45] text-sm font-medium hover:bg-[#8C3A45]/8 transition-colors cursor-pointer min-h-[44px]"
              }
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
