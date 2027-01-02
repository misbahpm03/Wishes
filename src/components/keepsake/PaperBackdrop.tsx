import React from "react";
import artisanLinenCanvasImg from "../../assets/images/artisan_linen_canvas_1798781976096.jpg";
import watercolorCornerImg from "../../assets/images/watercolor_corner_left_1798781975351.jpg";
import driedRoseEphemeraImg from "../../assets/images/dried_rose_ephemera_1798781976288.jpg";

/**
 * Lightweight, GPU-friendly static cotton-paper stationery backdrop.
 * Zero infinite JS animations, zero runtime CSS filter() passes, and zero
 * composited dust-mote layers so mobile phones stay silky smooth at 60-120fps.
 */
export const PaperBackdrop: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden z-0 bg-[#EFE8DA] isolate"
      style={{ contain: "strict", transform: "translate3d(0,0,0)" }}
    >
      {/* Full-bleed handmade cotton-rag paper texture */}
      <img
        src={artisanLinenCanvasImg}
        alt=""
        decoding="async"
        className="absolute inset-0 w-full h-full object-cover object-center opacity-90"
      />

      {/* Static warm golden-hour sunlight glow */}
      <div
        className="absolute -top-24 -left-24 w-[80vw] h-[85vh] rounded-full"
        style={{
          background:
            "radial-gradient(ellipse at 30% 25%, rgba(255, 248, 232, 0.56) 0%, rgba(255, 242, 214, 0.16) 48%, rgba(255, 242, 214, 0) 76%)",
        }}
      />

      {/* Soft center veil keeping typography contrast sharp */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 72% 70% at 50% 50%, rgba(253, 250, 243, 0.48) 0%, rgba(245, 237, 222, 0.14) 64%, rgba(182, 162, 134, 0.18) 100%)",
        }}
      />

      {/* Delicate heirloom framing rule inset along desktop viewport edges */}
      <div className="hidden md:block fixed inset-4 border border-[#9E7D4B]/20 pointer-events-none">
        <span className="absolute -top-px -left-px w-4 h-4 border-t border-l border-[#8C3A45]/35" />
        <span className="absolute -top-px -right-px w-4 h-4 border-t border-r border-[#8C3A45]/35" />
        <span className="absolute -bottom-px -left-px w-4 h-4 border-b border-l border-[#8C3A45]/35" />
        <span className="absolute -bottom-px -right-px w-4 h-4 border-b border-r border-[#8C3A45]/35" />
      </div>

      {/* Hand-painted botanical watercolor sprig (Bottom-Left) */}
      <img
        src={watercolorCornerImg}
        alt=""
        decoding="async"
        className="fixed -bottom-10 -left-16 sm:-bottom-8 sm:-left-10 w-36 sm:w-64 lg:w-[340px] sm:mix-blend-multiply opacity-25 sm:opacity-75 -rotate-[2deg] select-none"
      />

      {/* Inverted botanical sprig (Top-Right, tablet/desktop only) */}
      <img
        src={watercolorCornerImg}
        alt=""
        decoding="async"
        className="hidden sm:block fixed -top-12 -right-14 lg:-top-10 lg:-right-10 w-48 lg:w-64 mix-blend-multiply opacity-45 rotate-[177deg] select-none"
      />

      {/* Pressed blush rose & silk ribbon ephemera (Bottom-Right) */}
      <img
        src={driedRoseEphemeraImg}
        alt=""
        decoding="async"
        className="fixed -bottom-6 -right-8 sm:bottom-2 sm:right-2 lg:bottom-5 lg:right-6 w-24 sm:w-40 lg:w-52 sm:mix-blend-multiply opacity-25 sm:opacity-85 rotate-[8deg] select-none"
      />

      {/* Subtle vintage sepia postmark (Desktop only) */}
      <svg
        viewBox="0 0 210 120"
        className="hidden lg:block fixed top-20 left-8 xl:left-16 w-40 xl:w-44 text-[#6E5B47]/28 -rotate-[9deg]"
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

      {/* Soft depth vignette around screen edges (radial gradient instead of expensive inset box-shadow) */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 58%, rgba(84, 64, 42, 0.14) 100%)",
        }}
      />
    </div>
  );
};
