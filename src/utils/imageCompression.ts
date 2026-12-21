const MAX_DIMENSION = 1920;
const MAX_FILE_SIZE = 1500000; // 1.5 MB
const INITIAL_QUALITY = 0.85;

export async function compressImageToBase64(file: File): Promise<string> {
  const validTypes = ["image/jpeg", "image/png"];

  if (!validTypes.includes(file.type)) {
    throw new Error("Please select a JPEG or PNG image.");
  }

  const image = new Image();
  const objectUrl = URL.createObjectURL(file);

  try {
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () =>
        reject(new Error("Unable to load the selected image."));

      image.src = objectUrl;
    });

    const originalWidth = image.naturalWidth;
    const originalHeight = image.naturalHeight;

    const scale = Math.min(
      1,
      MAX_DIMENSION / Math.max(originalWidth, originalHeight),
    );

    let width = Math.max(1, Math.round(originalWidth * scale));
    let height = Math.max(1, Math.round(originalHeight * scale));

    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("Unable to process the image.");
    }

    let quality = INITIAL_QUALITY;

    while (true) {
      canvas.width = width;
      canvas.height = height;

      // Prevent transparent PNG backgrounds becoming black.
      context.fillStyle = "#FFFFFF";
      context.fillRect(0, 0, width, height);

      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = "high";

      context.drawImage(image, 0, 0, width, height);

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (result) => {
            if (result) {
              resolve(result);
            } else {
              reject(new Error("Unable to compress image."));
            }
          },
          "image/jpeg",
          quality,
        );
      });

      if (blob.size <= MAX_FILE_SIZE) {
        return await blobToBase64(blob);
      }

      // Reduce quality first, then reduce resolution if necessary.
      if (quality > 0.4) {
        quality -= 0.1;
      } else if (Math.max(width, height) > 640) {
        width = Math.max(1, Math.round(width * 0.8));
        height = Math.max(1, Math.round(height * 0.8));
        quality = INITIAL_QUALITY;
      } else {
        throw new Error("Unable to compress image sufficiently.");
      }
    }
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      const result = reader.result;

      if (typeof result !== "string") {
        reject(new Error("Unable to encode image."));
        return;
      }

      const separator = result.indexOf(",");

      if (separator === -1) {
        reject(new Error("Invalid image encoding."));
        return;
      }

      // Remove the data:image/jpeg;base64, prefix.
      resolve(result.slice(separator + 1));
    };

    reader.onerror = () => {
      reject(new Error("Unable to read image."));
    };

    reader.readAsDataURL(blob);
  });
}
