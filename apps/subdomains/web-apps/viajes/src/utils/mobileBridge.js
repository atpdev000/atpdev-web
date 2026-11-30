import { Capacitor } from '@capacitor/core';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

const PROD_API_ORIGIN = 'https://viajes.atpdev.dev';

export function isNativeMobileApp() {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

/**
 * Resolves API URLs cleanly on both Web (`https://viajes.atpdev.dev`)
 * and Native Capacitor Android APK (`https://localhost` -> `https://viajes.atpdev.dev`).
 */
export function apiUrl(path) {
  if (!path.startsWith('/')) return path;
  return isNativeMobileApp() ? `${PROD_API_ORIGIN}${path}` : path;
}

export function apiFetch(path, options = {}) {
  return fetch(apiUrl(path), {
    credentials: 'include',
    ...options,
  });
}

/**
 * Captures a photo directly with the native phone camera (Capacitor)
 * and returns a File-like Blob/DataUrl ready for our HD compressor.
 */
export async function captureNativeCameraDataUrl() {
  const photo = await Camera.getPhoto({
    quality: 92,
    allowEditing: false,
    resultType: CameraResultType.DataUrl,
    source: CameraSource.Camera,
  });
  return photo?.dataUrl || null;
}

/**
 * Saves or shares an exported PNG canvas across:
 *  1) Native Android Capacitor (Filesystem Cache + native Android Share Sheet -> Instagram/WhatsApp/Gallery)
 *  2) Mobile Web browsers supporting Web Share API with files
 *  3) Desktop / fallback direct file download
 */
export async function saveOrShareCanvasPNG(canvas, fileName, shareTitle = 'Mi MapaVivo') {
  const dataUrl = canvas.toDataURL('image/png', 0.96);

  // 1) Native Capacitor Android/iOS
  if (isNativeMobileApp()) {
    try {
      const base64Data = dataUrl.split(',')[1];
      const savedFile = await Filesystem.writeFile({
        path: fileName,
        data: base64Data,
        directory: Directory.Cache,
      });
      await Share.share({
        title: shareTitle,
        text: 'Mira mi mapa de recuerdos creado en MapaVivo',
        url: savedFile.uri,
        dialogTitle: 'Compartir o guardar tu mapa',
      });
      return 'shared';
    } catch (err) {
      console.warn('Capacitor share failed, falling back to download:', err);
    }
  }

  // 2) Mobile Web Share Sheet (lets phone users send directly to Instagram Story / WhatsApp / Photos)
  try {
    const isTouchPhone =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(pointer: coarse)').matches;
    if (isTouchPhone && typeof navigator !== 'undefined' && typeof navigator.canShare === 'function') {
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const file = new File([blob], fileName, { type: 'image/png' });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: shareTitle,
          files: [file],
        });
        return 'shared';
      }
    }
  } catch (err) {
    // User cancelled share sheet or browser declined -> fall back cleanly
    if (err && err.name === 'AbortError') return 'cancelled';
  }

  // 3) Standard download fallback
  const link = document.createElement('a');
  link.download = fileName;
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return 'downloaded';
}

