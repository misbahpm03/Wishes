import React, { useMemo } from "react";
import { motion } from "motion/react";
import artisanLinenCanvasImg from "../../assets/images/artisan_linen_canvas_1798781976096.jpg";
import watercolorCornerImg from "../../assets/images/watercolor_corner_left_1798781975351.jpg";
import driedRoseEphemeraImg from "../../assets/images/dried_rose_ephemera_1798781976288.jpg";

interface Mote {
  id: number;
  left: string;
  top: string;
  size: number;
  driftX: number;
  driftY: number;
  duration: number;
  delay: number;
  opacity: number;
  warm: boolean;
}

export const PaperBackdrop: React.FC = () => {
  const motes = useMemo<Mote[]>(() => {
    return Array.from({ length: 24 }, (_, i) => {
      const s = (i * 9301 + 49297) % 233280;
      const r1 = s / 233280;
      const r2 = ((s * 3 + 17) % 233280) / 233280;
      const r3 = ((s * 7 + 53) % 233280) / 233280;
      return {
        id: i,
        left: `${(r1 * 90 + 5).toFixed(2)}%`,
        top: `${(r2 * 86 + 7).toFixed(2)}%`,
        size: 1.8 + (i % 3) * 1.15,
        driftX: (r3 - 0.5) * 34,
        driftY: -18 - r1 * 26,
        duration: 14 + (i % 7) * 2.6,
        delay: -(i * 1.35),
        opacity: 0.16 + r2 * 0.24,
        warm: i % 3 !== 0,
      };
    });
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden z-0 bg-[#EFE8DA]"
    >
      {/* Full-bleed golden-flecked handmade cotton-rag paper with dappled leaf shadows */}
      <img
        src={artisanLinenCanvasImg}
        alt=""
        className="absolute inset-0 w-full h-full object-cover object-center scale-[1.12] opacity-95"
      />

      {/* Gentle swaying golden-hour sunbeam across the diagonal paper */}
      <motion.div
        animate={{
          opacity: [0.32, 0.52, 0.32],
          x: [-18, 22, -18],
          y: [-8, 12, -8],
        }}
        transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -top-24 -left-24 w-[80vw] h-[85vh] rounded-full will-change-transform"
        style={{
          background:
            "radial-gradient(ellipse at 30% 25%, rgba(255, 248, 232, 0.72) 0%, rgba(255, 242, 214, 0.2) 45%, rgba(255, 242, 214, 0) 75%)",
        }}
      />

      {/* Subtle warm luminous veil protecting center text contrast */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 68% 68% at 50% 50%, rgba(253, 250, 243, 0.5) 0%, rgba(245, 237, 222, 0.14) 62%, rgba(182, 162, 134, 0.18) 100%)",
        }}
      />

      {/* Subtle cotton paper fiber overlay */}
      <div className="absolute inset-0 paper-grain opacity-60 mix-blend-multiply" />

      {/* Delicate heirloom framing rule inset along viewport edges */}
      <div className="hidden md:block fixed inset-4 border border-[#9E7D4B]/20 pointer-events-none">
        <span className="absolute -top-px -left-px w-4 h-4 border-t border-l border-[#8C3A45]/35" />
        <span className="absolute -top-px -right-px w-4 h-4 border-t border-r border-[#8C3A45]/35" />
        <span className="absolute -bottom-px -left-px w-4 h-4 border-b border-l border-[#8C3A45]/35" />
        <span className="absolute -bottom-px -right-px w-4 h-4 border-b border-r border-[#8C3A45]/35" />
      </div>

      {/* Hand-painted botanical watercolor sprig — seamlessly multiplied into the paper (Bottom-Left) */}
      <motion.img
        src={watercolorCornerImg}
        alt=""
        animate={{ rotate: [-3, -1, -3], y: [0, -6, 0] }}
        transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
        className="fixed -bottom-10 -left-16 sm:-bottom-8 sm:-left-10 w-36 sm:w-72 lg:w-[360px] xl:w-[410px] mix-blend-multiply opacity-35 sm:opacity-80 origin-bottom-left select-none will-change-transform"
        style={{
          filter: "contrast(1.06) saturate(0.95)",
        }}
      />

      {/* Matched inverted watercolor botanical sprig peeking gently from Top-Right */}
      <motion.img
        src={watercolorCornerImg}
        alt=""
        animate={{ rotate: [176, 179, 176], y: [0, 5, 0] }}
        transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
        className="hidden sm:block fixed -top-12 -right-14 lg:-top-10 lg:-right-10 w-52 lg:w-68 xl:w-80 mix-blend-multiply opacity-50 origin-center select-none will-change-transform"
        style={{
          filter: "contrast(1.05) saturate(0.9)",
        }}
      />

      {/* Real pressed blush rose petal, baby's breath & gold silk ribbon curl (Bottom-Right) */}
      <img
        src={driedRoseEphemeraImg}
        alt=""
        className="fixed -bottom-6 -right-8 sm:bottom-2 sm:right-2 lg:bottom-5 lg:right-6 w-24 sm:w-44 lg:w-56 xl:w-64 mix-blend-multiply opacity-30 sm:opacity-90 rotate-[8deg] select-none"
        style={{
          filter: "contrast(1.06) brightness(1.03)",
        }}
      />

      {/* Subtle vintage sepia postmark & postal wave lines stamped onto the upper-left corner */}
      <svg
        viewBox="0 0 210 120"
        className="hidden md:block fixed top-20 left-8 xl:left-16 w-40 xl:w-48 text-[#6E5B47]/30 -rotate-[9deg]"
        fill="none"
      >
        <circle cx="56" cy="60" r="40" stroke="currentColor" strokeWidth="1.15" />
        <circle
          cx="56"
          cy="60"
          r="32"
          stroke="currentColor"
          strokeWidth="0.75"
          strokeDasharray="2.5 2.5"
        />
        <text
          x="56"
          y="54"
          textAnchor="middle"
          fill="currentColor"
          style={{ fontSize: "8.5px", letterSpacing: "0.24em", fontFamily: "serif" }}
        >
          BY HAND
        </text>
        <text
          x="56"
          y="69"
          textAnchor="middle"
          fill="currentColor"
          style={{ fontSize: "10.5px", fontStyle: "italic", fontFamily: "serif" }}
        >
          with care
        </text>
        <path d="M100 44 Q122 36, 144 44 T188 44" stroke="currentColor" strokeWidth="0.85" />
        <path d="M100 56 Q122 48, 144 56 T188 56" stroke="currentColor" strokeWidth="0.85" />
        <path d="M100 68 Q122 60, 144 68 T188 68" stroke="currentColor" strokeWidth="0.85" />
        <path d="M100 80 Q122 72, 144 80 T188 80" stroke="currentColor" strokeWidth="0.85" />
      </svg>

      {/* Delicate floating gold & rosewood dust motes catching the window sunlight */}
      {motes.map((mote) => (
        <motion.span
          key={mote.id}
          initial={{ x: 0, y: 0, opacity: mote.opacity * 0.55 }}
          animate={{
            x: [0, mote.driftX, 0],
            y: [0, mote.driftY, 0],
            opacity: [mote.opacity * 0.3, mote.opacity, mote.opacity * 0.3],
            scale: [1, 1.15, 1],
          }}
          transition={{
            duration: mote.duration,
            repeat: Infinity,
            delay: mote.delay,
            ease: "easeInOut",
          }}
          style={{
            left: mote.left,
            top: mote.top,
            width: mote.size,
            height: mote.size,
            backgroundColor: mote.warm
              ? "rgba(182, 144, 78, 0.55)"
              : "rgba(140, 58, 69, 0.38)",
            boxShadow: mote.warm
              ? "0 0 6px rgba(255, 236, 194, 0.7)"
              : "0 0 5px rgba(214, 152, 160, 0.45)",
          }}
          className="absolute rounded-full will-change-transform"
        />
      ))}

      {/* Soft depth vignette around far screen edges */}
      <div
        className="absolute inset-0"
        style={{
          boxShadow: "inset 0 0 130px rgba(84, 64, 42, 0.16)",
        }}
      />
    </div>
  );
};
