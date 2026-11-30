import { buildPeruMapGeometry, PERU_MAP_WIDTH, PERU_MAP_HEIGHT } from '../components/PeruPhotoMap';
import { buildWorldMapGeometry, WORLD_MAP_WIDTH, WORLD_MAP_HEIGHT } from '../components/WorldScratchMap';
import { PERU_REGIONS } from '../data/peruCatalog';
import { saveOrShareCanvasPNG } from './mobileBridge';

function loadImage(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawCoverImage(ctx, img, x, y, w, h, crop = { zoom: 1, x: 50, y: 50 }) {
  if (!img || !img.naturalWidth || !img.naturalHeight) return;
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const boxRatio = w / h;
  const zoom = Math.max(1, Math.min(2.5, Number(crop.zoom || 1)));

  let drawW, drawH;
  if (imgRatio > boxRatio) {
    drawH = h * zoom;
    drawW = drawH * imgRatio;
  } else {
    drawW = w * zoom;
    drawH = drawW / imgRatio;
  }

  const panX = ((crop.x ?? 50) - 50) / 50; // -1..1
  const panY = ((crop.y ?? 50) - 50) / 50;
  const dx = x - (drawW - w) * 0.5 - panX * (drawW - w) * 0.5;
  const dy = y - (drawH - h) * 0.5 - panY * (drawH - h) * 0.5;
  ctx.drawImage(img, dx, dy, drawW, drawH);
}

async function triggerDownload(canvas, filename, shareTitle) {
  return saveOrShareCanvasPNG(canvas, filename, shareTitle);
}

/**
 * Exports a high-resolution (1800×2340) print-ready Framed Peru Photo Map PNG
 */
export async function exportPeruPosterPNG({ profile, regionsState, photosById, photosByScope, watermark = true }) {
  const W = watermark ? 1800 : 2400;
  const H = watermark ? 2340 : 3120;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const isObsidian = profile.mapSurface === 'obsidian';
  const frameStyle = profile.frameStyle || 'oak';
  const pad = frameStyle === 'none' ? 0 : 72;

  // Frame border
  if (frameStyle === 'oak') {
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#CFA974');
    grad.addColorStop(0.5, '#A57B45');
    grad.addColorStop(1, '#855B2A');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  } else if (frameStyle === 'black') {
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#272C36');
    grad.addColorStop(1, '#090B0F');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  }

  // Inner archival mat
  ctx.fillStyle = isObsidian ? '#0C0F16' : '#FBFAF7';
  ctx.fillRect(pad, pad, W - pad * 2, H - pad * 2);

  // Thin editorial inner border rule
  ctx.strokeStyle = isObsidian ? 'rgba(255,255,255,0.1)' : 'rgba(20,25,35,0.1)';
  ctx.lineWidth = 2;
  ctx.strokeRect(pad + 44, pad + 44, W - (pad + 44) * 2, H - (pad + 44) * 2);

  const features = buildPeruMapGeometry();
  const innerW = W - pad * 2;
  const innerH = H - pad * 2;
  const scale = Math.min(innerW / PERU_MAP_WIDTH, innerH / PERU_MAP_HEIGHT);
  const offsetX = pad + (innerW - PERU_MAP_WIDTH * scale) / 2;
  const offsetY = pad + (innerH - PERU_MAP_HEIGHT * scale) / 2;

  // Preload full-HD cover photos
  const loadedCovers = {};
  await Promise.all(
    features.map(async (f) => {
      const region = regionsState[f.scopeKey];
      const regPhotos = photosByScope[f.scopeKey] || [];
      const cover = (region?.coverPhotoId && photosById[region.coverPhotoId]) || regPhotos[0] || null;
      if (cover) {
        loadedCovers[f.id] = await loadImage(cover.dataUrl || cover.thumbUrl);
      }
    })
  );

  ctx.save();
  ctx.translate(offsetX, offsetY);
  ctx.scale(scale, scale);

  // Subtle silhouette drop shadow
  ctx.save();
  ctx.shadowColor = isObsidian ? 'rgba(0,0,0,0.65)' : 'rgba(20,25,35,0.2)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetX = 4;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = isObsidian ? '#192030' : '#EAE8E1';
  for (const f of features) {
    ctx.fill(new Path2D(f.d));
  }
  ctx.restore();

  let visitedCount = 0;
  let totalDistricts = 0;
  let totalPhotos = 0;

  for (const f of features) {
    const region = regionsState[f.scopeKey];
    const regPhotos = photosByScope[f.scopeKey] || [];
    const img = loadedCovers[f.id];
    const visited = Boolean(region?.visited || regPhotos.length > 0);
    if (visited) visitedCount++;
    totalDistricts += region?.visitedDistricts?.length || 0;
    totalPhotos += regPhotos.length;

    const path2d = new Path2D(f.d);
    ctx.save();
    ctx.fillStyle = visited ? f.meta.color : isObsidian ? '#1A2130' : '#ECEAE3';
    ctx.fill(path2d);

    if (img) {
      ctx.clip(path2d);
      drawCoverImage(
        ctx,
        img,
        f.bounds[0][0],
        f.bounds[0][1],
        f.bw,
        f.bh,
        region?.coverCrop || { zoom: 1.05, x: 50, y: 50 }
      );
    }
    ctx.restore();

    ctx.strokeStyle = img
      ? isObsidian
        ? 'rgba(255,255,255,0.85)'
        : 'rgba(255,255,255,0.95)'
      : isObsidian
        ? '#2E374B'
        : '#B7B2A7';
    ctx.lineWidth = img ? 1.7 : 1.15;
    ctx.lineJoin = 'round';
    ctx.stroke(path2d);
  }

  // Labels
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const f of features) {
    if (f.id === '07') continue;
    const region = regionsState[f.scopeKey];
    const regPhotos = photosByScope[f.scopeKey] || [];
    const hasPhoto = Boolean(loadedCovers[f.id]);
    const visited = Boolean(region?.visited || regPhotos.length > 0);
    const lx = f.cx + (f.meta.labelOffset?.dx || 0);
    const ly = f.cy + (f.meta.labelOffset?.dy || 0);
    const isSmall = f.bw < 65 || f.bh < 45;
    const fontSize = f.id === '16' ? 14 : isSmall ? 8.5 : 10.5;
    ctx.font = `${hasPhoto || visited ? 700 : 600} ${fontSize}px "Plus Jakarta Sans", sans-serif`;
    if (hasPhoto) {
      ctx.strokeStyle = 'rgba(12,15,20,0.78)';
      ctx.lineWidth = 3;
      ctx.strokeText(f.meta.name.toUpperCase(), lx, ly);
      ctx.fillStyle = '#FFFFFF';
    } else {
      ctx.fillStyle = visited ? '#FFFFFF' : isObsidian ? '#94A3B8' : '#4B5260';
    }
    ctx.fillText(f.meta.name.toUpperCase(), lx, ly);
  }

  // Callao Callout Circle
  const callaoF = features.find((f) => f.id === '07');
  if (callaoF) {
    const cReg = regionsState['PE-07'];
    const cImg = loadedCovers['07'];
    const cVisited = Boolean(cReg?.visited || (photosByScope['PE-07'] || []).length > 0);
    ctx.save();
    ctx.strokeStyle = isObsidian ? '#64748B' : '#94A3B8';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(234, 645);
    ctx.lineTo(callaoF.cx, callaoF.cy);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.beginPath();
    ctx.arc(210, 645, 24, 0, Math.PI * 2);
    ctx.fillStyle = cVisited ? callaoF.meta.color : isObsidian ? '#1A2130' : '#ECEAE3';
    ctx.fill();
    if (cImg) {
      ctx.save();
      ctx.clip();
      drawCoverImage(ctx, cImg, 186, 621, 48, 48);
      ctx.restore();
    }
    ctx.strokeStyle = cImg ? '#FFFFFF' : isObsidian ? '#475569' : '#9CA3AF';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.font = '700 9.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = isObsidian ? '#CBD5E1' : '#334155';
    ctx.fillText('CALLAO', 210, 682);
    ctx.restore();
  }

  // Engraved Signature Emblem ("Los viajes de [Nombre]")
  ctx.save();
  ctx.translate(152, 825);
  ctx.strokeStyle = isObsidian ? 'rgba(255,255,255,0.28)' : 'rgba(20,25,35,0.28)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 78, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = isObsidian ? '#E2E8F0' : '#141923';
  ctx.font = '700 13.5px "Plus Jakarta Sans", sans-serif';
  ctx.fillText((profile.mapPrefix || 'LOS VIAJES DE').toUpperCase(), 0, -18);

  ctx.fillStyle = isObsidian ? '#FFFFFF' : '#141923';
  ctx.font = '700 44px "Caveat", cursive';
  ctx.fillText(profile.travelerName || 'Viajero', 0, 22);

  ctx.fillStyle = isObsidian ? '#94A3B8' : '#64748B';
  ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`PERÚ • ${Math.round((visitedCount / 25) * 100)}%`, 0, 54);
  ctx.restore();

  // Bottom-Right Legend
  ctx.fillStyle = isObsidian ? '#CBD5E1' : '#334155';
  ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`${visitedCount} / 25 REGIONES`, 595, 916);
  ctx.fillStyle = '#64748B';
  ctx.font = '500 9.5px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`${totalDistricts} distritos · ${totalPhotos} recuerdos`, 595, 933);

  if (watermark) {
    ctx.fillStyle = isObsidian ? 'rgba(148,163,184,0.65)' : 'rgba(100,116,139,0.65)';
    ctx.font = '600 9px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('viajes.atpdev.dev', 380, 964);
  }

  ctx.restore();

  const slug = (profile.travelerName || 'peru').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return triggerDownload(canvas, `Cuadro-Mapa-Peru-${slug}.png`, `Mapa del Perú de ${profile.travelerName || 'Viajero'}`);
}

/**
 * Exports a vertical 1080×1920 Instagram / TikTok Story PNG ("MI PERÚ recorrido" 5×5 circles)
 */
export async function exportPeruStoryPNG({ profile, regionsState, photosById, photosByScope, watermark = true }) {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Deep obsidian editorial background
  ctx.fillStyle = '#07090D';
  ctx.fillRect(0, 0, W, H);

  // Subtle warm top glow
  const glow = ctx.createRadialGradient(W / 2, 160, 20, W / 2, 160, 480);
  glow.addColorStop(0, 'rgba(212, 175, 106, 0.22)');
  glow.addColorStop(1, 'rgba(7, 9, 13, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, 650);

  // Mountain Crest
  ctx.save();
  ctx.translate(W / 2 - 90, 128);
  ctx.scale(1.5, 1.5);
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(8, 36);
  ctx.lineTo(34, 14);
  ctx.lineTo(48, 26);
  ctx.lineTo(64, 7);
  ctx.lineTo(86, 27);
  ctx.lineTo(96, 18);
  ctx.lineTo(112, 36);
  ctx.stroke();
  ctx.restore();

  // Story Title
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 84px "Fraunces", Georgia, serif';
  ctx.fillText(profile.storyTitle || 'MI PERÚ', W / 2, 248);

  ctx.fillStyle = '#F2E9D8';
  ctx.font = '700 86px "Caveat", cursive';
  ctx.fillText('recorrido', W / 2, 316);

  // Load all covers
  const loaded = {};
  await Promise.all(
    PERU_REGIONS.map(async (r) => {
      const key = `PE-${r.id}`;
      const st = regionsState[key];
      const photos = photosByScope[key] || [];
      const cover = (st?.coverPhotoId && photosById[st.coverPhotoId]) || photos[0] || null;
      if (cover) {
        loaded[r.id] = await loadImage(cover.dataUrl || cover.thumbUrl);
      }
    })
  );

  // 5×5 Circle Grid
  const cols = 5;
  const marginX = 72;
  const colGap = 28;
  const diameter = Math.floor((W - marginX * 2 - colGap * (cols - 1)) / cols);
  const radius = diameter / 2;
  const startY = 435;
  const rowStep = diameter + 82;

  let visitedCount = 0;

  PERU_REGIONS.forEach((region, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const cx = marginX + col * (diameter + colGap) + radius;
    const cy = startY + row * rowStep + radius;

    const key = `PE-${region.id}`;
    const st = regionsState[key];
    const photos = photosByScope[key] || [];
    const visited = Boolean(st?.visited || photos.length > 0);
    if (visited) visitedCount++;
    const img = loaded[region.id];

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.closePath();

    if (img) {
      ctx.save();
      ctx.clip();
      drawCoverImage(ctx, img, cx - radius, cy - radius, diameter, diameter);
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,0.78)';
      ctx.lineWidth = 3.5;
      ctx.stroke();
    } else if (visited) {
      const g = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
      g.addColorStop(0, region.color);
      g.addColorStop(1, '#111827');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Check mark
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 22, cy + 2);
      ctx.lineTo(cx - 6, cy + 18);
      ctx.lineTo(cx + 24, cy - 16);
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();

    // Label below circle
    ctx.fillStyle = visited ? '#FFFFFF' : '#94A3B8';
    ctx.font = `${visited ? 600 : 500} 25px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(region.name, cx, cy + radius + 34);
  });

  // Bottom signature & progress pill
  const pct = Math.round((visitedCount / 25) * 100);
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(80, H - 155);
  ctx.lineTo(W - 80, H - 155);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#F2E9D8';
  ctx.font = '700 48px "Caveat", cursive';
  ctx.fillText(profile.travelerName || 'Viajero', 88, H - 92);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 32px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`${visitedCount}/25 regiones · ${pct}%`, W - 88, H - 94);

  if (watermark) {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(148,163,184,0.65)';
    ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Creado gratis en viajes.atpdev.dev', W / 2, H - 38);
  }

  const slug = (profile.travelerName || 'peru').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return triggerDownload(canvas, `Mi-Peru-Recorrido-Story-${slug}.png`, 'Mi Perú Recorrido — Story');
}

/**
 * Exports a high-resolution (2400×1350) Framed Scratch-Off World Map PNG
 */
export async function exportWorldMapPNG({ profile, countriesState, peruVisitedCount, photosById, photosByScope, watermark = true }) {
  const W = 2400;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Black gallery frame
  ctx.fillStyle = '#12151D';
  ctx.fillRect(0, 0, W, H);
  const pad = 54;
  ctx.fillStyle = '#0A0D13';
  ctx.fillRect(pad, pad, W - pad * 2, H - pad * 2);

  const countries = buildWorldMapGeometry();
  const mapTop = pad + 100;
  const mapW = W - pad * 2 - 40;
  const mapH = H - pad * 2 - 170;
  const scale = Math.min(mapW / WORLD_MAP_WIDTH, mapH / WORLD_MAP_HEIGHT);
  const offsetX = pad + (W - pad * 2 - WORLD_MAP_WIDTH * scale) / 2;
  const offsetY = mapTop + (mapH - WORLD_MAP_HEIGHT * scale) / 2;

  const loaded = {};
  await Promise.all(
    countries.map(async (c) => {
      const st = countriesState[c.id];
      const photos = photosByScope[c.scopeKey] || [];
      const cover = (st?.coverPhotoId && photosById[st.coverPhotoId]) || photos[0] || null;
      if (cover) {
        loaded[c.id] = await loadImage(cover.dataUrl || cover.thumbUrl);
      }
    })
  );

  let visitedCount = 0;

  ctx.save();
  ctx.translate(offsetX, offsetY);
  ctx.scale(scale, scale);

  for (const c of countries) {
    const st = countriesState[c.id];
    const photos = photosByScope[c.scopeKey] || [];
    const visited =
      (c.id === '604' && peruVisitedCount > 0) ||
      Boolean(st?.visited || photos.length > 0 || (st?.cities || []).length > 0);
    if (visited) visitedCount++;
    const img = loaded[c.id];
    const p2d = new Path2D(c.d);

    ctx.save();
    ctx.fillStyle = visited ? c.meta.color : '#A7B0BF';
    ctx.fill(p2d);
    if (img) {
      ctx.clip(p2d);
      drawCoverImage(ctx, img, c.bounds[0][0], c.bounds[0][1], c.bw, c.bh);
    }
    ctx.restore();

    ctx.strokeStyle = '#0A0D13';
    ctx.lineWidth = 0.7;
    ctx.stroke(p2d);
  }
  ctx.restore();

  // Header inside frame
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 44px "Fraunces", Georgia, serif';
  ctx.fillText(`Mapa Mundial de ${profile.travelerName || 'Viajes'}`, pad + 44, pad + 56);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#F6E2B3';
  ctx.font = '700 30px "Plus Jakarta Sans", sans-serif';
  const pct = ((visitedCount / countries.length) * 100).toFixed(1);
  ctx.fillText(`${visitedCount} / ${countries.length} países · ${pct}% del mundo`, W - pad - 44, pad + 56);

  if (watermark) {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(148,163,184,0.6)';
    ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Creado gratis en viajes.atpdev.dev', W / 2, H - pad - 24);
  }

  const slug = (profile.travelerName || 'mundo').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return triggerDownload(canvas, `Mapa-Mundial-Viajes-${slug}.png`, 'Mi Mapa Mundial de Viajes');
}

