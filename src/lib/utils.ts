import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatReadableDate(dateString: string): string {
  if (!dateString) return "To be chosen";
  const parsed = new Date(`${dateString}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateString;
  return parsed.toLocaleDateString("en-US", {
    weekday: "short",
    month: "long",
    day: "numeric",
  });
}

export function formatReadableTime(timeString: string): string {
  if (!timeString) return "Whenever suits";
  const [hourStr, minStr] = timeString.split(":");
  const hour = Number(hourStr);
  const minute = Number(minStr);
  if (Number.isNaN(hour) || Number.isNaN(minute)) return timeString;
  const suffix = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 || 12;
  return `${displayHour}:${String(minute).padStart(2, "0")} ${suffix}`;
}

export function triggerKeepsakeConfetti() {
  const prefersReduced =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  if (prefersReduced) return;

  const colors = ["#8C3A45", "#B36A73", "#9E7D4B", "#D8C39E", "#EFE9DE"];

  void import("canvas-confetti").then(({ default: confetti }) => {
    confetti({
      particleCount: 40,
      spread: 68,
      startVelocity: 32,
      origin: { y: 0.62 },
      colors,
      scalar: 0.9,
      ticks: 160,
    });

    window.setTimeout(() => {
      confetti({
        particleCount: 22,
        angle: 60,
        spread: 52,
        origin: { x: 0.15, y: 0.68 },
        colors,
        scalar: 0.8,
        ticks: 140,
      });
      confetti({
        particleCount: 22,
        angle: 120,
        spread: 52,
        origin: { x: 0.85, y: 0.68 },
        colors,
        scalar: 0.8,
        ticks: 140,
      });
    }, 200);
  });
}
