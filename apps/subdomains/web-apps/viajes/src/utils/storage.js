/**
 * IndexedDB Storage & HD Client-Side Image Pipeline for MapaVivo
 * Stores hundreds of compressed HD travel memories offline with zero server cost
 * and full JSON export/import backup support.
 */

const DB_NAME = 'mapavivo_album_db';
const DB_VERSION = 1;
const STORE_STATE = 'state';
const STORE_PHOTOS = 'photos';
const STATE_KEY = 'album_v1';

export const DEFAULT_ALBUM_STATE = {
  profile: {
    travelerName: 'Percy',
    mapPrefix: 'Los viajes de',
    storyTitle: 'MI PERÚ',
    frameStyle: 'oak', // 'oak' | 'black' | 'none'
    mapSurface: 'paper', // 'paper' | 'obsidian'
  },
  // Keyed by "{ISO2}-{regionId}" e.g. "PE-01".."PE-25", "RU-MOW", "US-CA", etc.
  regions: {},
  // Keyed by country ID e.g. "604" (Peru), "643" (Russia), "724" (Spain), "392" (Japan)
  countries: {},
  // Pinned country IDs in the user's dynamic Country Maps menu (auto-extended whenever a country is visited)
  pinnedCountries: ['604'],
  lastCountryId: '604',
};

function openDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_STATE)) {
        db.createObjectStore(STORE_STATE);
      }
      if (!db.objectStoreNames.contains(STORE_PHOTOS)) {
        const photosStore = db.createObjectStore(STORE_PHOTOS, { keyPath: 'id' });
        photosStore.createIndex('scopeKey', 'scopeKey', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadAlbumData() {
  try {
    const db = await openDb();
    const state = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_STATE, 'readonly');
      const req = tx.objectStore(STORE_STATE).get(STATE_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });

    const photos = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_PHOTOS, 'readonly');
      const req = tx.objectStore(STORE_PHOTOS).getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => reject(req.error);
    });

    db.close();

    const mergedState = {
      profile: { ...DEFAULT_ALBUM_STATE.profile, ...(state?.profile || {}) },
      regions: state?.regions || {},
      countries: state?.countries || {},
      pinnedCountries:
        Array.isArray(state?.pinnedCountries) && state.pinnedCountries.length > 0
          ? state.pinnedCountries
          : ['604'],
      lastCountryId: state?.lastCountryId || '604',
    };

    // Sort newest first
    photos.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    return { state: mergedState, photos };
  } catch (err) {
    console.warn('loadAlbumData fallback:', err);
    return { state: DEFAULT_ALBUM_STATE, photos: [] };
  }
}

export async function saveAlbumState(state) {
  try {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_STATE, 'readwrite');
      tx.objectStore(STORE_STATE).put(state, STATE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch (err) {
    console.error('saveAlbumState error:', err);
  }
}

export async function savePhotoRecord(photo) {
  const db = await openDb();
  await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PHOTOS, 'readwrite');
    tx.objectStore(STORE_PHOTOS).put(photo);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
  return photo;
}

export async function deletePhotoRecord(photoId) {
  const db = await openDb();
  await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PHOTOS, 'readwrite');
    tx.objectStore(STORE_PHOTOS).delete(photoId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function replaceAllAlbumData(state, photos) {
  const db = await openDb();
  await new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_STATE, STORE_PHOTOS], 'readwrite');
    tx.objectStore(STORE_STATE).put(state, STATE_KEY);
    const pStore = tx.objectStore(STORE_PHOTOS);
    pStore.clear();
    for (const photo of photos) {
      if (photo && photo.id) pStore.put(photo);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

/**
 * Compresses any uploaded photo (including 12MP phone shots) into:
 *  - HD dataUrl (max 1400px, quality 0.85) for full lightbox & poster export
 *  - Crisp thumbnail (max 560px, quality 0.82) for instant SVG map & Story grid rendering
 */
export function compressDataUrl(rawDataUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onerror = () => reject(new Error('Formato de imagen no compatible.'));
    img.onload = () => {
      const makeScaled = (maxDim, quality) => {
        const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
        const w = Math.max(1, Math.round(img.naturalWidth * scale));
        const h = Math.max(1, Math.round(img.naturalHeight * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, w, h);
        return { dataUrl: canvas.toDataURL('image/jpeg', quality), width: w, height: h };
      };

      const full = makeScaled(1400, 0.86);
      const thumb = makeScaled(560, 0.82);
      resolve({
        dataUrl: full.dataUrl,
        thumbUrl: thumb.dataUrl,
        width: full.width,
        height: full.height,
      });
    };
    img.src = rawDataUrl;
  });
}

export function compressImageFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    reader.onload = () => {
      compressDataUrl(reader.result).then(resolve).catch(reject);
    };
    reader.readAsDataURL(file);
  });
}

export function generatePhotoId() {
  return `mem_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

