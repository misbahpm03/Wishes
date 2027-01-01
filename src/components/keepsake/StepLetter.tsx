import React from "react";
import { motion } from "motion/react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { POSTAGE_STAMP_IMAGE, UI_COPY } from "../../data/content";
import { BrassPaperclip } from "./CraftDetails";
import type { AppLang, NotePayload } from "../../types";

interface StepLetterProps {
  payload: NotePayload;
  lang: AppLang;
  onBack: () => void;
  onNext: () => void;
}

export const StepLetter: React.FC<StepLetterProps> = ({
  payload,
  lang,
  onBack,
  onNext,
}) => {
  const copy = UI_COPY[lang];
  const paragraphs = payload.note
    .split(/\n{2,}|\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  const senderDisplay = payload.isAnonymous
    ? lang === "bn"
      ? "গোপন একজন মানুষ"
      : "Someone who cares"
    : payload.from.trim() || copy.anonymous;

  return (
    <section
      aria-labelledby="letter-heading"
      className="min-h-[calc(100vh-5rem)] flex flex-col items-center justify-center py-10 px-4 sm:px-6"
    >
      <div className="w-full max-w-2xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
          className="relative"
        >
          <div
            aria-hidden="true"
            className="hidden sm:block absolute -inset-2.5 bg-[#ECE2D0] border border-[#D4C7B2] torn-sheet rotate-[1.4deg] shadow-[0_14px_30px_-18px_rgba(45,34,22,0.28)]"
          />
          <div
            aria-hidden="true"
            className="washi-tape washi-sage absolute -top-2.5 left-5 sm:-top-3 sm:left-10 w-16 sm:w-20 h-5 sm:h-6 -rotate-[6deg] z-30"
          />
          <div
            aria-hidden="true"
            className="hidden sm:block washi-tape washi-cream absolute -top-3 right-16 w-16 h-5 rotate-[7deg] z-30"
          />
          <BrassPaperclip className="absolute -top-5 right-4 sm:-top-6 sm:right-7 w-6 sm:w-7 h-12 sm:h-16 rotate-[5deg] z-30" />

          <article className="relative cotton-sheet border border-[#D5C9B6] p-6 sm:p-14">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-3 sm:inset-4 border border-[#E0D6C3]"
            />

            <div className="relative z-10">
              <div className="flex flex-wrap items-baseline justify-between gap-2 pb-5 mb-8 border-b border-[#E0D6C3]">
                <span className="text-[12px] tracking-[0.18em] uppercase text-[#70645A]">
                  {lang === "bn" ? "অধ্যায় ০২ · একটি ছোট চিঠি" : "Chapter 02 · A Quiet Note"}
                </span>
                <span className="font-serif italic text-sm text-[#70645A]">
                  New Year 2027
                </span>
              </div>

              <motion.h1
                id="letter-heading"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.12 }}
                className="font-serif text-3xl sm:text-4xl font-medium text-[#211D1A] mb-7"
              >
                {copy.dear}{" "}
                <span className="italic text-[#8C3A45]">{payload.to}</span>,
              </motion.h1>

              <div className="space-y-6 letter-rules pb-2">
                {paragraphs.map((text, idx) => (
                  <motion.p
                    key={idx}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.6,
                      delay: 0.2 + idx * 0.15,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className={
                      idx === 0 && lang === "en"
                        ? "font-serif text-[19px] sm:text-[21px] leading-[1.75] text-[#2F2A26] max-w-[58ch] first-letter:float-left first-letter:text-[3.4rem] first-letter:leading-[0.82] first-letter:font-serif first-letter:font-medium first-letter:text-[#8C3A45] first-letter:mr-2.5 first-letter:mt-1.5"
                        : "font-serif text-[18px] sm:text-[21px] leading-[1.78] text-[#2F2A26] max-w-[58ch] break-words"
                    }
                  >
                    {text}
                  </motion.p>
                ))}
              </div>

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.65, delay: 0.55 }}
                className="mt-10 pt-6 border-t border-[#E0D6C3] flex flex-col sm:flex-row sm:items-end justify-between gap-4"
              >
                <div>
                  <p className="font-serif italic text-base text-[#564C44] mb-1">
                    {copy.warmRegards}
                  </p>
                  <p className="font-cursive text-4xl text-[#211D1A] leading-none">
                    {senderDisplay}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <p className="text-[12px] text-[#70645A] tracking-wide">
                    {lang === "bn" ? "যত্ন নিয়ে পাঠানো" : "Sent with care"}
                  </p>
                  <img
                    src={POSTAGE_STAMP_IMAGE}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className="hidden sm:block w-12 h-14 object-cover mix-blend-multiply opacity-80 -rotate-[4deg]"
                  />
                </div>
              </motion.div>
            </div>
          </article>
        </motion.div>

        <div className="mt-8 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#564C44] hover:text-[#211D1A] transition-colors cursor-pointer min-h-[44px]"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.6} />
            <span>{copy.back}</span>
          </button>

          <button
            type="button"
            onClick={onNext}
            className="group inline-flex items-center gap-2.5 px-7 py-3 bg-[#8C3A45] text-[#FCF9F2] text-sm font-medium tracking-wide hover:bg-[#732D37] transition-colors cursor-pointer min-h-[46px] shadow-[0_10px_24px_-12px_rgba(140,58,69,0.55)]"
          >
            <span>{copy.openMoments}</span>
            <ArrowRight
              className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1"
              strokeWidth={1.7}
            />
          </button>
        </div>
      </div>
    </section>
  );
};
