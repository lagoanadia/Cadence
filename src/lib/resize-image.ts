// Phone photos are 3-10 MB. Before uploading a label photo we shrink it in the
// browser: smaller upload, faster AI reading, and it fits the API's size limit.

export async function resizeImage(file: File, maxSide = 1280): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
  return blob ? new File([blob], "label.jpg", { type: "image/jpeg" }) : file;
}

// The BarcodeDetector API reads barcodes from an image, on the device.
// Chrome on Android supports it; Safari on iPhone doesn't (yet).
type DetectedBarcode = { rawValue: string };
type BarcodeDetectorLike = { detect(image: ImageBitmapSource): Promise<DetectedBarcode[]> };
type BarcodeDetectorConstructor = new (options?: { formats: string[] }) => BarcodeDetectorLike;

export function barcodeSupported(): boolean {
  return typeof window !== "undefined" && "BarcodeDetector" in window;
}

export async function readBarcode(file: File): Promise<string | null> {
  const Detector = (window as unknown as { BarcodeDetector?: BarcodeDetectorConstructor }).BarcodeDetector;
  if (!Detector) return null;
  const bitmap = await createImageBitmap(file);
  try {
    const codes = await new Detector({ formats: ["ean_13", "ean_8", "upc_a", "upc_e"] }).detect(bitmap);
    return codes[0]?.rawValue ?? null;
  } finally {
    bitmap.close();
  }
}
