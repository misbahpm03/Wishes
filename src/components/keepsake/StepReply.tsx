import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { ArrowLeft, Send, Loader2 } from "lucide-react";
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

  const onSubmit = async (data: RSVPFormData) => {
    setSubmitError(null);
    try {
      let deliveredVia: "cloud" | "local" = "local";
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
          : "Your reply could not be sent right now. Please try again in a moment.",
      );
    }
  };

  return (
    <section
      aria-labelledby="reply-heading"
      className="min-h-[calc(100vh-5rem)] flex flex-col items-center justify-center py-10 px-4 sm:px-6"
    >
      <div className="w-full max-w-xl mx-auto">
        <div className="text-center mb-10">
          <h1
            id="reply-heading"
            className="font-serif text-3xl sm:text-5xl font-medium text-[#211D1A] text-balance mb-3"
          >
            {copy.replyHeading}
          </h1>
          <p className="text-[15px] text-[#564C44]">{copy.replySub}</p>
        </div>

        <div className="relative">
          <div
            aria-hidden="true"
            className="hidden sm:block absolute -inset-2.5 bg-[#ECE2D0] border border-[#D4C7B2] torn-sheet rotate-[1.1deg]"
          />
          <div
            aria-hidden="true"
            className="washi-tape washi-sage absolute -top-3 left-8 w-20 h-5 -rotate-[5deg] z-20"
          />
          <BrassPaperclip className="hidden sm:block absolute -top-6 right-7 w-7 h-16 rotate-[5deg] z-20" />

          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="relative cotton-sheet border border-[#D5C9B6] p-6 sm:p-10 space-y-6"
          >
            {payload.ask && (
              <div>
                <span className="block text-[11px] font-semibold tracking-[0.16em] uppercase text-[#564C44] mb-2.5">
                  {lang === "bn" ? "তোমার পছন্দ" : "Your Choice"}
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
                className="block text-[11px] font-semibold tracking-[0.16em] uppercase text-[#564C44] mb-2"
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
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="reply-date"
                      className="block text-[11px] font-semibold tracking-[0.16em] uppercase text-[#564C44] mb-2"
                    >
                      {lang === "bn" ? "সুবিধামতো দিন" : "Preferred Day"}{" "}
                      <span className="font-normal lowercase text-[#8C7F73]">
                        {lang === "bn" ? "(ঐচ্ছিক)" : "(optional)"}
                      </span>
                    </label>
                    <input
                      id="reply-date"
                      type="date"
                      {...register("preferredDate")}
                      className="w-full px-4 py-3 bg-[#FBF9F4] border border-[#D4C9B6] text-[15px] text-[#211D1A] focus:border-[#8C3A45] focus:outline-none transition-colors"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="reply-time"
                      className="block text-[11px] font-semibold tracking-[0.16em] uppercase text-[#564C44] mb-2"
                    >
                      {lang === "bn" ? "সময়" : "Preferred Time"}{" "}
                      <span className="font-normal lowercase text-[#8C7F73]">
                        {lang === "bn" ? "(ঐচ্ছিক)" : "(optional)"}
                      </span>
                    </label>
                    <input
                      id="reply-time"
                      type="time"
                      {...register("preferredTime")}
                      className="w-full px-4 py-3 bg-[#FBF9F4] border border-[#D4C9B6] text-[15px] text-[#211D1A] focus:border-[#8C3A45] focus:outline-none transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reply-place"
                    className="block text-[11px] font-semibold tracking-[0.16em] uppercase text-[#564C44] mb-2"
                  >
                    {lang === "bn" ? "প্রিয় জায়গা" : "Favorite Spot"}{" "}
                    <span className="font-normal lowercase text-[#8C7F73]">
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
                className="block text-[11px] font-semibold tracking-[0.16em] uppercase text-[#564C44] mb-2"
              >
                {dateType === "note"
                  ? lang === "bn"
                    ? "তোমার বার্তা"
                    : "Your Message"
                  : lang === "bn"
                    ? "ছোট কিছু কথা"
                    : "A Short Note"}{" "}
                {dateType !== "note" && (
                  <span className="font-normal lowercase text-[#8C7F73]">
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
                        ? "ছোট্ট একটি বার্তা লিখে দাও।"
                        : "Please write a short message first.",
                })}
                className="w-full px-4 py-3 bg-[#FBF9F4] border border-[#D4C9B6] font-serif text-[18px] text-[#211D1A] placeholder:text-[#9A9087] placeholder:font-sans placeholder:text-sm focus:border-[#8C3A45] focus:outline-none transition-colors resize-none leading-relaxed"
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
                    <span>{lang === "bn" ? "পাঠানো হচ্ছে..." : "Sending..."}</span>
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
