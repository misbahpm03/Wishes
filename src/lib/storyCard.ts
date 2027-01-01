import type { NotePayload } from "../types";

export async function generateStoryCardDataUrl(payload: NotePayload): Promise<string> {
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const width = 1080;
  const height = 1920;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context unavailable");

  // Warm handmade cotton paper gradient background
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, "#F7F1E6");
  bg.addColorStop(0.5, "#F2E9DA");
  bg.addColorStop(1, "#E7DBC6");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle dappled paper grain dots
  ctx.fillStyle = "rgba(112, 92, 68, 0.045)";
  for (let i = 0; i < 650; i++) {
    const x = ((i * 7919) % width);
    const y = ((i * 104729) % height);
    const r = (i % 3) + 0.8;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Diagonal warm sunlight beam
  const sun = ctx.createRadialGradient(220, 260, 40, 280, 320, 760);
  sun.addColorStop(0, "rgba(255, 250, 236, 0.72)");
  sun.addColorStop(1, "rgba(255, 250, 236, 0)");
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, width, height);

  // Heirloom double hairline border
  ctx.strokeStyle = "rgba(158, 125, 75, 0.42)";
  ctx.lineWidth = 2;
  ctx.strokeRect(56, 56, width - 112, height - 112);

  ctx.strokeStyle = "rgba(140, 58, 69, 0.25)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(72, 72, width - 144, height - 144);

  const isBn = payload.lang === "bn";
  const sansFont = isBn
    ? '"Hind Siliguri", system-ui, sans-serif'
    : '"Plus Jakarta Sans", system-ui, sans-serif';
  const serifFont = isBn
    ? '"Noto Serif Bengali", Georgia, serif'
    : '"Cormorant Garamond", Georgia, serif';
  const cursiveFont = isBn
    ? '"Galada", "Noto Serif Bengali", serif'
    : '"Great Vibes", Georgia, serif';

  // Kicker text
  ctx.fillStyle = "#70645A";
  ctx.font = `500 ${isBn ? 26 : 28}px ${sansFont}`;
  ctx.textAlign = "center";
  const kicker = payload.isAnonymous
    ? isBn
      ? "নতুন বছর ২০২৭  ·  একজন গোপন মানুষের চিঠি"
      : "NEW YEAR 2027  ·  A MYSTERY NOTE"
    : isBn
      ? payload.mode === "crush"
        ? "নতুন বছর ২০২৭  ·  একটি শান্ত হ্যালো"
        : payload.mode === "friends"
          ? "নতুন বছর ২০২৭  ·  একজন বন্ধুর জন্য"
          : "নতুন বছর ২০২৭  ·  আন্তরিক শুভেচ্ছা"
      : payload.mode === "crush"
        ? "NEW YEAR 2027  ·  A QUIET HELLO"
        : payload.mode === "friends"
          ? "NEW YEAR 2027  ·  FOR A FRIEND"
          : "NEW YEAR 2027  ·  A WARM WISH";
  ctx.fillText(kicker, width / 2, 260);

  // Main headline
  ctx.fillStyle = "#211D1A";
  ctx.font = isBn ? `600 66px ${serifFont}` : `500 76px ${serifFont}`;
  ctx.fillText(
    isBn ? "একটি সিল করা চিঠি" : "A sealed note is waiting",
    width / 2,
    405,
  );
  ctx.font = isBn ? `500 62px ${serifFont}` : `italic 500 70px ${serifFont}`;
  ctx.fillStyle = "#8C3A45";
  ctx.fillText(
    isBn ? "শুধু তোমার জন্য।" : "just for you.",
    width / 2,
    492,
  );

  // Handcrafted linen envelope illustration centered
  const envW = 760;
  const envH = 490;
  const envX = (width - envW) / 2;
  const envY = 660;

  // Shadow
  ctx.save();
  ctx.shadowColor = "rgba(52, 39, 28, 0.24)";
  ctx.shadowBlur = 42;
  ctx.shadowOffsetY = 26;
  ctx.fillStyle = "#EFE6D6";
  ctx.fillRect(envX, envY, envW, envH);
  ctx.restore();

  ctx.strokeStyle = "#CFC2AC";
  ctx.lineWidth = 2;
  ctx.strokeRect(envX, envY, envW, envH);

  // Envelope inner pocket triangles
  ctx.beginPath();
  ctx.moveTo(envX, envY + envH);
  ctx.lineTo(envX + envW / 2, envY + envH * 0.48);
  ctx.lineTo(envX + envW, envY + envH);
  ctx.closePath();
  ctx.fillStyle = "#F5EFE3";
  ctx.fill();
  ctx.stroke();

  // Top flap triangle
  ctx.beginPath();
  ctx.moveTo(envX, envY);
  ctx.lineTo(envX + envW, envY);
  ctx.lineTo(envX + envW / 2, envY + envH * 0.54);
  ctx.closePath();
  ctx.fillStyle = "#F8F3EA";
  ctx.fill();
  ctx.stroke();

  // Burgundy wax seal
  const sealX = width / 2;
  const sealY = envY + envH * 0.52;
  ctx.save();
  ctx.shadowColor = "rgba(68, 22, 29, 0.45)";
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  const sealGrad = ctx.createRadialGradient(sealX - 18, sealY - 22, 10, sealX, sealY, 68);
  sealGrad.addColorStop(0, "#B85966");
  sealGrad.addColorStop(0.55, "#8C3A45");
  sealGrad.addColorStop(1, "#5A1F28");
  ctx.fillStyle = sealGrad;
  ctx.beginPath();
  ctx.arc(sealX, sealY, 66, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = "rgba(248, 233, 228, 0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(sealX, sealY, 50, 0, Math.PI * 2);
  ctx.stroke();

  // Initial monogram inside wax seal
  const initial = (payload.to.trim()[0] || (isBn ? "চ" : "S")).toUpperCase();
  ctx.fillStyle = "#F8E9E4";
  ctx.font = `400 ${isBn ? 50 : 58}px ${cursiveFont}`;
  ctx.fillText(initial, sealX, sealY + 18);

  // Handwritten recipient name below seal
  ctx.fillStyle = "#70645A";
  ctx.font = `500 ${isBn ? 24 : 22}px ${sansFont}`;
  ctx.fillText(
    isBn ? "যার জন্য বানানো" : "PREPARED FOR",
    width / 2,
    envY + envH - 110,
  );
  ctx.fillStyle = "#211D1A";
  ctx.font = `400 ${isBn ? 62 : 76}px ${cursiveFont}`;
  ctx.fillText(payload.to.trim() || (isBn ? "তুমি" : "You"), width / 2, envY + envH - 36);

  // Soft hint & sticker space below
  ctx.fillStyle = "#564C44";
  ctx.font = `400 ${isBn ? 32 : 36}px ${serifFont}`;
  ctx.fillText(
    isBn
      ? "লিংকটি খুলে সিল ভেঙে চিঠিটি পড়ো"
      : "Tap the link to break the seal and read",
    width / 2,
    1330,
  );

  // Subtle decorative divider
  ctx.strokeStyle = "rgba(158, 125, 75, 0.5)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 90, 1410);
  ctx.lineTo(width / 2 + 90, 1410);
  ctx.stroke();

  // Subtle brand mark at bottom
  ctx.fillStyle = "#70645A";
  ctx.font = `500 30px ${serifFont}`;
  ctx.fillText(isBn ? "একটি ছোট চিঠি ২০২৭" : "A Little Note 2027", width / 2, 1690);
  ctx.font = `400 22px ${sansFont}`;
  ctx.fillStyle = "#8C7F72";
  ctx.fillText(
    isBn ? "যত্ন নিয়ে বানানো ডিজিটাল স্মারক" : "Crafted with care",
    width / 2,
    1736,
  );

  return canvas.toDataURL("image/png");
}

export function triggerImageDownload(dataUrl: string, filename: string) {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
