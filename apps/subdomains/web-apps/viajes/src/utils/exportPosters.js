import { buildCountryMapGeometry } from '../components/CountryPhotoMap';
import { selectStoryRegions } from '../components/CountryStoryGrid';
import { buildWorldMapGeometry, WORLD_MAP_WIDTH, WORLD_MAP_HEIGHT } from '../components/WorldScratchMap';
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

  const panX = ((crop.x ?? 50) - 50) / 50;
  const panY = ((crop.y ?? 50) - 50) / 50;
  const dx = x - (drawW - w) * 0.5 - panX * (drawW - w) * 0.5;
  const dy = y - (drawH - h) * 0.5 - panY * (drawH - h) * 0.5;
  ctx.drawImage(img, dx, dy, drawW, drawH);
}

function slugify(str) {
  return String(str || 'mapa')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

async function triggerDownload(canvas, filename, shareTitle) {
  return saveOrShareCanvasPNG(canvas, filename, shareTitle);
}

/**
 * Exports a high-resolution print-ready Framed Country Photo Map PNG for ANY of the 176 countries.
 */
export async function exportCountryPosterPNG({
  countryData,
  profile,
  regionsState,
  photosById,
  photosByScope,
  watermark = true,
}) {
  const geom = buildCountryMapGeometry(countryData);
  const { width: mapW, height: mapH, footerH, features } = geom;
  const isPeru = Boolean(countryData?.isCuratedPeru);
  const isDense = features.length > 45;

  // High-res target dimensions scaled cleanly from map aspect ratio
  const targetMax = watermark ? 2200 : 3000;
  const aspect = mapW / mapH;
  let W, H;
  if (aspect >= 1) {
    W = targetMax;
    H = Math.round(targetMax / aspect);
  } else {
    H = targetMax;
    W = Math.round(targetMax * aspect);
  }

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const isObsidian = profile.mapSurface === 'obsidian';
  const frameStyle = profile.frameStyle || 'oak';
  const pad = frameStyle === 'none' ? 0 : Math.round(Math.min(W, H) * 0.036);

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

  ctx.fillStyle = isObsidian ? '#0C0F16' : '#FBFAF7';
  ctx.fillRect(pad, pad, W - pad * 2, H - pad * 2);

  ctx.strokeStyle = isObsidian ? 'rgba(255,255,255,0.1)' : 'rgba(20,25,35,0.1)';
  ctx.lineWidth = 2;
  ctx.strokeRect(pad + 40, pad + 40, W - (pad + 40) * 2, H - (pad + 40) * 2);

  const innerW = W - pad * 2;
  const innerH = H - pad * 2;
  const scale = Math.min(innerW / mapW, innerH / mapH);
  const offsetX = pad + (innerW - mapW * scale) / 2;
  const offsetY = pad + (innerH - mapH * scale) / 2;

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
  ctx.shadowOffsetY = 9;
  ctx.fillStyle = isObsidian ? '#192030' : '#EAE8E1';
  for (const f of features) {
    ctx.fill(new Path2D(f.d));
  }
  ctx.restore();

  let visitedCount = 0;
  let totalPlaces = 0;
  let totalPhotos = 0;

  for (const f of features) {
    const region = regionsState[f.scopeKey];
    const regPhotos = photosByScope[f.scopeKey] || [];
    const img = loadedCovers[f.id];
    const visited = Boolean(
      region?.visited || regPhotos.length > 0 || (region?.visitedDistricts?.length || 0) > 0
    );
    if (visited) visitedCount++;
    totalPlaces += region?.visitedDistricts?.length || 0;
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
    ctx.lineWidth = img ? 1.5 : isDense ? 0.85 : 1.15;
    ctx.lineJoin = 'round';
    ctx.stroke(path2d);
  }

  // Labels
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const f of features) {
    if (isPeru && f.id === '07') continue;
    const minW = isPeru ? 0 : isDense ? 46 : 36;
    const minH = isPeru ? 0 : isDense ? 20 : 16;
    if (!isPeru && (f.bw < minW || f.bh < minH)) continue;

    const region = regionsState[f.scopeKey];
    const regPhotos = photosByScope[f.scopeKey] || [];
    const hasPhoto = Boolean(loadedCovers[f.id]);
    const visited = Boolean(region?.visited || regPhotos.length > 0);
    const lx = f.cx + (f.meta.labelOffset?.dx || 0);
    const ly = f.cy + (f.meta.labelOffset?.dy || 0);
    const rawLabel = f.meta.name.replace(/\s*\([^)]+\)\s*/g, '').trim();
    const shortLabel = rawLabel.length > 16 && f.bw < 95 ? `${rawLabel.slice(0, 14)}…` : rawLabel;
    const isSmall = f.bw < 68 || f.bh < 42;
    const fontSize =
      isPeru && f.id === '16' ? 14 : isSmall ? (isDense ? 7.5 : 8.5) : f.bw > 140 ? 11.5 : 10;

    ctx.font = `${hasPhoto || visited ? 700 : 600} ${fontSize}px "Plus Jakarta Sans", sans-serif`;
    if (hasPhoto) {
      ctx.strokeStyle = 'rgba(12,15,20,0.78)';
      ctx.lineWidth = 3;
      ctx.strokeText(shortLabel.toUpperCase(), lx, ly);
      ctx.fillStyle = '#FFFFFF';
    } else {
      ctx.fillStyle = visited ? '#FFFFFF' : isObsidian ? '#94A3B8' : '#4B5260';
    }
    ctx.fillText(shortLabel.toUpperCase(), lx, ly);
  }

  const pct = features.length ? Math.round((visitedCount / features.length) * 100) : 0;

  if (isPeru) {
    // Peru Callao Callout Circle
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

    // Peru Engraved Signature Medallion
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
    ctx.fillText(`PERÚ • ${pct}%`, 0, 54);
    ctx.restore();

    ctx.fillStyle = isObsidian ? '#CBD5E1' : '#334155';
    ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`${visitedCount} / 25 REGIONES`, 595, 916);
    ctx.fillStyle = '#64748B';
    ctx.font = '500 9.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`${totalPlaces} distritos · ${totalPhotos} recuerdos`, 595, 933);
  } else {
    // Universal Museum Footer Strip
    const fy = mapH - footerH;
    ctx.strokeStyle = isObsidian ? 'rgba(255,255,255,0.14)' : 'rgba(20,25,35,0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(54, fy + 10);
    ctx.lineTo(mapW - 54, fy + 10);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = isObsidian ? '#94A3B8' : '#64748B';
    ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
    ctx.fillText((profile.mapPrefix || 'LOS VIAJES DE').toUpperCase(), 58, fy + 44);

    ctx.fillStyle = isObsidian ? '#FFFFFF' : '#141923';
    ctx.font = '700 42px "Caveat", cursive';
    ctx.fillText(profile.travelerName || 'Viajero', 58, fy + 84);

    ctx.textAlign = 'right';
    ctx.fillStyle = isObsidian ? '#FFFFFF' : '#141923';
    ctx.font = '600 24px "Fraunces", Georgia, serif';
    ctx.fillText((countryData?.name || '').toUpperCase(), mapW - 58, fy + 48);

    ctx.fillStyle = isObsidian ? '#D4AF6A' : '#986F33';
    ctx.font = '700 11.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(
      `${visitedCount} / ${features.length} ${(countryData?.divisionLabel || 'regiones').toUpperCase()} • ${pct}%`,
      mapW - 58,
      fy + 74
    );

    ctx.fillStyle = '#64748B';
    ctx.font = '500 10px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`${totalPlaces} lugares · ${totalPhotos} recuerdos`, mapW - 58, fy + 92);
  }

  if (watermark) {
    ctx.textAlign = 'center';
    ctx.fillStyle = isObsidian ? 'rgba(148,163,184,0.65)' : 'rgba(100,116,139,0.65)';
    ctx.font = '600 9px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('viajes.atpdev.dev', mapW / 2, mapH - 14);
  }

  ctx.restore();

  const countrySlug = slugify(countryData?.name || 'pais');
  const nameSlug = slugify(profile.travelerName || 'viajero');
  return triggerDownload(
    canvas,
    `Cuadro-Mapa-${countrySlug}-${nameSlug}.png`,
    `Mapa de ${countryData?.name || 'Viajes'} — ${profile.travelerName || 'Viajero'}`
  );
}

/**
 * Exports a vertical 1080×1920 Instagram / TikTok Story PNG ("MI {PAÍS} recorrido") for ANY country!
 */
export async function exportCountryStoryPNG({
  countryData,
  displayRegions = null,
  profile,
  regionsState,
  photosById,
  photosByScope,
  watermark = true,
}) {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#07090D';
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(W / 2, 160, 20, W / 2, 160, 480);
  glow.addColorStop(0, 'rgba(212, 175, 106, 0.22)');
  glow.addColorStop(1, 'rgba(7, 9, 13, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, 650);

  // Mountain Crest
  ctx.save();
  ctx.translate(W / 2 - 90, 122);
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

  const allRegions = countryData?.regionsList || [];
  const regionsToDraw = (
    Array.isArray(displayRegions) && displayRegions.length > 0
      ? displayRegions
      : selectStoryRegions(allRegions, regionsState, photosByScope, 'story25')
  ).slice(0, 56); // Keep Story export crisp & readable

  const storyTitle = countryData?.isCuratedPeru
    ? profile.storyTitle || 'MI PERÚ'
    : `MI ${(countryData?.name || '').toUpperCase()}`;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFFFFF';
  const titleFontSize = storyTitle.length > 16 ? 60 : storyTitle.length > 11 ? 72 : 84;
  ctx.font = `600 ${titleFontSize}px "Fraunces", Georgia, serif`;
  ctx.fillText(storyTitle, W / 2, 244);

  ctx.fillStyle = '#F2E9D8';
  ctx.font = '700 84px "Caveat", cursive';
  ctx.fillText('recorrido', W / 2, 312);

  const loaded = {};
  await Promise.all(
    regionsToDraw.map(async (r) => {
      const st = regionsState[r.scopeKey];
      const photos = photosByScope[r.scopeKey] || [];
      const cover = (st?.coverPhotoId && photosById[st.coverPhotoId]) || photos[0] || null;
      if (cover) {
        loaded[r.id] = await loadImage(cover.dataUrl || cover.thumbUrl);
      }
    })
  );

  // Adaptive circle grid layout so 5..56 regions always look balanced inside 1080x1920!
  const n = regionsToDraw.length;
  const cols = n <= 9 ? 3 : n <= 16 ? 4 : n <= 35 ? 5 : 7;
  const rows = Math.ceil(n / cols);
  const marginX = cols >= 7 ? 48 : 72;
  const colGap = cols >= 7 ? 18 : 28;
  const maxAvailH = H - 415 - 190;
  const maxDiamByW = Math.floor((W - marginX * 2 - colGap * (cols - 1)) / cols);
  const labelSpace = cols >= 7 ? 50 : 78;
  const maxDiamByH = Math.floor(maxAvailH / Math.max(1, rows) - labelSpace);
  const diameter = Math.max(64, Math.min(maxDiamByW, maxDiamByH, 230));
  const radius = diameter / 2;
  const rowStep = diameter + labelSpace;
  const totalGridH = rows * rowStep - (labelSpace - 36);
  const startY = Math.max(410, Math.round(410 + (maxAvailH - totalGridH) / 2));
  const totalGridW = cols * diameter + (cols - 1) * colGap;
  const startX = Math.round((W - totalGridW) / 2);

  regionsToDraw.forEach((region, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const cx = startX + col * (diameter + colGap) + radius;
    const cy = startY + row * rowStep + radius;

    const st = regionsState[region.scopeKey];
    const photos = photosByScope[region.scopeKey] || [];
    const visited = Boolean(
      st?.visited || photos.length > 0 || (st?.visitedDistricts?.length || 0) > 0
    );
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
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (visited) {
      const g = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
      g.addColorStop(0, region.color);
      g.addColorStop(1, '#111827');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 2.8;
      ctx.stroke();

      const ck = Math.min(22, radius * 0.34);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = Math.max(4, ck * 0.28);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - ck, cy + 2);
      ctx.lineTo(cx - ck * 0.25, cy + ck * 0.78);
      ctx.lineTo(cx + ck * 1.05, cy - ck * 0.7);
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();

    const labelFont = cols >= 7 ? 17 : cols === 5 ? 23 : 26;
    const rawName = region.name.replace(/\s*\([^)]+\)\s*/g, '').trim();
    const labelText = rawName.length > 15 ? `${rawName.slice(0, 14)}…` : rawName;
    ctx.fillStyle = visited ? '#FFFFFF' : '#94A3B8';
    ctx.font = `${visited ? 600 : 500} ${labelFont}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(labelText, cx, cy + radius + (cols >= 7 ? 24 : 32));
  });

  // Total country visited count across ALL states of this country
  const totalVisited = allRegions.filter((r) => {
    const st = regionsState[r.scopeKey];
    return Boolean(
      st?.visited ||
        (photosByScope[r.scopeKey] || []).length > 0 ||
        (st?.visitedDistricts?.length || 0) > 0
    );
  }).length;
  const pct = allRegions.length ? Math.round((totalVisited / allRegions.length) * 100) : 0;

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
  ctx.font = '700 30px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    `${totalVisited}/${allRegions.length} ${countryData?.divisionLabel || 'regiones'} · ${pct}%`,
    W - 88,
    H - 94
  );

  if (watermark) {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(148,163,184,0.65)';
    ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Creado gratis en viajes.atpdev.dev', W / 2, H - 38);
  }

  const countrySlug = slugify(countryData?.name || 'pais');
  const nameSlug = slugify(profile.travelerName || 'viajero');
  return triggerDownload(
    canvas,
    `Mi-${countrySlug}-Recorrido-Story-${nameSlug}.png`,
    `Mi ${countryData?.name || 'País'} Recorrido — Story`
  );
}

/**
 * Exports a high-resolution (2400×1350) Framed Scratch-Off World Map PNG
 */
export async function exportWorldMapPNG({
  profile,
  countriesState,
  countryProgressById = {},
  photosById,
  photosByScope,
  watermark = true,
}) {
  const W = 2400;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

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
      const prog = countryProgressById[c.id];
      const cover =
        (st?.coverPhotoId && photosById[st.coverPhotoId]) ||
        photos[0] ||
        prog?.coverPhoto ||
        null;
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
    const prog = countryProgressById[c.id];
    const visited =
      Boolean(prog?.visitedRegions > 0) ||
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

  const slug = slugify(profile.travelerName || 'mundo');
  return triggerDownload(canvas, `Mapa-Mundial-Viajes-${slug}.png`, 'Mi Mapa Mundial de Viajes');
}
