import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

const DEFAULT_AUDIO_URL =
  "https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3?filename=romantic-piano-112199.mp3";

interface AudioContextType {
  isPlaying: boolean;
  togglePlay: () => void;
  playAudio: () => void;
  pauseAudio: () => void;
  setCustomAudioSrc: (src: string | null) => void;
  hasCustomAudio: boolean;
  volume: number;
  setVolume: (vol: number) => void;
  isMuted: boolean;
  toggleMute: () => void;
  hasAudioSource: boolean;
}

const AudioContext = createContext<AudioContextType | undefined>(undefined);

export const AudioProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolumeState] = useState(0.45);
  const [isMuted, setIsMuted] = useState(false);
  const [hasAudioSource, setHasAudioSource] = useState(true);
  const [hasCustomAudio, setHasCustomAudio] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeSrcRef = useRef<string>(DEFAULT_AUDIO_URL);

  useEffect(() => {
    const audio = new Audio(DEFAULT_AUDIO_URL);
    audio.preload = "none";
    audio.loop = true;
    audio.volume = volume;
    audioRef.current = audio;

    audio.onerror = () => {
      setHasAudioSource(false);
    };
    audio.oncanplay = () => {
      setHasAudioSource(true);
    };

    return () => {
      audio.pause();
      audioRef.current = null;
    };
  }, []);

  const setCustomAudioSrc = useCallback((src: string | null) => {
    const nextSrc = src || DEFAULT_AUDIO_URL;
    setHasCustomAudio(Boolean(src));
    if (!audioRef.current) {
      activeSrcRef.current = nextSrc;
      return;
    }
    if (activeSrcRef.current === nextSrc) {
      return;
    }
    const audio = audioRef.current;
    audio.pause();
    audio.currentTime = 0;
    audio.src = nextSrc;
    activeSrcRef.current = nextSrc;
    setHasAudioSource(true);
    setIsPlaying(false);
  }, []);

  const playAudio = useCallback(() => {
    if (!audioRef.current) return;
    audioRef.current
      .play()
      .then(() => {
        setIsPlaying(true);
      })
      .catch(() => {
        setIsPlaying(false);
      });
  }, []);

  const pauseAudio = useCallback(() => {
    if (!audioRef.current) return;
    audioRef.current.pause();
    setIsPlaying(false);
  }, []);

  const togglePlay = useCallback(() => {
    if (!audioRef.current) return;

    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current
        .play()
        .then(() => {
          setIsPlaying(true);
        })
        .catch((err) => {
          console.warn("Audio playback prevented or failed:", err);
          setIsPlaying(false);
        });
    }
  }, [isPlaying]);

  const setVolume = useCallback(
    (val: number) => {
      setVolumeState(val);
      if (audioRef.current) {
        audioRef.current.volume = isMuted ? 0 : val;
      }
    },
    [isMuted],
  );

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      if (audioRef.current) {
        audioRef.current.volume = next ? 0 : volume;
      }
      return next;
    });
  }, [volume]);

  return (
    <AudioContext.Provider
      value={{
        isPlaying,
        togglePlay,
        playAudio,
        pauseAudio,
        setCustomAudioSrc,
        hasCustomAudio,
        volume,
        setVolume,
        isMuted,
        toggleMute,
        hasAudioSource,
      }}
    >
      {children}
    </AudioContext.Provider>
  );
};

export const useAudio = () => {
  const context = useContext(AudioContext);
  if (!context) {
    throw new Error("useAudio must be used within an AudioProvider");
  }
  return context;
};
