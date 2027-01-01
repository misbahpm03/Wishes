import React from "react";
import { motion } from "motion/react";
import { Coffee, Film, Feather } from "lucide-react";
import { MODE_CHOICES } from "../../data/content";
import { formatReadableDate, formatReadableTime, cn } from "../../lib/utils";
import type { AppLang, CustomChoiceDef, DateChoice, NoteMode } from "../../types";

interface InvitationTicketProps {
  mode: NoteMode;
  lang: AppLang;
  customChoices?: CustomChoiceDef[];
  choice: DateChoice;
  guestName?: string;
  preferredDate?: string;
  preferredTime?: string;
  preferredPlace?: string;
  note?: string;
  stamped?: boolean;
  className?: string;
}

export const InvitationTicket: React.FC<InvitationTicketProps> = ({
  mode,
  lang,
  customChoices,
  choice,
  guestName,
  preferredDate,
  preferredTime,
  preferredPlace,
  note,
  stamped = false,
  className,
}) => {
  const options = MODE_CHOICES[mode];
  const baseMatched = options.find((o) => o.id === choice) ?? options[0];
  const override = customChoices?.find((c) => c.id === baseMatched.id);
  const matched = override
    ? {
        ...baseMatched,
        titleEn: override.title || baseMatched.titleEn,
        titleBn: override.title || baseMatched.titleBn,
      }
    : baseMatched;
  const Icon = choice === "primary" ? Coffee : choice === "secondary" ? Film : Feather;

  return (
    <div
      className={cn(
        "relative cotton-sheet border border-[#CFC3AF] overflow-hidden",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-2.5 border border-[#E5DEC9]"
      />

      <div className="relative z-10 p-6 sm:p-8 pb-6">
        <div
          className={cn(
            "flex items-start justify-between gap-3 sm:gap-4 mb-6",
            stamped && "pr-16 sm:pr-20",
          )}
        >
          <div className="min-w-0">
            <p className="text-[11px] tracking-[0.22em] uppercase text-[#70645A]">
              Keepsake Stub · 2027
            </p>
            <h3 className="font-serif text-2xl sm:text-3xl font-medium text-[#211D1A] mt-1 break-words">
              {lang === "bn" ? matched.titleBn : matched.titleEn}
            </h3>
          </div>
          {!stamped && (
            <div className="w-10 h-10 border border-[#DDD5C7] bg-[#F6F2EA] flex items-center justify-center shrink-0">
              <Icon className="w-4 h-4 text-[#8C3A45]" strokeWidth={1.6} />
            </div>
          )}
        </div>

        <dl className="space-y-3 text-sm border-t border-[#E5DEC9] pt-5">
          <div className="flex items-baseline justify-between gap-4">
            <dt className="text-[11px] tracking-[0.16em] uppercase text-[#70645A] shrink-0">
              {lang === "bn" ? "পাঠিয়েছেন" : "From"}
            </dt>
            <dd className="font-serif text-[19px] text-[#211D1A] text-right truncate">
              {guestName?.trim() || (lang === "bn" ? "প্রিয়" : "Guest")}
            </dd>
          </div>

          {choice !== "note" && (
            <>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-[11px] tracking-[0.16em] uppercase text-[#70645A] shrink-0">
                  {lang === "bn" ? "তারিখ" : "Day"}
                </dt>
                <dd className="text-[#2F2A26] text-right tabular-nums">
                  {formatReadableDate(preferredDate || "")}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-[11px] tracking-[0.16em] uppercase text-[#70645A] shrink-0">
                  {lang === "bn" ? "সময়" : "Time"}
                </dt>
                <dd className="text-[#2F2A26] text-right tabular-nums">
                  {formatReadableTime(preferredTime || "")}
                </dd>
              </div>
              {preferredPlace?.trim() && (
                <div className="flex items-baseline justify-between gap-4">
                  <dt className="text-[11px] tracking-[0.16em] uppercase text-[#70645A] shrink-0">
                    {lang === "bn" ? "জায়গা" : "Place"}
                  </dt>
                  <dd className="text-[#2F2A26] text-right break-words max-w-[180px] sm:max-w-[220px]">
                    {preferredPlace.trim()}
                  </dd>
                </div>
              )}
            </>
          )}
        </dl>

        {note?.trim() && (
          <div className="mt-5 pt-4 border-t border-[#E5DEC9]">
            <p className="text-[11px] tracking-[0.16em] uppercase text-[#70645A] mb-1.5">
              Note
            </p>
            <p className="font-serif italic text-[16px] sm:text-[17px] leading-snug text-[#463F39] break-words">
              "{note.trim()}"
            </p>
          </div>
        )}
      </div>

      <div className="relative flex items-center h-6">
        <div
          aria-hidden="true"
          className="absolute -left-3 w-6 h-6 rounded-full bg-[#ECE4D6] border border-[#CFC3AF]"
        />
        <div
          aria-hidden="true"
          className="w-full border-t border-dashed border-[#CBBFA9] mx-5"
        />
        <div
          aria-hidden="true"
          className="absolute -right-3 w-6 h-6 rounded-full bg-[#ECE4D6] border border-[#CFC3AF]"
        />
      </div>

      <div className="relative z-10 px-6 sm:px-8 py-4 flex items-center justify-between gap-3">
        <span className="text-[11px] tracking-[0.2em] uppercase text-[#70645A]">
          {lang === "bn" ? matched.stubBn : matched.stubEn}
        </span>
        <span className="font-cursive text-2xl text-[#8C3A45] leading-none">
          {stamped
            ? lang === "bn"
              ? "সেভ হয়েছে"
              : "Saved with care"
            : lang === "bn"
              ? "কোনো তাড়া নেই"
              : "No rush"}
        </span>
      </div>

      {stamped && (
        <motion.div
          aria-hidden="true"
          initial={{ scale: 1.5, opacity: 0, rotate: -22 }}
          animate={{ scale: 1, opacity: 0.9, rotate: -12 }}
          transition={{ duration: 0.45, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="pointer-events-none absolute top-4 right-4 sm:top-5 sm:right-5 z-20 w-[62px] h-[62px] sm:w-[74px] sm:h-[74px] rounded-full border-2 border-[#8C3A45]/75 flex flex-col items-center justify-center text-[#8C3A45] bg-[#FCF9F2]/85"
        >
          <span className="w-[52px] h-[52px] sm:w-[62px] sm:h-[62px] rounded-full border border-[#8C3A45]/50 flex flex-col items-center justify-center">
            <span className="text-[8px] sm:text-[9px] tracking-[0.18em] uppercase font-semibold">
              2027
            </span>
            <span className="font-serif italic text-xs sm:text-sm font-semibold leading-tight">
              Sealed
            </span>
          </span>
        </motion.div>
      )}
    </div>
  );
};
