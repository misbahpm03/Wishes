import React, { Suspense, lazy, useState, useCallback, useEffect, useRef } from "react";
import { MotionConfig, AnimatePresence, motion } from "motion/react";
import { Loader2 } from "lucide-react";
import { AudioProvider, useAudio } from "./context/AudioContext";
import { ErrorBoundary } from "./components/keepsake/ErrorBoundary";
import { PaperBackdrop } from "./components/keepsake/PaperBackdrop";
import { StepHeader } from "./components/keepsake/StepHeader";
import { LandingView } from "./components/keepsake/LandingView";
import { DEMO_NOTE, STEPS, UI_COPY } from "./data/content";

const InvalidLinkView = lazy(() =>
  import("./components/keepsake/InvalidLinkView").then((m) => ({ default: m.InvalidLinkView })),
);
const CreatorStudio = lazy(() =>
  import("./components/keepsake/CreatorStudio").then((m) => ({ default: m.CreatorStudio })),
);
const SecretInboxView = lazy(() =>
  import("./components/keepsake/SecretInboxView").then((m) => ({ default: m.SecretInboxView })),
);
const MyNotesView = lazy(() =>
  import("./components/keepsake/MyNotesView").then((m) => ({ default: m.MyNotesView })),
);
const StepEnvelope = lazy(() =>
  import("./components/keepsake/StepEnvelope").then((m) => ({ default: m.StepEnvelope })),
);
const StepLetter = lazy(() =>
  import("./components/keepsake/StepLetter").then((m) => ({ default: m.StepLetter })),
);
const StepMoments = lazy(() =>
  import("./components/keepsake/StepMoments").then((m) => ({ default: m.StepMoments })),
);
const StepChoice = lazy(() =>
  import("./components/keepsake/StepChoice").then((m) => ({ default: m.StepChoice })),
);
const StepReply = lazy(() =>
  import("./components/keepsake/StepReply").then((m) => ({ default: m.StepReply })),
);
const StepSealed = lazy(() =>
  import("./components/keepsake/StepSealed").then((m) => ({ default: m.StepSealed })),
);

function ViewFallback() {
  return (
    <div className="flex-1 flex items-center justify-center py-20 px-4">
      <Loader2 className="w-5 h-5 animate-spin text-[#8C3A45]/80" aria-label="Loading" />
    </div>
  );
}
import { clearNoteHash } from "./lib/noteCodec";
import {
  buildInboxUrl,
  buildShareUrl,
  fetchNoteAudioFromCloud,
  fetchNoteFromCloud,
  fetchNotePhotosFromCloud,
  markNoteOpened,
  parseAppRoute,
} from "./lib/noteStore";
import type {
  AppLang,
  AppView,
  DateChoice,
  NotePayload,
  ReceiptRecord,
  StepId,
} from "./types";

function AppContent() {
  const { setCustomAudioSrc, playAudio, pauseAudio } = useAudio();
  const [view, setView] = useState<AppView>("landing");
  const [lang, setLang] = useState<AppLang>("bn");
  const [activeNote, setActiveNote] = useState<NotePayload>(DEMO_NOTE);
  const [isLiveCloudNote, setIsLiveCloudNote] = useState(false);
  const [cloudLoading, setCloudLoading] = useState(false);
  const [photosLoading, setPhotosLoading] = useState(false);
  const [activeInboxKey, setActiveInboxKey] = useState<string>("");
  const [activeInboxPrivateKey, setActiveInboxPrivateKey] = useState<
    string | undefined
  >(undefined);
  const fetchedPhotosNoteIdRef = useRef<string | null>(null);
  const fetchedAudioNoteIdRef = useRef<string | null>(null);

  const [currentStep, setCurrentStep] = useState<StepId>(0);
  const [maxUnlockedStep, setMaxUnlockedStep] = useState<StepId>(0);
  const [selectedChoice, setSelectedChoice] = useState<DateChoice | null>(null);
  const [receipt, setReceipt] = useState<ReceiptRecord | null>(null);

  // Sync <html lang> so literary Bangla fonts activate cleanly in CSS
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  // Parse URL hash routes: #open/<noteId>, #inbox/<inboxKey>, #my-notes, or legacy #note=
  useEffect(() => {
    let cancelled = false;

    const syncFromHash = async () => {
      const route = parseAppRoute(
        window.location.pathname,
        window.location.search,
        window.location.hash,
      );

      if (route.type === "none") {
        setCloudLoading(false);
        setView("landing");
        return;
      }

      if (route.type === "my-notes") {
        setCloudLoading(false);
        setView("my-notes");
        return;
      }

      if (route.type === "inbox") {
        setCloudLoading(false);
        setActiveInboxKey(route.inboxKey);
        setActiveInboxPrivateKey(route.privateKey);
        setView("inbox");
        return;
      }

      if (route.type === "invalid") {
        setCloudLoading(false);
        setView("invalid");
        return;
      }

      if (route.type === "open-legacy") {
        setCloudLoading(false);
        setActiveNote(route.payload);
        setLang(route.payload.lang);
        setIsLiveCloudNote(false);
        setCurrentStep(0);
        setMaxUnlockedStep(0);
        setSelectedChoice(null);
        setReceipt(null);
        setView("open");
        return;
      }

      if (route.type === "open-cloud") {
        setCloudLoading(true);
        setView("open");
        try {
          const loaded = await fetchNoteFromCloud(route.noteId);
          if (cancelled) return;
          if (!loaded) {
            setView("invalid");
            return;
          }
          setActiveNote(loaded);
          setLang(loaded.lang);
          setIsLiveCloudNote(true);
          setCurrentStep(0);
          setMaxUnlockedStep(0);
          setSelectedChoice(null);
          setReceipt(null);
          setView("open");
        } catch (err) {
          console.error("Failed loading cloud note:", err);
          if (!cancelled) setView("invalid");
        } finally {
          if (!cancelled) setCloudLoading(false);
        }
      }
    };

    void syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    window.addEventListener("popstate", syncFromHash);
    return () => {
      cancelled = true;
      window.removeEventListener("hashchange", syncFromHash);
      window.removeEventListener("popstate", syncFromHash);
    };
  }, []);

  // Load compressed custom photos once when Person B opens Chapter 03 (or earlier)
  useEffect(() => {
    if (
      view !== "open" ||
      !isLiveCloudNote ||
      !activeNote.noteId ||
      !activeNote.photoSlots?.length ||
      activeNote.cardImages?.some(Boolean) ||
      fetchedPhotosNoteIdRef.current === activeNote.noteId
    ) {
      return;
    }

    fetchedPhotosNoteIdRef.current = activeNote.noteId;
    const targetNoteId = activeNote.noteId;
    let cancelled = false;
    setPhotosLoading(true);
    void fetchNotePhotosFromCloud(targetNoteId, activeNote.photoSlots)
      .then((images) => {
        if (cancelled) return;
        setActiveNote((prev) =>
          prev.noteId === targetNoteId ? { ...prev, cardImages: images } : prev,
        );
      })
      .finally(() => {
        if (!cancelled) setPhotosLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [view, isLiveCloudNote, activeNote.noteId, activeNote.photoSlots, activeNote.cardImages]);

  // Load sender's custom uploaded song for recipient only, and silence audio outside open view
  useEffect(() => {
    if (view !== "open") {
      pauseAudio();
      setCustomAudioSrc(null);
      return;
    }

    if (activeNote.audioDataUrl) {
      setCustomAudioSrc(activeNote.audioDataUrl);
      return;
    }

    if (
      !isLiveCloudNote ||
      !activeNote.hasAudio ||
      !activeNote.noteId ||
      !activeNote.audioMime ||
      !activeNote.audioChunks
    ) {
      setCustomAudioSrc(null);
      return;
    }

    if (fetchedAudioNoteIdRef.current === activeNote.noteId) {
      return;
    }

    fetchedAudioNoteIdRef.current = activeNote.noteId;
    const targetNoteId = activeNote.noteId;
    let cancelled = false;

    void fetchNoteAudioFromCloud(
      targetNoteId,
      activeNote.audioMime,
      activeNote.audioChunks,
    ).then((dataUrl) => {
      if (cancelled || !dataUrl) return;
      setActiveNote((prev) =>
        prev.noteId === targetNoteId ? { ...prev, audioDataUrl: dataUrl } : prev,
      );
      setCustomAudioSrc(dataUrl);
    });

    return () => {
      cancelled = true;
    };
  }, [
    view,
    isLiveCloudNote,
    activeNote.noteId,
    activeNote.hasAudio,
    activeNote.audioMime,
    activeNote.audioChunks,
    activeNote.audioDataUrl,
    pauseAudio,
    setCustomAudioSrc,
  ]);

  const goToStep = useCallback((step: StepId) => {
    setCurrentStep(step);
    setMaxUnlockedStep((prev) => (step > prev ? step : prev));
    window.scrollTo(0, 0);
  }, []);

  const handleGoHome = useCallback(() => {
    clearNoteHash();
    setIsLiveCloudNote(false);
    setView("landing");
    window.scrollTo(0, 0);
  }, []);

  const handleOpenCreator = useCallback(() => {
    clearNoteHash();
    setIsLiveCloudNote(false);
    setView("create");
    window.scrollTo(0, 0);
  }, []);

  const handleOpenMyNotes = useCallback(() => {
    window.history.replaceState(null, "", "/#my-notes");
    setView("my-notes");
    window.scrollTo(0, 0);
  }, []);

  const handleOpenInbox = useCallback((inboxKey: string, privateKey?: string) => {
    window.history.replaceState(null, "", buildInboxUrl(inboxKey, privateKey));
    setActiveInboxKey(inboxKey);
    setActiveInboxPrivateKey(privateKey);
    setView("inbox");
    window.scrollTo(0, 0);
  }, []);

  const handleOpenNoteById = useCallback((noteId: string) => {
    const nextUrl = buildShareUrl(noteId);
    const parsed = new URL(nextUrl);
    window.history.pushState(
      null,
      "",
      `${parsed.pathname}${parsed.search}${parsed.hash}`,
    );
    window.dispatchEvent(new PopStateEvent("popstate"));
    window.scrollTo(0, 0);
  }, []);

  const handlePreviewNote = useCallback((payload: NotePayload) => {
    // Live preview from creator studio stays non-destructive (doesn't mark opened or lock inbox!)
    setActiveNote(payload);
    setLang(payload.lang);
    setIsLiveCloudNote(false);
    setCurrentStep(0);
    setMaxUnlockedStep(0);
    setSelectedChoice(null);
    setReceipt(null);
    setView("open");
    window.scrollTo(0, 0);
  }, []);

  const handleEnvelopeOpened = useCallback(() => {
    playAudio();
    if (isLiveCloudNote && activeNote.replyBoxId) {
      void markNoteOpened(activeNote.replyBoxId);
    }
    goToStep(1);
  }, [playAudio, isLiveCloudNote, activeNote.replyBoxId, goToStep]);

  const handleSubmitted = useCallback(
    (record: ReceiptRecord) => {
      setReceipt(record);
      setSelectedChoice(record.dateType);
      goToStep(5);
    },
    [goToStep],
  );

  const handleReplay = useCallback(() => {
    setReceipt(null);
    setSelectedChoice(null);
    setCurrentStep(0);
    setMaxUnlockedStep(0);
    window.scrollTo(0, 0);
  }, []);

  const copy = UI_COPY[lang];

  return (
    <div className="relative min-h-screen flex flex-col bg-[#ECE4D6] text-[#211D1A] overflow-x-hidden">
      <PaperBackdrop />

            <StepHeader
              view={view}
              lang={lang}
              onLangChange={setLang}
              onGoHome={handleGoHome}
              onOpenCreator={handleOpenCreator}
              onOpenMyNotes={handleOpenMyNotes}
              currentStep={currentStep}
              maxUnlockedStep={maxUnlockedStep}
              onSelectStep={goToStep}
              showAskStep={activeNote.ask}
            />

            <main className="relative z-10 flex-1 flex flex-col">
              <Suspense fallback={<ViewFallback />}>
                <AnimatePresence mode="wait">
                  {view === "landing" && (
                    <motion.div
                      key="view-landing"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.16 }}
                      className="flex-1 flex flex-col"
                    >
                      <LandingView
                        lang={lang}
                        onStartCreate={handleOpenCreator}
                        onPreviewSample={() =>
                          handlePreviewNote({
                            ...DEMO_NOTE,
                            lang,
                          })
                        }
                      />
                    </motion.div>
                  )}

                  {view === "invalid" && (
                    <motion.div
                      key="view-invalid"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.16 }}
                      className="flex-1 flex flex-col"
                    >
                      <InvalidLinkView
                        lang={lang}
                        onStartCreate={handleOpenCreator}
                        onPreviewSample={() =>
                          handlePreviewNote({ ...DEMO_NOTE, lang })
                        }
                      />
                    </motion.div>
                  )}

                  {view === "create" && (
                    <motion.div
                      key="view-create"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.16 }}
                      className="flex-1 flex flex-col"
                    >
                      <CreatorStudio
                        lang={lang}
                        onLangChange={setLang}
                        onPreviewNote={handlePreviewNote}
                        onOpenInbox={handleOpenInbox}
                        onBackHome={handleGoHome}
                      />
                    </motion.div>
                  )}

                  {view === "my-notes" && (
                    <motion.div
                      key="view-my-notes"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.16 }}
                      className="flex-1 flex flex-col"
                    >
                      <MyNotesView
                        lang={lang}
                        onOpenInbox={handleOpenInbox}
                        onCreateNew={handleOpenCreator}
                      />
                    </motion.div>
                  )}

                  {view === "inbox" && activeInboxKey && (
                    <motion.div
                      key={`view-inbox-${activeInboxKey}`}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.16 }}
                      className="flex-1 flex flex-col"
                    >
                      <SecretInboxView
                        inboxKey={activeInboxKey}
                        privateKey={activeInboxPrivateKey}
                        lang={lang}
                        onOpenNote={handleOpenNoteById}
                        onCreateNew={handleOpenCreator}
                        onOpenMyNotes={handleOpenMyNotes}
                      />
                    </motion.div>
                  )}

                  {view === "open" && cloudLoading && (
                    <motion.div
                      key="view-open-loading"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.14 }}
                      className="flex-1 flex items-center justify-center px-4 py-16"
                    >
                      <div className="cotton-sheet border border-[#D5C9B6] p-10 text-center max-w-sm w-full">
                        <Loader2 className="w-6 h-6 animate-spin text-[#8C3A45] mx-auto mb-3" />
                        <p className="font-serif text-xl text-[#211D1A]">
                          {lang === "bn"
                            ? "সিল করা খামটি আনা হচ্ছে..."
                            : "Retrieving your sealed envelope..."}
                        </p>
                      </div>
                    </motion.div>
                  )}

                  {view === "open" && !cloudLoading && (
                    <motion.div
                      key={`view-open-${currentStep}`}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                      className="flex-1 flex flex-col"
                    >
                    {currentStep === 0 && (
                      <StepEnvelope
                        payload={activeNote}
                        lang={lang}
                        onOpen={handleEnvelopeOpened}
                      />
                    )}
                    {currentStep === 1 && (
                      <StepLetter
                        payload={activeNote}
                        lang={lang}
                        onBack={() => goToStep(0)}
                        onNext={() => goToStep(2)}
                      />
                    )}
                    {currentStep === 2 && (
                      <StepMoments
                        payload={activeNote}
                        lang={lang}
                        photosLoading={photosLoading}
                        onBack={() => goToStep(1)}
                        onNext={() => goToStep(activeNote.ask ? 3 : 4)}
                        nextLabel={
                          activeNote.ask
                            ? copy.chooseAtmosphere
                            : lang === "bn"
                              ? "উত্তর পাঠাও"
                              : "Leave a Reply"
                        }
                      />
                    )}
                    {currentStep === 3 && activeNote.ask && (
                      <StepChoice
                        mode={activeNote.mode}
                        lang={lang}
                        customChoices={activeNote.customChoices}
                        selectedChoice={selectedChoice}
                        onSelect={(choice) => setSelectedChoice(choice)}
                        onBack={() => goToStep(2)}
                        onNext={() => goToStep(4)}
                      />
                    )}
                    {currentStep === 4 && (
                      <StepReply
                        payload={activeNote}
                        lang={lang}
                        isLiveCloudNote={isLiveCloudNote}
                        initialChoice={
                          activeNote.ask ? selectedChoice ?? "primary" : "note"
                        }
                        onChoiceChange={(choice) => setSelectedChoice(choice)}
                        onBack={() => goToStep(activeNote.ask ? 3 : 2)}
                        onSubmitted={handleSubmitted}
                      />
                    )}
                    {currentStep === 5 && receipt && (
                      <StepSealed
                        payload={activeNote}
                        lang={lang}
                        receipt={receipt}
                        onReplay={handleReplay}
                        onCreateOwn={handleOpenCreator}
                      />
                    )}
                  </motion.div>
                  )}
                </AnimatePresence>
              </Suspense>
            </main>

            <footer className="relative z-10 border-t border-[#DFD5C3]/80 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] px-5 sm:px-8">
              <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-[#70645A]">
                <span>{copy.footerLeft}</span>
                {view !== "open" && (
                  <button
                    type="button"
                    onClick={handleOpenCreator}
                    className="hover:text-[#8C3A45] transition-colors cursor-pointer"
                  >
                    {lang === "bn"
                      ? "বিনামূল্যে নিজের ২০২৭ চিঠি বানাও →"
                      : "Create your own 2027 note free →"}
                  </button>
                )}
              </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <AudioProvider>
          <AppContent />
        </AudioProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
