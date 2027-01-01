const MAX_DATA_URL_LENGTH = 172000;

export async function compressUploadedImage(
  file: File,
  maxDimension = 760,
  initialQuality = 0.78,
): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Please select a valid image file.");
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read the selected photo."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Could not load the selected photo."));
      img.onload = () => {
        const attempts = [
          { dim: maxDimension, quality: initialQuality },
          { dim: 680, quality: 0.7 },
          { dim: 580, quality: 0.62 },
          { dim: 480, quality: 0.56 },
        ];

        for (const attempt of attempts) {
          const scale = Math.min(1, attempt.dim / Math.max(img.width, img.height));
          const width = Math.max(1, Math.round(img.width * scale));
          const height = Math.max(1, Math.round(img.height * scale));

          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            reject(new Error("Image processing unavailable."));
            return;
          }
          // Fill soft cream backdrop for transparent PNGs converted to JPEG
          ctx.fillStyle = "#F5EFE3";
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);

          const dataUrl = canvas.toDataURL("image/jpeg", attempt.quality);
          if (dataUrl.length <= MAX_DATA_URL_LENGTH) {
            resolve(dataUrl);
            return;
          }
        }

        reject(new Error("Selected image is still too large after compression."));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}
