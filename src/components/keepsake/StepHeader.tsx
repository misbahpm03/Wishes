import React from "react";
import { Inbox, Volume2, VolumeX } from "lucide-react";
import { useAudio } from "../../context/AudioContext";
import { STEPS, UI_COPY } from "../../data/content";
import { cn } from "../../lib/utils";
import type { AppLang, AppView, StepId } from "../../types";

interface StepHeaderProps {
  view: AppView;
  lang: AppLang;
  onLangChange: (lang: AppLang) => void;
  onGoHome: () => void;
  onOpenCreator: () => void;
  onOpenMyNotes: () => void;
  currentStep: StepId;
  maxUnlockedStep: StepId;
  onSelectStep: (step: StepId) => void;
  showAskStep: boolean;
}

export const StepHeader: React.FC<StepHeaderProps> = ({
  view,
  lang,
  onLangChange,
  onGoHome,
  onOpenCreator,
  onOpenMyNotes,
  currentStep,
  maxUnlockedStep,
  onSelectStep,
  showAskStep,
}) => {
  const { isPlaying, togglePlay, hasAudioSource } = useAudio();
  const copy = UI_COPY[lang];

  const visibleSteps = showAskStep
    ? STEPS.slice(0, 5)
    : STEPS.filter((s) => s.id !== 3 && s.id !== 5);

  const compactCreateLabel = lang === "bn" ? "বানাও" : "Create";

  return (
    <header className="sticky top-0 z-40 w-full bg-[#F1EADE]/88 backdrop-blur-md border-b border-[#CFC3AF]/75">
      <div className="max-w-5xl mx-auto px-3 sm:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-6">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={onGoHome}
          className="font-serif text-[16px] sm:text-xl font-semibold tracking-tight text-[#211D1A] hover:text-[#8C3A45] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {copy.brand}
        </button>

        {/* Zone 2: Chapter links when reading a note, or My Notes + EN | বাংলা switch */}
        <div className="flex items-center gap-2 sm:gap-5 min-w-0">
          {view === "open" && (
            <nav
              aria-label="Surprise chapters"
              className="hidden md:flex items-center gap-5"
            >
              {visibleSteps.map((step) => {
                const isUnlocked = step.id <= maxUnlockedStep;
                const isActive =
                  currentStep === step.id ||
                  (currentStep === 5 && step.id === 4);

                return (
                  <button
                    key={step.id}
                    type="button"
                    disabled={!isUnlocked}
                    onClick={() => isUnlocked && onSelectStep(step.id)}
                    className={cn(
                      "relative py-1 text-[13px] font-medium transition-colors whitespace-nowrap shrink-0",
                      isActive
                        ? "text-[#8C3A45]"
                        : isUnlocked
                          ? "text-[#564C44] hover:text-[#211D1A] cursor-pointer"
                          : "text-[#A79E95] cursor-not-allowed",
                    )}
                    aria-current={isActive ? "step" : undefined}
                  >
                    <span className="tabular-nums mr-1 text-[11px] opacity-75">
                      {step.index}
                    </span>
                    {lang === "bn" ? step.labelBn : step.labelEn}
                    {isActive && (
                      <span className="absolute left-0 right-0 -bottom-[2px] h-[1.5px] bg-[#8C3A45]" />
                    )}
                  </button>
                );
              })}
            </nav>
          )}

          {view !== "open" && (
            <button
              type="button"
              onClick={onOpenMyNotes}
              aria-label={lang === "bn" ? "আমার চিঠি" : "My Notes"}
              className={cn(
                "inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer",
                "w-8 h-8 sm:w-auto sm:h-auto border sm:border-0 border-[#CFC3AF] bg-[#FCF9F2]/75 sm:bg-transparent text-[13px] font-medium",
                view === "my-notes" || view === "inbox"
                  ? "text-[#8C3A45] border-[#8C3A45]/45"
                  : "text-[#564C44] hover:text-[#211D1A]",
              )}
            >
              <Inbox className="w-3.5 h-3.5 sm:hidden" strokeWidth={1.7} />
              <span className="hidden sm:inline">
                {lang === "bn" ? "আমার চিঠি" : "My Notes"}
              </span>
            </button>
          )}

          {/* Compact functional EN | বাংলা language switch */}
          <div
            role="group"
            aria-label="Language"
            className="inline-flex items-center p-0.5 bg-[#E7DEC9]/80 border border-[#CFC3AF] shrink-0"
          >
            <button
              type="button"
              onClick={() => onLangChange("en")}
              aria-pressed={lang === "en"}
              className={cn(
                "px-2 sm:px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap",
                lang === "en"
                  ? "bg-[#FCF9F2] text-[#8C3A45] shadow-xs"
                  : "text-[#564C44] hover:text-[#211D1A]",
              )}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => onLangChange("bn")}
              aria-pressed={lang === "bn"}
              className={cn(
                "px-2 sm:px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap",
                lang === "bn"
                  ? "bg-[#FCF9F2] text-[#8C3A45] shadow-xs"
                  : "text-[#564C44] hover:text-[#211D1A]",
              )}
            >
              বাংলা
            </button>
          </div>
        </div>

        {/* Zone 3: Single compact action */}
        <div className="flex items-center shrink-0">
          {view === "landing" ? (
            <button
              type="button"
              onClick={onOpenCreator}
              className="px-2.5 sm:px-4 py-1.5 sm:py-2 text-[12px] sm:text-[13px] font-medium bg-[#8C3A45] text-[#FCF9F2] hover:bg-[#732D37] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[34px] sm:min-h-[38px]"
            >
              <span className="sm:hidden">{compactCreateLabel}</span>
              <span className="hidden sm:inline">{copy.createBtn}</span>
            </button>
          ) : view === "open" && hasAudioSource ? (
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? "Pause background music" : "Play background music"}
              aria-pressed={isPlaying}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-[13px] font-medium text-[#211D1A] border border-[#CFC3AF] bg-[#FCF9F2]/80 hover:border-[#8C3A45]/50 hover:text-[#8C3A45] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[34px] sm:min-h-[38px]"
            >
              {isPlaying ? (
                <Volume2 className="w-4 h-4 text-[#8C3A45]" strokeWidth={1.6} />
              ) : (
                <VolumeX className="w-4 h-4 text-[#70645A]" strokeWidth={1.6} />
              )}
              <span className="hidden sm:inline">
                {isPlaying ? copy.musicOn : copy.music}
              </span>
            </button>
          ) : view === "open" ? (
            <span className="text-[11px] sm:text-xs text-[#70645A] whitespace-nowrap shrink-0 tabular-nums">
              {STEPS[currentStep].index} / 06
            </span>
          ) : view !== "create" ? (
            <button
              type="button"
              onClick={onOpenCreator}
              className="px-2.5 sm:px-4 py-1.5 sm:py-2 text-[12px] sm:text-[13px] font-medium bg-[#8C3A45] text-[#FCF9F2] hover:bg-[#732D37] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[34px] sm:min-h-[38px]"
            >
              <span className="sm:hidden">{compactCreateLabel}</span>
              <span className="hidden sm:inline">{copy.createBtn}</span>
            </button>
          ) : hasAudioSource ? (
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? "Pause background music" : "Play background music"}
              aria-pressed={isPlaying}
              className="inline-flex items-center justify-center w-8 h-8 sm:w-auto sm:h-auto sm:px-3 sm:py-1.5 text-[13px] font-medium text-[#211D1A] border border-[#CFC3AF] bg-[#FCF9F2]/80 hover:border-[#8C3A45]/50 hover:text-[#8C3A45] transition-colors whitespace-nowrap shrink-0 cursor-pointer sm:min-h-[38px] gap-1.5"
            >
              {isPlaying ? (
                <Volume2 className="w-4 h-4 text-[#8C3A45]" strokeWidth={1.6} />
              ) : (
                <VolumeX className="w-4 h-4 text-[#70645A]" strokeWidth={1.6} />
              )}
              <span className="hidden sm:inline">
                {isPlaying ? copy.musicOn : copy.music}
              </span>
            </button>
          ) : (
            <span className="w-4" aria-hidden="true" />
          )}
        </div>
      </div>

      {/* Hairline progress rail when reading a recipient note */}
      {view === "open" && (
        <div className="w-full h-[2px] bg-[#E5DAC6]">
          <div
            className="h-full bg-[#8C3A45] transition-transform duration-500 ease-out origin-left"
            style={{
              transform: `scaleX(${(currentStep + 1) / STEPS.length})`,
            }}
          />
        </div>
      )}
    </header>
  );
};
