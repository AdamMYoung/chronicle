/**
 * Share sheet on iPhone and iPad when opened from the Home Screen: there's no
 * browser around the app there to receive a download.
 */
const needsShareSheet = () => (navigator as Navigator & { standalone?: boolean }).standalone === true;

/** Save a file, or offer it to the share sheet ("Save to Files", Mail) where downloads don't work. */
export async function saveFile(file: File) {
  if (needsShareSheet() && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (e) {
      if ((e as Error).name === "AbortError") return; // closed the sheet on purpose
    }
  }
  downloadFile(file);
}

/** Hand someone a file made on the device. */
export function downloadFile(file: File) {
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Safari asks before it saves, and reads the file only after the answer. Let go too soon and nothing is saved.
  setTimeout(() => URL.revokeObjectURL(url), 5 * 60_000);
}
