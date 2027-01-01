import React from "react";
import { ArrowRight } from "lucide-react";
import { BrassPaperclip } from "./CraftDetails";
import type { AppLang } from "../../types";

interface InvalidLinkViewProps {
  lang: AppLang;
  onStartCreate: () => void;
  onPreviewSample: () => void;
}

export const InvalidLinkView: React.FC<InvalidLinkViewProps> = ({
  lang,
  onStartCreate,
  onPreviewSample,
}) => {
  return (
    <section className="min-h-[calc(100vh-5rem)] flex items-center justify-center py-12 px-4 sm:px-6">
      <div className="relative w-full max-w-md mx-auto">
        <div
          aria-hidden="true"
          className="washi-tape washi-rose absolute -top-3 left-10 w-20 h-5 -rotate-[6deg] z-20"
        />
        <BrassPaperclip className="hidden sm:block absolute -top-6 right-7 w-7 h-16 rotate-[5deg] z-20" />

        <div className="cotton-sheet border border-[#D5C9B6] p-8 sm:p-10 text-center">
          <p className="text-[11px] tracking-[0.22em] uppercase text-[#70645A] mb-3">
            {lang === "bn" ? "লিংকে সমস্যা" : "Incomplete Link"}
          </p>
          <h1 className="font-serif text-3xl font-medium text-[#211D1A] mb-3">
            {lang === "bn"
              ? "এই চিঠিটি পুরো লোড হয়নি"
              : "This note appears incomplete"}
          </h1>
          <p className="text-sm leading-relaxed text-[#564C44] mb-7">
            {lang === "bn"
              ? "মেসেঞ্জার বা হোয়াটসঅ্যাপে ফরোয়ার্ড করার সময় লিংকের কিছু অংশ কেটে গেছে। যিনি পাঠিয়েছেন তাকে আবার লিংকটি পাঠাতে বলো, অথবা নিজেই নতুন একটি ২০২৭ চিঠি বানাও।"
              : "Part of the link may have been trimmed when forwarded. Ask the sender to resend it, preview a sample, or create your own 2027 note."}
          </p>

          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onStartCreate}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#8C3A45] text-[#FCF9F2] text-sm font-medium hover:bg-[#732D37] transition-colors cursor-pointer min-h-[44px]"
            >
              <span>{lang === "bn" ? "নতুন ২০২৭ চিঠি বানাও" : "Create Your 2027 Note"}</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.7} />
            </button>
            <button
              type="button"
              onClick={onPreviewSample}
              className="w-full px-6 py-3 border border-[#CFC2AC] bg-[#FCF9F2] text-[#211D1A] text-sm font-medium hover:border-[#8C3A45]/60 hover:text-[#8C3A45] transition-colors cursor-pointer min-h-[44px]"
            >
              {lang === "bn" ? "নমুনা চিঠি দেখো" : "Open Sample Note"}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
