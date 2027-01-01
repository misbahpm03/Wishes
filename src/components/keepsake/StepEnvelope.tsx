import React, { useState } from "react";
import { motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { MODE_INFO, POSTAGE_STAMP_IMAGE, UI_COPY } from "../../data/content";
import type { AppLang, NotePayload } from "../../types";

interface StepEnvelopeProps {
  payload: NotePayload;
  lang: AppLang;
  onOpen: () => void;
}

export const StepEnvelope: React.FC<StepEnvelopeProps> = ({
  payload,
  lang,
  onOpen,
}) => {
  const [stage, setStage] = useState<"sealed" | "breaking" | "opening">("sealed");
  const copy = UI_COPY[lang];
  const modeInfo = MODE_INFO[payload.mode];
  const recipient = payload.to || (lang === "bn" ? "প্রিয়" : "You");
  const initial = (recipient.trim()[0] || "S").toUpperCase();

  const handleOpen = () => {
    if (stage !== "sealed") return;
    setStage("breaking");
    window.setTimeout(() => setStage("opening"), 340);
    window.setTimeout(() => onOpen(), 1200);
  };

  return (
    <section
      aria-labelledby="envelope-heading"
      className="min-h-[calc(100vh-5rem)] flex flex-col items-center justify-center py-10 px-4 sm:px-6"
    >
      <div className="w-full max-w-xl mx-auto flex flex-col items-center text-center">
        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="text-[12px] tracking-[0.2em] uppercase text-[#70645A] mb-5"
        >
          {lang === "bn" ? modeInfo.kickerBn : modeInfo.kickerEn}
        </motion.p>

        <motion.h1
          id="envelope-heading"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className={
            payload.isAnonymous && payload.anonymousHint?.trim()
              ? "font-serif text-4xl sm:text-5xl font-medium tracking-tight text-[#211D1A] text-balance mb-4"
              : "font-serif text-4xl sm:text-5xl font-medium tracking-tight text-[#211D1A] text-balance mb-12"
          }
        >
          {payload.envelopeHeading?.trim() ||
            (lang === "bn"
              ? "একটি ছোট চিঠি, শুধু তোমার জন্য।"
              : "Something quiet, made just for you.")}
        </motion.h1>

        {payload.isAnonymous && payload.anonymousHint?.trim() && (
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.14 }}
            className="font-serif italic text-base sm:text-lg text-[#564C44] max-w-md mb-10"
          >
            {lang === "bn" ? "ইঙ্গিত: " : "Clue: "}“{payload.anonymousHint.trim()}”
          </motion.p>
        )}

        {/* Interactive Tactile Linen Envelope */}
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.85, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-full max-w-[460px] perspective-1200 mb-12"
        >
          <div
            aria-hidden="true"
            className="absolute -bottom-5 left-1/2 -translate-x-1/2 w-[92%] h-10 rounded-full opacity-55"
            style={{
              background:
                "radial-gradient(ellipse at center, rgba(74, 56, 38, 0.36) 0%, rgba(74, 56, 38, 0) 72%)",
            }}
          />
          <div
            aria-hidden="true"
            className="hidden sm:block absolute -inset-4 bg-[#F3ECE0] border border-[#D4C7B3] torn-sheet -rotate-[2.6deg] shadow-[0_14px_30px_-16px_rgba(48,36,24,0.28)]"
          />
          <div
            aria-hidden="true"
            className="hidden sm:block absolute -top-6 -left-1 w-20 h-6 washi-tape washi-cream -rotate-[18deg] z-30"
          />
          <div
            aria-hidden="true"
            className="hidden sm:block absolute -bottom-5 right-4 w-16 h-5 washi-tape washi-sage rotate-[8deg] z-30"
          />

          <div
            role="button"
            tabIndex={0}
            aria-label={`Break the wax seal and open the letter for ${recipient}`}
            onClick={handleOpen}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                handleOpen();
              }
            }}
            className="relative w-full aspect-[1.52/1] cursor-pointer group select-none focus-visible:outline-2 focus-visible:outline-[#8C3A45] focus-visible:outline-offset-8"
          >
            <div className="absolute inset-0 envelope-linen border border-[#CFC2AC] shadow-[0_22px_50px_-18px_rgba(52,39,28,0.34)]" />

            <motion.div
              aria-hidden="true"
              initial={false}
              animate={{
                y: stage === "opening" ? "-44%" : "0%",
                opacity: stage === "opening" ? 1 : 0.95,
              }}
              transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
              className="absolute left-[7%] right-[7%] top-[10%] bottom-[12%] bg-[#FCF9F2] border border-[#DDD5C7] shadow-sm flex flex-col items-center justify-center px-6 z-10"
            >
              <span className="font-cursive text-3xl sm:text-4xl text-[#8C3A45] mb-1">
                {copy.dear} {recipient},
              </span>
              <span className="w-12 h-px bg-[#CBBFA9] my-2" />
              <span className="font-serif italic text-sm text-[#6E655E]">
                {payload.isAnonymous
                  ? lang === "bn"
                    ? "গোপন একজন মানুষের কাছ থেকে..."
                    : "From someone quietly cheering for you..."
                  : lang === "bn"
                    ? "তোমার জন্য একটি ছোট কথা..."
                    : "I wanted to share a small thought with you..."}
              </span>
            </motion.div>

            <svg
              aria-hidden="true"
              viewBox="0 0 460 302"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full z-20 pointer-events-none"
            >
              <polygon points="0,0 230,168 0,302" fill="#EAE1D1" stroke="#D4C9B6" strokeWidth="1" />
              <polygon points="460,0 230,168 460,302" fill="#E6DCCB" stroke="#D4C9B6" strokeWidth="1" />
              <polygon points="0,302 230,148 460,302" fill="#F2EBDE" stroke="#CFC3AE" strokeWidth="1" />
              <rect x="14" y="14" width="432" height="274" fill="none" stroke="rgba(158, 125, 75, 0.25)" strokeWidth="1" />
            </svg>

            <div
              aria-hidden="true"
              className="hidden sm:flex items-start gap-2 absolute top-5 right-5 z-20 pointer-events-none opacity-95"
            >
              <svg viewBox="0 0 58 32" className="w-12 h-7 mt-3 text-[#70645A]/55" fill="none">
                <path d="M2 8 Q12 4, 22 8 T42 8 T56 8" stroke="currentColor" strokeWidth="1" />
                <path d="M2 16 Q12 12, 22 16 T42 16 T56 16" stroke="currentColor" strokeWidth="1" />
                <path d="M2 24 Q12 20, 22 24 T42 24 T56 24" stroke="currentColor" strokeWidth="1" />
              </svg>
              <div className="postage-frame w-12 h-14 overflow-hidden rotate-[2deg]">
                <img
                  src={POSTAGE_STAMP_IMAGE}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div
              aria-hidden="true"
              className="absolute inset-x-0 bottom-3.5 sm:bottom-7 z-20 flex flex-col items-center px-4 pointer-events-none"
            >
              <span className="text-[9px] sm:text-[10px] tracking-[0.24em] uppercase text-[#70645A] mb-0.5 sm:mb-1">
                {copy.preparedFor}
              </span>
              <span className="font-cursive text-2xl sm:text-4xl text-[#211D1A] leading-tight max-w-full truncate">
                {recipient}
              </span>
            </div>

            <motion.div
              aria-hidden="true"
              initial={false}
              animate={{
                rotateX: stage === "opening" ? 175 : 0,
                zIndex: stage === "opening" ? 5 : 30,
              }}
              transition={{ duration: 0.65, ease: [0.4, 0, 0.2, 1] }}
              style={{ transformOrigin: "top center", transformStyle: "preserve-3d" }}
              className="absolute inset-x-0 top-0 h-[57%] pointer-events-none"
            >
              <svg
                viewBox="0 0 460 172"
                preserveAspectRatio="none"
                className="w-full h-full drop-shadow-[0_6px_12px_rgba(52,39,28,0.12)]"
              >
                <polygon points="0,0 460,0 230,170" fill="#F4EEE3" stroke="#CFC3AE" strokeWidth="1" />
                <polygon points="18,4 442,4 230,154" fill="none" stroke="rgba(158, 125, 75, 0.28)" strokeWidth="0.9" />
              </svg>
            </motion.div>

            <motion.div
              aria-hidden="true"
              initial={false}
              animate={
                stage === "sealed"
                  ? { scale: 1, opacity: 1, y: 0, rotate: 0 }
                  : stage === "breaking"
                    ? { scale: 1.12, opacity: 0.85, y: -12, rotate: -10 }
                    : { scale: 0.6, opacity: 0, y: -36, rotate: -18 }
              }
              transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
              className="absolute left-1/2 top-[42%] sm:top-[47%] -translate-x-1/2 -translate-y-1/2 z-40"
            >
              <div className="wax-seal w-12 h-12 sm:w-[70px] sm:h-[70px] rounded-full flex items-center justify-center transition-transform duration-300 group-hover:scale-105">
                <div className="wax-seal-ring w-9 h-9 sm:w-[54px] sm:h-[54px] rounded-full border border-[#F5D6DA]/30 flex items-center justify-center">
                  <span className="font-cursive text-lg sm:text-3xl text-[#F8E9E4] leading-none pt-0.5 sm:pt-1">
                    {initial}
                  </span>
                </div>
              </div>
            </motion.div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.32, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col items-center gap-4"
        >
          <button
            type="button"
            onClick={handleOpen}
            disabled={stage !== "sealed"}
            className="group inline-flex items-center gap-2.5 px-8 py-3.5 bg-[#8C3A45] text-[#FCF9F2] text-sm font-medium tracking-wide hover:bg-[#732D37] transition-colors cursor-pointer disabled:opacity-70 min-h-[46px] shadow-[0_10px_24px_-12px_rgba(140,58,69,0.65)]"
          >
            <span>{stage === "sealed" ? copy.sealBtn : copy.openingBtn}</span>
            <ArrowRight
              className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1"
              strokeWidth={1.7}
            />
          </button>

          <p className="text-[12px] text-[#70645A]">
            {copy.tapHint}
          </p>
        </motion.div>
      </div>
    </section>
  );
};
