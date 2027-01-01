import React from "react";
import { motion } from "motion/react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { MODE_CHOICES, UI_COPY } from "../../data/content";
import { cn } from "../../lib/utils";
import type { AppLang, CustomChoiceDef, DateChoice, NoteMode } from "../../types";

interface StepChoiceProps {
  mode: NoteMode;
  lang: AppLang;
  customChoices?: CustomChoiceDef[];
  selectedChoice: DateChoice | null;
  onSelect: (choice: DateChoice) => void;
  onBack: () => void;
  onNext: () => void;
}

export const StepChoice: React.FC<StepChoiceProps> = ({
  mode,
  lang,
  customChoices,
  selectedChoice,
  onSelect,
  onBack,
  onNext,
}) => {
  const copy = UI_COPY[lang];
  const baseOptions = MODE_CHOICES[mode];
  const options = baseOptions.map((base) => {
    const override = customChoices?.find((c) => c.id === base.id);
    if (!override) return base;
    return {
      ...base,
      titleEn: override.title || base.titleEn,
      titleBn: override.title || base.titleBn,
      subtitleEn: override.subtitle || base.subtitleEn,
      subtitleBn: override.subtitle || base.subtitleBn,
      descriptionEn: override.description || base.descriptionEn,
      descriptionBn: override.description || base.descriptionBn,
    };
  });

  const heading =
    mode === "friends"
      ? lang === "bn"
        ? "জানুয়ারিতে কীভাবে দেখা করলে ভালো লাগে?"
        : "How should we celebrate 2027?"
      : mode === "newyear"
        ? lang === "bn"
          ? "নতুন বছরে কী করতে ইচ্ছে করে?"
          : "Would you like to catch up in 2027?"
        : lang === "bn"
          ? "কোনোদিন দেখা করলে কোনটা ভালো লাগবে?"
          : "If you ever felt like meeting up, what sounds nicest?";

  return (
    <section
      aria-labelledby="choice-heading"
      className="min-h-[calc(100vh-5rem)] flex flex-col items-center justify-center py-10 px-4 sm:px-6"
    >
      <div className="w-full max-w-5xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-[12px] tracking-[0.2em] uppercase text-[#70645A] mb-3">
            {lang === "bn" ? "অধ্যায় ০৪ · তোমার পছন্দ" : "Chapter 04 · Your Atmosphere"}
          </p>
          <h1
            id="choice-heading"
            className="font-serif text-3xl sm:text-5xl font-medium text-[#211D1A] text-balance mb-4"
          >
            {heading}
          </h1>
          <p className="text-[15px] text-[#564C44]">
            {lang === "bn"
              ? "যেটা সবচেয়ে স্বাচ্ছন্দ্যের মনে হয় সেটাই বাছাই করো — কোনো চাপ নেই।"
              : "Pick whichever feels most comfortable — there is no wrong answer."}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {options.map((option, idx) => {
            const isSelected = selectedChoice === option.id;
            return (
              <motion.button
                key={option.id}
                type="button"
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.55,
                  delay: idx * 0.08,
                  ease: [0.16, 1, 0.3, 1],
                }}
                whileHover={{ y: -4 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => onSelect(option.id)}
                aria-pressed={isSelected}
                className={cn(
                  "group relative flex flex-col h-full text-left cotton-sheet border transition-colors cursor-pointer overflow-visible",
                  isSelected
                    ? "border-[#8C3A45] shadow-[0_18px_40px_-20px_rgba(140,58,69,0.38)]"
                    : "border-[#D5C9B6] hover:border-[#9E7D4B]",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "washi-tape absolute -top-2.5 left-1/2 -translate-x-1/2 w-14 h-4 z-20 transition-opacity",
                    idx === 0
                      ? "washi-cream -rotate-[4deg]"
                      : idx === 1
                        ? "washi-rose rotate-[3deg]"
                        : "washi-sage -rotate-[2deg]",
                    isSelected ? "opacity-100" : "opacity-75 group-hover:opacity-100",
                  )}
                />
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EAE3D7]">
                  <img
                    src={option.image}
                    alt={option.alt}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
                  />
                </div>

                <div className="flex flex-col flex-1 p-6">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[11px] tracking-[0.18em] uppercase text-[#70645A]">
                      {lang === "bn" ? option.indexBn : option.indexEn}
                    </span>
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 text-[11px] font-medium transition-opacity",
                        isSelected
                          ? "text-[#8C3A45] opacity-100"
                          : "text-[#70645A] opacity-0 group-hover:opacity-70",
                      )}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5" strokeWidth={2} />}
                      {isSelected
                        ? lang === "bn"
                          ? "বাছাই হয়েছে"
                          : "Selected"
                        : lang === "bn"
                          ? "বাছাই করো"
                          : "Choose"}
                    </span>
                  </div>

                  <h2 className="font-serif text-2xl font-medium text-[#211D1A] mb-1">
                    {lang === "bn" ? option.titleBn : option.titleEn}
                  </h2>
                  <p className="text-[12px] text-[#70645A] mb-3">
                    {lang === "bn" ? option.subtitleBn : option.subtitleEn}
                  </p>
                  <p className="text-sm leading-relaxed text-[#564C44] mt-auto">
                    {lang === "bn" ? option.descriptionBn : option.descriptionEn}
                  </p>
                </div>
              </motion.button>
            );
          })}
        </div>

        <div className="mt-12 pt-6 border-t border-[#E5DEC9] flex flex-wrap items-center justify-between gap-4">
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
            disabled={!selectedChoice}
            onClick={onNext}
            className="group inline-flex items-center gap-2.5 px-7 py-3 bg-[#8C3A45] text-[#FCF9F2] text-sm font-medium tracking-wide hover:bg-[#732D37] transition-colors cursor-pointer disabled:bg-[#C9BEB2] disabled:cursor-not-allowed min-h-[46px] shadow-[0_10px_24px_-12px_rgba(140,58,69,0.5)]"
          >
            <span>
              {selectedChoice
                ? lang === "bn"
                  ? "উত্তর লেখো"
                  : "Personalize Your Reply"
                : lang === "bn"
                  ? "আগে একটি অপশন বাছাই করো"
                  : "Select an option to continue"}
            </span>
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
