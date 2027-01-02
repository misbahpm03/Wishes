import React from "react";
import { motion } from "motion/react";
import { ArrowRight, Feather } from "lucide-react";
import { POSTAGE_STAMP_IMAGE, UI_COPY } from "../../data/content";
import type { AppLang } from "../../types";

interface LandingViewProps {
  lang: AppLang;
  onStartCreate: () => void;
  onPreviewSample: () => void;
}

export const LandingView: React.FC<LandingViewProps> = ({
  lang,
  onStartCreate,
  onPreviewSample,
}) => {
  const copy = UI_COPY[lang];

  return (
    <section className="min-h-[calc(100vh-4.5rem)] flex items-center justify-center py-10 sm:py-16 px-4 sm:px-8">
      <div className="w-full max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
        {/* Left: Editorial Headline & Primary Actions */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-6 text-center lg:text-left"
        >
          <p className="text-[12px] tracking-[0.22em] uppercase text-[#70645A] mb-4">
            {copy.landingKicker}
          </p>

          <h1 className="font-serif text-4xl sm:text-5xl lg:text-[56px] font-medium leading-[1.08] tracking-tight text-[#211D1A] text-balance mb-6">
            {copy.landingTitle}
          </h1>

          <p className="text-[15px] sm:text-[16px] leading-[1.7] text-[#564C44] max-w-lg mx-auto lg:mx-0 mb-8">
            {copy.landingSub}
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 mb-6">
            <button
              type="button"
              onClick={onStartCreate}
              className="group w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 bg-[#8C3A45] text-[#FCF9F2] text-sm font-medium tracking-wide hover:bg-[#732D37] transition-colors cursor-pointer min-h-[48px] shadow-[0_12px_26px_-12px_rgba(140,58,69,0.6)] whitespace-nowrap"
            >
              <Feather className="w-4 h-4" strokeWidth={1.7} />
              <span>{copy.landingCtaPrimary}</span>
              <ArrowRight
                className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1"
                strokeWidth={1.7}
              />
            </button>

            <button
              type="button"
              onClick={onPreviewSample}
              className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3.5 border border-[#CFC2AC] bg-[#FCF9F2]/85 text-[#211D1A] text-sm font-medium hover:border-[#8C3A45]/60 hover:text-[#8C3A45] transition-colors cursor-pointer min-h-[48px] whitespace-nowrap"
            >
              {copy.landingCtaSecondary}
            </button>
          </div>

          <p className="text-xs text-[#70645A]">
            {copy.landingMeta}
          </p>
        </motion.div>

        {/* Right: Tactile Sample Sealed Envelope Preview */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.38, delay: 0.04, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-6 flex justify-center w-full"
        >
          <button
            type="button"
            onClick={onPreviewSample}
            aria-label="Open sample 2027 envelope"
            className="relative w-full max-w-[430px] sm:rotate-[1.5deg] group cursor-pointer focus-visible:outline-2 focus-visible:outline-[#8C3A45] focus-visible:outline-offset-8"
          >
            {/* Layered torn backing sheet */}
            <div
              aria-hidden="true"
              className="hidden sm:block absolute -inset-4 bg-[#F3ECE0] border border-[#D4C7B3] torn-sheet -rotate-[3.2deg] shadow-[0_14px_30px_-16px_rgba(48,36,24,0.28)]"
            />
            <div
              aria-hidden="true"
              className="washi-tape washi-cream absolute -top-3 left-3 sm:-top-5 sm:left-4 w-16 sm:w-20 h-4 sm:h-6 -rotate-[12deg] z-30"
            />
            <div
              aria-hidden="true"
              className="washi-tape washi-sage absolute -bottom-3 right-3 sm:-bottom-4 sm:right-5 w-14 sm:w-16 h-4 sm:h-5 rotate-[9deg] z-30"
            />

            <div className="relative aspect-[1.52/1] w-full envelope-linen border border-[#CFC2AC] shadow-[0_24px_54px_-20px_rgba(52,39,28,0.34)] transition-transform duration-300 group-hover:-translate-y-1">
              <svg
                aria-hidden="true"
                viewBox="0 0 460 302"
                preserveAspectRatio="none"
                className="absolute inset-0 w-full h-full pointer-events-none"
              >
                <polygon points="0,0 230,168 0,302" fill="#EAE1D1" stroke="#D4C9B6" strokeWidth="1" />
                <polygon points="460,0 230,168 460,302" fill="#E6DCCB" stroke="#D4C9B6" strokeWidth="1" />
                <polygon points="0,302 230,148 460,302" fill="#F2EBDE" stroke="#CFC3AE" strokeWidth="1" />
                <polygon points="0,0 460,0 230,170" fill="#F4EEE3" stroke="#CFC3AE" strokeWidth="1" />
                <rect x="14" y="14" width="432" height="274" fill="none" stroke="rgba(158, 125, 75, 0.25)" strokeWidth="1" />
              </svg>

              {/* Postage stamp */}
              <div
                aria-hidden="true"
                className="hidden sm:block absolute top-4 right-5 postage-frame w-11 h-13 overflow-hidden rotate-[2deg]"
              >
                <img
                  src={POSTAGE_STAMP_IMAGE}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Wax seal */}
              <div
                aria-hidden="true"
                className="absolute left-1/2 top-[42%] sm:top-[47%] -translate-x-1/2 -translate-y-1/2 z-20"
              >
                <div className="wax-seal w-12 h-12 sm:w-16 sm:h-16 rounded-full flex items-center justify-center transition-transform duration-300 group-hover:scale-105">
                  <div className="wax-seal-ring w-9 h-9 sm:w-12 sm:h-12 rounded-full border border-[#F5D6DA]/30 flex items-center justify-center">
                    <span className="font-cursive text-lg sm:text-2xl text-[#F8E9E4] leading-none pt-0.5 sm:pt-1">
                      27
                    </span>
                  </div>
                </div>
              </div>

              {/* Sample address */}
              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-3.5 sm:bottom-6 flex flex-col items-center px-4 pointer-events-none"
              >
                <span className="text-[9px] sm:text-[10px] tracking-[0.24em] uppercase text-[#70645A] mb-0.5 sm:mb-1">
                  {copy.preparedFor}
                </span>
                <span className="font-cursive text-2xl sm:text-4xl text-[#211D1A] leading-tight max-w-full truncate">
                  {lang === "bn" ? "প্রিয় মানুষ" : "Someone Special"}
                </span>
              </div>
            </div>
          </button>
        </motion.div>
      </div>
    </section>
  );
};
