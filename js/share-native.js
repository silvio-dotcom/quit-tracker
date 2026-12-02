import { isNativePlatform } from './platform.js';

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const data = reader.result;
      if (typeof data === 'string') {
        const i = data.indexOf(',');
        resolve(i >= 0 ? data.slice(i + 1) : data);
      } else reject(new Error('No data'));
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/** Native share with image file when Filesystem + Share plugins are available. */
export async function shareImageNative(blob, { title, text, fileName = 'quit-tracker-card.png' }) {
  if (!isNativePlatform()) return false;
  const Filesystem = window.Capacitor?.Plugins?.Filesystem;
  const Share = window.Capacitor?.Plugins?.Share;
  if (!Share?.share) return false;
  try {
    if (Filesystem?.writeFile && Filesystem.getUri) {
      const data = await blobToBase64(blob);
      const path = `share/${Date.now()}-${fileName}`;
      await Filesystem.writeFile({ path, data, directory: 'CACHE', recursive: true });
      const { uri } = await Filesystem.getUri({ path, directory: 'CACHE' });
      await Share.share({ title, text, url: uri, dialogTitle: title, files: [uri] });
      return true;
    }
    await Share.share({ title, text, dialogTitle: title });
    return true;
  } catch (err) {
    if (err?.message?.includes('canceled') || err?.name === 'AbortError') throw err;
    return false;
  }
}