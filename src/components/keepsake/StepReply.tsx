import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import emailjs from "@emailjs/browser";
import { ArrowLeft, Send, Loader2 } from "lucide-react";
import { InvitationTicket } from "./InvitationTicket";
import { BrassPaperclip } from "./CraftDetails";
import { MODE_CHOICES, UI_COPY } from "../../data/content";
import { submitNoteReply } from "../../lib/noteStore";
import { cn } from "../../lib/utils";
import type {
  AppLang,
  DateChoice,
  NotePayload,
  ReceiptRecord,
  RSVPFormData,
} from "../../types";

interface StepReplyProps {
  payload: NotePayload;
  lang: AppLang;
  isLiveCloudNote?: boolean;
  initialChoice: DateChoice;
  onChoiceChange: (choice: DateChoice) => void;
  onBack: () => void;
  onSubmitted: (record: ReceiptRecord) => void;
}

export const StepReply: React.FC<StepReplyProps> = ({
  payload,
  lang,
  isLiveCloudNote = false,
  initialChoice,
  onChoiceChange,
  onBack,
  onSubmitted,
}) => {
  const copy = UI_COPY[lang];
  const baseChoices = MODE_CHOICES[payload.mode];
  const choices = baseChoices.map((base) => {
    const override = payload.customChoices?.find((c) => c.id === base.id);
    if (!override) return base;
    return {
      ...base,
      titleEn: override.title || base.titleEn,
      titleBn: override.title || base.titleBn,
      tabEn: override.tabLabel || override.title || base.tabEn,
      tabBn: override.tabLabel || override.title || base.tabBn,
    };
  });
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<RSVPFormData>({
    defaultValues: {
      fullName: payload.to,
      dateType: payload.ask ? initialChoice : "note",
      preferredDate: "",
      preferredTime: "",
      preferredPlace: "",
      message: "",
    },
  });

  useEffect(() => {
    setValue("dateType", payload.ask ? initialChoice : "note");
  }, [initialChoice, payload.ask, setValue]);

  const dateType = watch("dateType");
  const fullName = watch("fullName");
  const preferredDate = watch("preferredDate");
  const preferredTime = watch("preferredTime");
  const preferredPlace = watch("preferredPlace");
  const message = watch("message");

  const onSubmit = async (data: RSVPFormData) => {
    setSubmitError(null);
    try {
      const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID;
      const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
      const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;

      let deliveredVia: "cloud" | "emailjs" | "local" = "local";
      const selectedChoiceObj =
        choices.find((c) => c.id === data.dateType) ?? choices[0];
      const choiceTitle =
        lang === "bn" ? selectedChoiceObj.titleBn : selectedChoiceObj.titleEn;

      if (isLiveCloudNote && payload.replyBoxId && payload.noteId) {
        if (!payload.replyPublicKey) {
          throw new Error("Encryption key missing for this note.");
        }
        await submitNoteReply(
          payload.replyBoxId,
          payload.noteId,
          payload.replyPublicKey,
          {
            choiceId: data.dateType,
            choiceTitle,
            guestName: data.fullName,
            preferredDate: data.preferredDate || "",
            preferredTime: data.preferredTime || "",
            preferredPlace: data.preferredPlace || "",
            message: data.message || "",
          },
        );
        deliveredVia = "cloud";
      } else if (serviceId && templateId && publicKey) {
        await emailjs.send(
          serviceId,
          templateId,
          {
            from_name: data.fullName,
            date_type: choiceTitle,
            preferred_date: data.preferredDate || "Not specified",
            preferred_time: data.preferredTime || "Not specified",
            preferred_place: data.preferredPlace || "Open to suggestions",
            message: data.message || "No extra note added",
          },
          publicKey,
        );
        deliveredVia = "emailjs";
      } else {
        await new Promise((resolve) => window.setTimeout(resolve, 450));
      }

      onSubmitted({
        ...data,
        submittedAt: new Date().toLocaleString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
          hour: "numeric",
          minute: "2-digit",
        }),
        deliveredVia,
      });
    } catch (error) {
      console.error("Failed to send reply:", error);
      setSubmitError(
        lang === "bn"
          ? "এখন পাঠানো যাচ্ছে না, একটু পর আবার চেষ্টা করো।"
          : "Your note could not be sent right now. Please try again in a moment.",
      );
    }
  };

  return (
    <section
      aria-labelledby="reply-heading"
      className="min-h-[calc(100vh-5rem)] flex flex-col items-center justify-center py-10 px-4 sm:px-6"
    >
      <div className="w-full max-w-5xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-[12px] tracking-[0.2em] uppercase text-[#70645A] mb-3">
            {lang === "bn" ? "অধ্যায় ০৫ · উত্তর পাঠাও" : "Chapter 05 · Send a Reply"}
          </p>
          <h1
            id="reply-heading"
            className="font-serif text-3xl sm:text-5xl font-medium text-[#211D1A] text-balance mb-3"
          >
            {copy.replyHeading}
          </h1>
          <p className="text-[15px] text-[#564C44]">{copy.replySub}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          <div className="lg:col-span-5 lg:sticky lg:top-24 relative">
            <div
              aria-hidden="true"
              className="hidden sm:block absolute -inset-2 bg-[#ECE2D0] border border-[#D4C7B2] torn-sheet -rotate-[2deg] shadow-sm"
            />
            <div
              aria-hidden="true"
              className="washi-tape washi-cream absolute -top-3 left-8 w-16 h-5 -rotate-[7deg] z-30"
            />
            <BrassPaperclip className="hidden sm:block absolute -top-6 right-6 w-7 h-16 rotate-[5deg] z-30" />

            <InvitationTicket
              mode={payload.mode}
              lang={lang}
              customChoices={payload.customChoices}
              choice={dateType}
              guestName={fullName}
              preferredDate={preferredDate}
              preferredTime={preferredTime}
              preferredPlace={preferredPlace}
              note={message}
            />
            <p className="relative z-10 mt-4 text-center text-xs text-[#70645A]">
              {isLiveCloudNote
                ? lang === "bn"
                  ? "লাইভ প্রিভিউ · সিল করলেই উত্তরটি প্রেরকের ইনবক্সে পৌঁছে যাবে"
                  : "Live preview · Sealing sends your reply straight to the sender's private inbox"
                : lang === "bn"
                  ? "লাইভ প্রিভিউ · সিল করার পর মেসেঞ্জার বা হোয়াটসঅ্যাপে কপি করতে পারবে"
                  : "Live preview · Copy your reply to send back on Messenger or WhatsApp"}
            </p>
          </div>

          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="relative lg:col-span-7 cotton-sheet border border-[#D5C9B6] p-6 sm:p-10 space-y-6"
          >
            <div
              aria-hidden="true"
              className="washi-tape washi-sage absolute -top-3 right-10 w-20 h-5 rotate-[5deg] z-20"
            />

            {payload.ask && (
              <div>
                <span className="block text-[11px] font-semibold tracking-[0.18em] uppercase text-[#564C44] mb-2.5">
                  {lang === "bn" ? "পছন্দ" : "Preference"}
                </span>
                <div
                  role="group"
                  aria-label="Choose preference"
                  className="grid grid-cols-3 gap-1.5 p-1 bg-[#EFE9DE] border border-[#DDD5C7]"
                >
                  {choices.map((tab) => {
                    const active = dateType === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setValue("dateType", tab.id);
                          onChoiceChange(tab.id);
                        }}
                        className={cn(
                          "min-h-[42px] py-2 px-1.5 sm:px-2 text-[12px] sm:text-[13px] font-medium leading-tight text-center break-words transition-colors cursor-pointer flex items-center justify-center min-w-0",
                          active
                            ? "bg-[#FCF9F2] text-[#8C3A45] shadow-xs border border-[#DDD5C7]"
                            : "text-[#564C44] hover:text-[#211D1A] border border-transparent",
                        )}
                      >
                        {lang === "bn" ? tab.tabBn : tab.tabEn}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="reply-name"
                className="block text-[11px] font-semibold tracking-[0.18em] uppercase text-[#564C44] mb-2"
              >
                {lang === "bn" ? "তোমার নাম" : "Your Name"}
              </label>
              <input
                id="reply-name"
                type="text"
                maxLength={40}
                autoComplete="name"
                placeholder={lang === "bn" ? "তোমার নাম কী?" : "What should I call you?"}
                {...register("fullName", {
                  required: lang === "bn" ? "নাম লিখে দাও।" : "Please add your name.",
                })}
                className="w-full px-4 py-3 bg-[#FBF9F4] border border-[#D4C9B6] text-[15px] text-[#211D1A] placeholder:text-[#9A9087] focus:border-[#8C3A45] focus:outline-none transition-colors"
              />
              {errors.fullName && (
                <p role="alert" className="mt-1.5 text-xs font-medium text-[#8C3A45]">
                  {errors.fullName.message}
                </p>
              )}
            </div>

            {dateType !== "note" && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="reply-date"
                      className="block text-[11px] font-semibold tracking-[0.18em] uppercase text-[#564C44] mb-2"
                    >
                      {lang === "bn" ? "তারিখ" : "Preferred Day"}
                    </label>
                    <input
                      id="reply-date"
                      type="date"
                      {...register("preferredDate", {
                        validate: (val) =>
                          Boolean(val)
                            ? true
                            : lang === "bn"
                              ? "একটি দিন বাছাই করো।"
                              : "Please pick a day that works.",
                      })}
                      className="w-full px-4 py-3 bg-[#FBF9F4] border border-[#D4C9B6] text-[15px] text-[#211D1A] focus:border-[#8C3A45] focus:outline-none transition-colors"
                    />
                    {errors.preferredDate && (
                      <p role="alert" className="mt-1.5 text-xs font-medium text-[#8C3A45]">
                        {errors.preferredDate.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="reply-time"
                      className="block text-[11px] font-semibold tracking-[0.18em] uppercase text-[#564C44] mb-2"
                    >
                      {lang === "bn" ? "সময়" : "Preferred Time"}
                    </label>
                    <input
                      id="reply-time"
                      type="time"
                      {...register("preferredTime", {
                        validate: (val) =>
                          Boolean(val)
                            ? true
                            : lang === "bn"
                              ? "একটি সময় দাও।"
                              : "Please suggest a comfortable time.",
                      })}
                      className="w-full px-4 py-3 bg-[#FBF9F4] border border-[#D4C9B6] text-[15px] text-[#211D1A] focus:border-[#8C3A45] focus:outline-none transition-colors"
                    />
                    {errors.preferredTime && (
                      <p role="alert" className="mt-1.5 text-xs font-medium text-[#8C3A45]">
                        {errors.preferredTime.message}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reply-place"
                    className="block text-[11px] font-semibold tracking-[0.18em] uppercase text-[#564C44] mb-2"
                  >
                    {lang === "bn" ? "প্রিয় জায়গা" : "A Favorite Spot"}{" "}
                    <span className="font-normal lowercase text-[#70645A]">
                      {lang === "bn" ? "(ঐচ্ছিক)" : "(optional)"}
                    </span>
                  </label>
                  <input
                    id="reply-place"
                    type="text"
                    maxLength={100}
                    placeholder={
                      lang === "bn"
                        ? "প্রিয় কোনো ক্যাফে বা জায়গা?"
                        : "Any quiet café or spot you like?"
                    }
                    {...register("preferredPlace")}
                    className="w-full px-4 py-3 bg-[#FBF9F4] border border-[#D4C9B6] text-[15px] text-[#211D1A] placeholder:text-[#9A9087] focus:border-[#8C3A45] focus:outline-none transition-colors"
                  />
                </div>
              </>
            )}

            <div>
              <label
                htmlFor="reply-message"
                className="block text-[11px] font-semibold tracking-[0.18em] uppercase text-[#564C44] mb-2"
              >
                {dateType === "note"
                  ? lang === "bn"
                    ? "তোমার ছোট উত্তর"
                    : "Your Note"
                  : lang === "bn"
                    ? "ছোট নোট"
                    : "A Short Note"}{" "}
                {dateType !== "note" && (
                  <span className="font-normal lowercase text-[#70645A]">
                    {lang === "bn" ? "(ঐচ্ছিক)" : "(optional)"}
                  </span>
                )}
              </label>
              <textarea
                id="reply-message"
                rows={4}
                maxLength={500}
                placeholder={
                  lang === "bn"
                    ? "যা বলতে ইচ্ছে করে লিখে দাও..."
                    : "Write whatever feels comfortable..."
                }
                {...register("message", {
                  validate: (val) =>
                    dateType !== "note" || Boolean(val?.trim())
                      ? true
                      : lang === "bn"
                        ? "একটি ছোট নোট লিখে দাও।"
                        : "Please add a short note before sealing.",
                })}
                className="w-full px-4 py-3 bg-[#FBF9F4] border border-[#D4C9B6] text-[15px] text-[#211D1A] placeholder:text-[#9A9087] focus:border-[#8C3A45] focus:outline-none transition-colors resize-none leading-relaxed"
              />
              {errors.message && (
                <p role="alert" className="mt-1.5 text-xs font-medium text-[#8C3A45]">
                  {errors.message.message}
                </p>
              )}
            </div>

            {submitError && (
              <p
                role="alert"
                className="px-4 py-3 border border-[#8C3A45]/35 bg-[#8C3A45]/8 text-sm text-[#732D37]"
              >
                {submitError}
              </p>
            )}

            <div className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-[#E5DEC9]">
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-2 py-2.5 text-sm font-medium text-[#564C44] hover:text-[#211D1A] transition-colors cursor-pointer min-h-[44px]"
              >
                <ArrowLeft className="w-4 h-4" strokeWidth={1.6} />
                <span>{copy.back}</span>
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center justify-center gap-2.5 px-8 py-3.5 bg-[#8C3A45] text-[#FCF9F2] text-sm font-medium tracking-wide hover:bg-[#732D37] transition-colors cursor-pointer disabled:opacity-70 min-h-[46px] shadow-[0_10px_24px_-12px_rgba(140,58,69,0.55)]"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{lang === "bn" ? "সিল হচ্ছে..." : "Sealing reply..."}</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" strokeWidth={1.6} />
                    <span>{copy.sealReply}</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
};
