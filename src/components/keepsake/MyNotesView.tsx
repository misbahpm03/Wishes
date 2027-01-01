import React, { useState } from "react";
import { ArrowRight, Check, Copy, Feather, Inbox, Trash2 } from "lucide-react";
import {
  buildShareUrl,
  getSentNotesLocal,
  removeSentNoteLocal,
} from "../../lib/noteStore";
import { MODE_INFO } from "../../data/content";
import type { AppLang, SentNoteEntry } from "../../types";

interface MyNotesViewProps {
  lang: AppLang;
  onOpenInbox: (inboxKey: string, privateKey?: string) => void;
  onCreateNew: () => void;
}

export const MyNotesView: React.FC<MyNotesViewProps> = ({
  lang,
  onOpenInbox,
  onCreateNew,
}) => {
  const [entries, setEntries] = useState<SentNoteEntry[]>(() => getSentNotesLocal());
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyShare = async (noteId: string) => {
    try {
      await navigator.clipboard.writeText(buildShareUrl(noteId));
      setCopiedId(noteId);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setCopiedId(null);
    }
  };

  const handleRemove = (noteId: string) => {
    removeSentNoteLocal(noteId);
    setEntries((prev) => prev.filter((e) => e.noteId !== noteId));
  };

  return (
    <section className="min-h-[calc(100vh-5rem)] py-10 sm:py-14 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-[11px] tracking-[0.2em] uppercase text-[#70645A] mb-2">
              {lang === "bn" ? "এই ডিভাইসে সংরক্ষিত" : "Saved on this device"}
            </p>
            <h1 className="font-serif text-3xl sm:text-5xl font-medium text-[#211D1A]">
              {lang === "bn" ? "আমার পাঠানো চিঠিগুলো" : "My Sent Notes"}
            </h1>
          </div>

          <button
            type="button"
            onClick={onCreateNew}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#8C3A45] text-[#FCF9F2] text-sm font-medium hover:bg-[#732D37] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Feather className="w-4 h-4" strokeWidth={1.6} />
            <span>{lang === "bn" ? "নতুন চিঠি" : "New Note"}</span>
          </button>
        </div>

        {entries.length === 0 ? (
          <div className="cotton-sheet border border-[#D5C9B6] p-10 sm:p-12 text-center">
            <Inbox className="w-8 h-8 text-[#8C3A45]/70 mx-auto mb-4" strokeWidth={1.5} />
            <h2 className="font-serif text-2xl font-medium text-[#211D1A] mb-2">
              {lang === "bn"
                ? "এখনো কোনো চিঠি পাঠানো হয়নি"
                : "No keepsakes sent from this device yet"}
            </h2>
            <p className="text-sm text-[#564C44] max-w-md mx-auto leading-relaxed mb-7">
              {lang === "bn"
                ? "প্রিয় বন্ধু বা বিশেষ কারো জন্য একটি ২০২৭ চিঠি তৈরি করলে তার সিক্রেট ইনবক্স লিংক এখানে আপনা-আপনি সেভ থাকবে।"
                : "Every note you seal from this browser keeps its private Secret Inbox link saved right here so you can check opens and replies anytime."}
            </p>
            <button
              type="button"
              onClick={onCreateNew}
              className="inline-flex items-center gap-2 px-7 py-3 bg-[#8C3A45] text-[#FCF9F2] text-sm font-medium hover:bg-[#732D37] transition-colors cursor-pointer"
            >
              <span>{lang === "bn" ? "প্রথম চিঠিটি বানাও" : "Craft Your First Note"}</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.7} />
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {entries.map((entry) => {
              const info = MODE_INFO[entry.mode];
              const dateLabel = new Date(entry.createdAtMs).toLocaleDateString(
                lang === "bn" ? "bn-BD" : "en-US",
                { month: "short", day: "numeric", year: "numeric" },
              );
              return (
                <div
                  key={entry.noteId}
                  className="cotton-sheet border border-[#D5C9B6] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-[11px] text-[#70645A] mb-1">
                      {lang === "bn" ? info.titleBn : info.titleEn} ·{" "}
                      {entry.isAnonymous
                        ? lang === "bn"
                          ? "গোপন প্রেরক"
                          : "Anonymous"
                        : lang === "bn"
                          ? "নামসহ"
                          : "Named"}{" "}
                      · <span className="tabular-nums">{dateLabel}</span>
                    </p>
                    <h2 className="font-serif text-2xl font-medium text-[#211D1A] truncate">
                      {entry.recipientName}
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleCopyShare(entry.noteId)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#CFC2AC] bg-[#FBF9F4] text-xs font-medium text-[#211D1A] hover:border-[#8C3A45] hover:text-[#8C3A45] transition-colors cursor-pointer"
                    >
                      {copiedId === entry.noteId ? (
                        <Check className="w-3.5 h-3.5 text-[#8C3A45]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {copiedId === entry.noteId
                          ? lang === "bn"
                            ? "কপি হয়েছে"
                            : "Copied"
                          : lang === "bn"
                            ? "প্রাপকের লিংক"
                            : "Share Link"}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenInbox(entry.inboxKey, entry.privateKey)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#8C3A45] text-[#FCF9F2] text-xs font-medium hover:bg-[#732D37] transition-colors cursor-pointer"
                    >
                      <Inbox className="w-3.5 h-3.5" />
                      <span>{lang === "bn" ? "ইনবক্স দেখো" : "Open Inbox"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRemove(entry.noteId)}
                      aria-label={lang === "bn" ? "তালিকা থেকে সরাও" : "Remove from list"}
                      className="p-2 text-[#8C7F72] hover:text-[#8C3A45] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" strokeWidth={1.6} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
