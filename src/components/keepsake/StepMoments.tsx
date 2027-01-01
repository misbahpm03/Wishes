import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ArrowLeft, ArrowRight, RotateCw } from "lucide-react";
import { MODE_CARDS, UI_COPY } from "../../data/content";
import { cn } from "../../lib/utils";
import type { AppLang, NotePayload } from "../../types";

interface StepMomentsProps {
  payload: NotePayload;
  lang: AppLang;
  photosLoading?: boolean;
  onBack: () => void;
  onNext: () => void;
  nextLabel: string;
}

export const StepMoments: React.FC<StepMomentsProps> = ({
  payload,
  lang,
  photosLoading = false,
  onBack,
  onNext,
  nextLabel,
}) => {
  const copy = UI_COPY[lang];
  const cards = MODE_CARDS[payload.mode];
  const [activeIndex, setActiveIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [readIds, setReadIds] = useState<string[]>([cards[0].id]);

  const card = cards[activeIndex];
  const displayTitle =
    payload.cardTitles?.[activeIndex]?.trim() ||
    (lang === "bn" ? card.titleBn : card.titleEn);
  const customCaption =
    payload.cardCaptions?.[activeIndex]?.trim() ||
    payload.cards?.[activeIndex]?.trim();
  const displayCaption =
    customCaption || (lang === "bn" ? card.captionBn : card.captionEn);
  const displayBackNote =
    payload.cardBackNotes?.[activeIndex]?.trim() ||
    customCaption ||
    (lang === "bn" ? card.backNoteBn : card.backNoteEn);

  const selectCard = (index: number) => {
    setActiveIndex(index);
    setIsFlipped(false);
    const id = cards[index].id;
    setReadIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const handleToggleFlip = () => {
    setIsFlipped((prev) => !prev);
    setReadIds((prev) => (prev.includes(card.id) ? prev : [...prev, card.id]));
  };

  const handlePrevCard = () => {
    selectCard((activeIndex - 1 + cards.length) % cards.length);
  };

  const handleNextCard = () => {
    selectCard((activeIndex + 1) % cards.length);
  };

  return (
    <section
      aria-labelledby="moments-heading"
      className="min-h-[calc(100vh-5rem)] flex flex-col items-center justify-center py-10 px-4 sm:px-6"
    >
      <div className="w-full max-w-4xl mx-auto">
        <div className="text-center max-w-xl mx-auto mb-10">
          <p className="text-[12px] tracking-[0.2em] uppercase text-[#70645A] mb-3">
            {lang === "bn" ? "অধ্যায় ০৩ · ছোট স্মৃতি" : "Chapter 03 · Little Keepsakes"} ·{" "}
            <span className="tabular-nums">
              {readIds.length} / {cards.length}
            </span>{" "}
            {lang === "bn" ? "দেখা হয়েছে" : "viewed"}
          </p>
          <h1
            id="moments-heading"
            className="font-serif text-3xl sm:text-5xl font-medium text-[#211D1A] text-balance mb-3"
          >
            {lang === "bn"
              ? "ভেতরে লুকানো চারটি ছোট ছবি"
              : "Four small prints tucked inside"}
          </h1>
          <p className="text-sm sm:text-[15px] text-[#564C44]">
            {lang === "bn"
              ? "যেকোনো কার্ডে ক্লিক করে পেছনের নোটটি পড়ে দেখো।"
              : "Click any print to turn it over and read the note on the back."}
          </p>
        </div>

        <div className="flex flex-col items-center">
          <div className="relative w-full max-w-[440px] perspective-1200">
            <div
              aria-hidden="true"
              className="hidden sm:block absolute inset-0 bg-[#ECE2D0] border border-[#D4C7B2] torn-sheet translate-x-3.5 translate-y-3 rotate-[2.6deg] shadow-sm"
            />
            <div
              aria-hidden="true"
              className="hidden sm:block absolute inset-0 bg-[#F4ECE0] border border-[#D8CCB8] torn-sheet -translate-x-3 translate-y-2 rotate-[-2.2deg] shadow-sm"
            />
            <div
              aria-hidden="true"
              className="washi-tape washi-sage absolute -top-3 left-1/2 -translate-x-1/2 w-24 h-6 -rotate-[2deg] z-30"
            />

            <AnimatePresence mode="wait">
              <motion.div
                key={card.id}
                initial={{ opacity: 0, y: 16, rotate: card.tilt * 0.6 }}
                animate={{ opacity: 1, y: 0, rotate: 0 }}
                exit={{ opacity: 0, y: -12, scale: 0.98 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="relative"
              >
                <button
                  type="button"
                  onClick={handleToggleFlip}
                  aria-label={isFlipped ? "Show photograph" : "Turn over to read note"}
                  className="block w-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#8C3A45] focus-visible:outline-offset-4"
                >
                  <motion.div
                    initial={false}
                    animate={{ rotateY: isFlipped ? 180 : 0 }}
                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                    className="relative w-full preserve-3d"
                  >
                    <div className="backface-hidden cotton-sheet border border-[#D5C9B6] p-4 sm:p-5 pb-6">
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EAE3D7]">
                        {photosLoading && payload.photoSlots?.includes(String(activeIndex)) ? (
                          <div className="w-full h-full flex items-center justify-center text-xs text-[#70645A]">
                            {lang === "bn" ? "ছবি লোড হচ্ছে..." : "Loading photo..."}
                          </div>
                        ) : (
                          <img
                            src={payload.cardImages?.[activeIndex] || card.image}
                            alt={displayTitle}
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        )}
                      </div>

                      <div className="pt-5 flex items-baseline justify-between gap-4">
                        <span className="font-serif text-2xl font-medium text-[#211D1A]">
                          {displayTitle}
                        </span>
                        <span className="text-[11px] tracking-[0.18em] uppercase text-[#70645A] tabular-nums shrink-0">
                          {card.number}
                        </span>
                      </div>

                      <p className="mt-2 font-serif italic text-[17px] leading-snug text-[#564C44]">
                        {displayCaption}
                      </p>

                      <div className="mt-4 pt-3 border-t border-[#ECE6DA] flex items-center justify-between text-xs text-[#70645A]">
                        <span>{lang === "bn" ? card.locationHintBn : card.locationHintEn}</span>
                        <span className="inline-flex items-center gap-1.5 text-[#8C3A45] font-medium">
                          <RotateCw className="w-3.5 h-3.5" strokeWidth={1.7} />
                          {lang === "bn" ? "উল্টো দিক" : "Turn over"}
                        </span>
                      </div>
                    </div>

                    <div className="backface-hidden rotate-y-180 absolute inset-0 cotton-sheet border border-[#D5C9B6] p-5 sm:p-8 flex flex-col justify-between overflow-y-auto">
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-2.5 sm:inset-3 border border-[#E5DEC9]"
                      />

                      <div className="relative z-10">
                        <div className="flex items-baseline justify-between gap-2 pb-3 sm:pb-4 border-b border-[#E5DEC9]">
                          <span className="text-[10px] sm:text-[11px] tracking-[0.18em] uppercase text-[#70645A] tabular-nums">
                            {lang === "bn" ? "পেছনের নোট" : "Back of print"} · {card.number}
                          </span>
                          <span className="font-serif italic text-xs text-[#8C3A45]">
                            Note
                          </span>
                        </div>

                        <h2 className="font-serif text-xl sm:text-3xl font-medium text-[#211D1A] mt-4 sm:mt-6 mb-2.5 sm:mb-4">
                          {lang === "bn" ? card.backHeadingBn : card.backHeadingEn}
                        </h2>
                        <p className="font-serif text-[16px] sm:text-[19px] leading-[1.65] text-[#3A332E] break-words">
                          {displayBackNote}
                        </p>
                      </div>

                      <div className="relative z-10 pt-3 sm:pt-4 mt-3 border-t border-[#E5DEC9] flex items-center justify-between gap-2 text-xs text-[#70645A]">
                        <span className="font-cursive text-xl sm:text-2xl text-[#8C3A45] truncate">
                          {displayTitle}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-[#564C44] font-medium shrink-0">
                          <RotateCw className="w-3.5 h-3.5" strokeWidth={1.7} />
                          {lang === "bn" ? "ছবি দেখো" : "See photo"}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                </button>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="mt-9 flex flex-col items-center gap-5 w-full max-w-xl">
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={handlePrevCard}
                aria-label="Previous keepsake card"
                className="inline-flex items-center justify-center w-11 h-11 border border-[#D5C9B6] bg-[#FCF9F2] text-[#211D1A] hover:border-[#8C3A45]/60 hover:text-[#8C3A45] transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" strokeWidth={1.6} />
              </button>

              <button
                type="button"
                onClick={handleToggleFlip}
                className="inline-flex items-center gap-2 px-5 h-11 border border-[#D5C9B6] bg-[#FCF9F2] text-sm font-medium text-[#211D1A] hover:border-[#8C3A45]/60 hover:text-[#8C3A45] transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCw className="w-4 h-4" strokeWidth={1.6} />
                <span>
                  {isFlipped
                    ? lang === "bn"
                      ? "ছবি দেখো"
                      : "View Photo"
                    : lang === "bn"
                      ? "নোট পড়ো"
                      : "Read Note"}
                </span>
              </button>

              <button
                type="button"
                onClick={handleNextCard}
                aria-label="Next keepsake card"
                className="inline-flex items-center justify-center w-11 h-11 border border-[#D5C9B6] bg-[#FCF9F2] text-[#211D1A] hover:border-[#8C3A45]/60 hover:text-[#8C3A45] transition-colors cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" strokeWidth={1.6} />
              </button>
            </div>

            <div
              role="tablist"
              aria-label="Select keepsake print"
              className="grid grid-cols-4 gap-2 sm:gap-3 w-full"
            >
              {cards.map((item, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => selectCard(idx)}
                    className={cn(
                      "group p-1.5 bg-[#FCF9F2] border transition-colors cursor-pointer text-left",
                      isActive
                        ? "border-[#8C3A45]"
                        : "border-[#D5C9B6] hover:border-[#9E7D4B]",
                    )}
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden bg-[#EAE3D7]">
                      <img
                        src={payload.cardImages?.[idx] || item.image}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className={cn(
                          "w-full h-full object-cover transition-opacity duration-200",
                          isActive ? "opacity-100" : "opacity-65 group-hover:opacity-90",
                        )}
                      />
                    </div>
                    <p
                      className={cn(
                        "mt-1.5 text-[11px] truncate text-center tabular-nums",
                        isActive ? "text-[#8C3A45] font-medium" : "text-[#70645A]",
                      )}
                    >
                      {item.number}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-[#E5DEC9] flex items-center justify-between gap-4">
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
            <span>{nextLabel}</span>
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
