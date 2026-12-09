import saveAsPkg from 'file-saver';
const saveAs = saveAsPkg?.saveAs || saveAsPkg;

const LIGHT_TEMPLATE_IDS = new Set([
    'forgive-cats',
    'forgive-me-cats',
    'forgive-penguins',
    'forgive-me-penguins',
    'perdon-penguins',
    'friends-request',
    'be-friends',
    'ruleta-love',
    'love-cert',
    'love-certificate',
    'vitamins',
    'love-vitamins',
    'our-year',
    'our-year-collage',
    'christmas',
    'christmas-tree',
    'christmas-tree-photos',
]);

const DEFAULT_FALLBACK_PHOTO_SVG =
    'data:image/svg+xml;charset=utf-8,' +
    encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">' +
        '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ff4d94"/><stop offset="100%" stop-color="#7c1d6f"/></linearGradient></defs>' +
        '<rect width="400" height="400" fill="url(#g)"/>' +
        '<circle cx="200" cy="200" r="110" fill="rgba(255,255,255,0.14)"/>' +
        '<text x="200" y="222" font-size="96" text-anchor="middle" fill="#fff">💖</text></svg>'
    );

const DEFAULT_AUDIO_URL = 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3';

const escapeHtml = (value) =>
    String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

const escapeHtmlAttrUrl = (value) =>
    String(value ?? '')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

const escapeJsString = (value) =>
    String(value ?? '')
        .replace(/\\/g, '\\\\')
        .replace(/\r\n|\r|\n/g, '\\n')
        .replace(/'/g, "\\'")
        .replace(/"/g, '\\"')
        .replace(/</g, '\\u003C')
        .replace(/>/g, '\\u003E')
        .replace(/\u2028/g, '\\u2028')
        .replace(/\u2029/g, '\\u2029');

const fixImageUrl = (url) => {
    if (!url || typeof url !== 'string') return '';
    const trimmed = url.trim();

    if (trimmed.includes('drive.google.com')) {
        const match =
            trimmed.match(/\/d\/([a-zA-Z0-9_-]+)/) ||
            trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) ||
            trimmed.match(/id=([a-zA-Z0-9_-]+)/);
        if (match) {
            return `https://drive.google.com/thumbnail?id=${match[1]}&sz=w1000`;
        }
    }

    if (
        trimmed.includes('imgur.com') &&
        !trimmed.includes('i.imgur.com') &&
        !trimmed.endsWith('.jpg') &&
        !trimmed.endsWith('.png') &&
        !trimmed.endsWith('.webp')
    ) {
        const id = trimmed.split('/').filter(Boolean).pop();
        if (id && /^[a-zA-Z0-9]+$/.test(id)) return `https://i.imgur.com/${id}.jpg`;
    }

    if (trimmed.includes('google.com/imgres')) {
        const match = trimmed.match(/imgurl=(.+?)&/);
        if (match) {
            try {
                return decodeURIComponent(match[1]);
            } catch {
                return trimmed;
            }
        }
    }

    if (trimmed.includes('onedrive.live.com') && trimmed.includes('embed')) {
        return trimmed.replace('embed', 'download');
    }

    return trimmed;
};

const sanitizeUrl = (rawUrl, kind = 'image') => {
    if (!rawUrl || typeof rawUrl !== 'string') return '';
    const trimmed = rawUrl.trim();
    if (!trimmed) return '';

    if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
    if (trimmed.startsWith('./') || trimmed.startsWith('../')) return trimmed;
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    if (trimmed.startsWith('blob:')) return trimmed;

    if (kind === 'image' && /^data:image\/(?:png|jpe?g|gif|webp|avif|bmp);base64,/i.test(trimmed)) {
        return trimmed;
    }
    if (kind === 'audio' && /^data:audio\/[a-z0-9.+-]+(?:;[^,]*)?;base64,/i.test(trimmed)) {
        return trimmed;
    }

    return '';
};

const extractYoutubeId = (url) => {
    if (!url || typeof url !== 'string') return '';
    const trimmed = url.trim();
    if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
    const regExp = /^.*(youtu\.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=|shorts\/)([^#&?]*).*/;
    const match = trimmed.match(regExp);
    return match && /^[a-zA-Z0-9_-]{11}$/.test(match[2]) ? match[2] : '';
};

const TemplateEngine = {
    render: (templateHtml, data = {}) => {
        if (!templateHtml || typeof templateHtml !== 'string') return '';
        let finalHtml = templateHtml
            // Never let external CDN confetti/YouTube scripts block inline onclick handlers on slow networks
            .replace(
                /<script(\s+src="https:\/\/(?:cdn\.jsdelivr\.net\/npm\/canvas-confetti[^"]*|www\.youtube\.com\/iframe_api)")><\/script>/gi,
                '<script async$1></script>'
            );

        const tid = data.t || data.templateId || '';
        const isLightTheme = LIGHT_TEMPLATE_IDS.has(tid);

        // Preserve each template's own color palette while blocking Android/WebView forced inversion
        const colorSchemeMeta = isLightTheme
            ? `
    <meta name="color-scheme" content="light only">
    <style>:root { color-scheme: light only; }</style>
    <script>window.confetti = window.confetti || function(){};</script>
        `
            : `
    <meta name="color-scheme" content="dark only">
    <style>:root { color-scheme: dark only; } html { background-color: #05020a; }</style>
    <script>window.confetti = window.confetti || function(){};</script>
        `;

        if (finalHtml.includes('</head>')) {
            finalHtml = finalHtml.replace('</head>', () => colorSchemeMeta + '</head>');
        } else if (finalHtml.includes('<head>')) {
            finalHtml = finalHtml.replace('<head>', () => '<head>' + colorSchemeMeta);
        }

        const imageAllowed = data.hasImage !== false;
        const imageSrc = imageAllowed ? sanitizeUrl(fixImageUrl(data.img || data.imageSrc || ''), 'image') : '';
        const imageSrc2 = imageAllowed ? sanitizeUrl(fixImageUrl(data.img2 || data.imageSrc2 || ''), 'image') : '';

        const hasAudioFlag = Boolean(data.hasAudio || data.audio);
        const rawAudioSrc =
            data.audioOption === 'default' ? DEFAULT_AUDIO_URL : (data.audioSrc || data.asrc || '');
        const audioSrc = hasAudioFlag ? sanitizeUrl(rawAudioSrc, 'audio') : '';

        const ytId =
            hasAudioFlag && (data.audioOption === 'youtube' || data.yt || (!data.audioOption && data.youtubeUrl))
                ? extractYoutubeId(data.yt || data.youtubeUrl || '')
                : '';

        const extraText = data.extraText || data.et || '';
        const extraText2 = data.extraText2 || data.et2 || '';
        const startDate = data.startDate || data.sd || '';
        const driveFolder = sanitizeUrl(data.driveFolderUrl || data.df || '', 'link');

        const introMap = {
            birthday: { emoji: '🎂', title: '¡Feliz Cumpleaños!' },
            'birthday-classic': { emoji: '🎂', title: '¡Feliz Cumpleaños!' },
            'christmas-tree': { emoji: '🎄', title: '¡Feliz Navidad!' },
            'christmas-tree-photos': { emoji: '🎄', title: '¡Feliz Navidad!' },
            'christmas-gifts': { emoji: '🎄', title: '¡Feliz Navidad!' },
            'new-year': { emoji: '🥂', title: '¡Feliz Año Nuevo!' },
            'new-year-gala': { emoji: '🥂', title: '¡Feliz Año Nuevo!' },
            pocoyo: { emoji: '🕺', title: '¡A Bailar!' },
            'soccer-card': { emoji: '⚽', title: '¡Tu Ficha Pro!' },
        };
        const introConfig = introMap[tid] || { emoji: '🎁', title: '¡Tienes un regalo especial!' };

        // Check if template already owns its intro/splash overlay
        const hasOwnIntro =
            finalHtml.includes('id="intro-overlay"') ||
            finalHtml.includes('id="intro-wall"') ||
            finalHtml.includes('id="intro"') ||
            finalHtml.includes('id="wall"') ||
            finalHtml.includes('id="splash-wall"') ||
            finalHtml.includes('id="welcome-overlay"') ||
            finalHtml.includes('id="start-overlay"');

        if (!hasOwnIntro) {
            const giftStyle = `
    <style>
        #magic-gift-overlay {
            position: fixed; top: 0; left: 0; width: 100%; height: 100%;
            background: linear-gradient(135deg, #0f0c29, #302b63, #24243e);
            z-index: 99999; display: flex; flex-direction: column;
            justify-content: center; align-items: center; cursor: pointer;
            transition: opacity 0.8s cubic-bezier(0.4, 0, 0.2, 1);
            color: white; font-family: 'Outfit', sans-serif;
        }
        #magic-gift-overlay.hidden { opacity: 0; pointer-events: none; }
        .gift-emoji {
            font-size: clamp(5rem, 15vw, 8rem);
            filter: drop-shadow(0 0 20px rgba(255, 77, 148, 0.5));
            animation: giftBounce 2s infinite ease-in-out;
            display: flex; justify-content: center; align-items: center;
        }
        @keyframes giftBounce {
            0%, 100% { transform: translateY(0) rotate(0); }
            50% { transform: translateY(-20px) rotate(5deg); }
        }
        .gift-title {
            margin-top: 2rem; font-size: 1.8rem; font-weight: 800;
            background: linear-gradient(135deg, #fff, #ff4d94);
            -webkit-background-clip: text; -webkit-text-fill-color: transparent;
            text-align: center; padding: 0 20px;
        }
        .gift-hint {
            margin-top: 1rem; color: rgba(255,255,255,0.6);
            letter-spacing: 4px; font-size: 0.9rem; font-weight: 700;
            animation: giftPulse 1.5s infinite;
        }
        @keyframes giftPulse { 0%, 100% { opacity: 0.5; } 50% { opacity: 1; } }
    </style>`;

            const giftHtml = `
    <div id="magic-gift-overlay" onclick="openMagicGift()">
        <div class="gift-emoji">${introConfig.emoji}</div>
        <h2 class="gift-title">${introConfig.title}</h2>
        <div class="gift-hint">TOCA PARA ABRIR ✨</div>
    </div>`;

            const giftScript = `
    <script async src="https://cdn.jsdelivr.net/npm/canvas-confetti@1.6.0/dist/confetti.browser.min.js"></script>
    <script>
        function openMagicGift() {
            const overlay = document.getElementById('magic-gift-overlay');
            if (!overlay) return;

            if (typeof confetti === 'function') {
                confetti({
                    particleCount: 150,
                    spread: 70,
                    origin: { y: 0.6 },
                    colors: ['#ff4d94', '#ff00ff', '#ffd700']
                });
            }

            overlay.classList.add('hidden');
            setTimeout(() => overlay.remove(), 1000);

            if (typeof startApp === 'function') startApp();
            if (typeof openBox === 'function') openBox();
            if (typeof ignite === 'function') ignite();
            if (typeof startSurprise === 'function') startSurprise();
            if (typeof startExperience === 'function') startExperience();

            const hasAudioSetting = ${hasAudioFlag ? 'true' : 'false'};
            const tryPlay = () => {
                if (!hasAudioSetting) return;
                if (window.ytPlayer && typeof window.ytPlayer.playVideo === 'function') {
                    window.ytPlayer.playVideo();
                }
                const audios = [
                    document.getElementById('bg-audio'),
                    document.getElementById('player'),
                    document.getElementById('core-player'),
                    document.querySelector('audio')
                ].filter(Boolean);

                audios.forEach(a => {
                    if (a.paused && a.getAttribute('src')) a.play().catch(() => {});
                });
            };

            tryPlay();
            setTimeout(tryPlay, 500);
            setTimeout(tryPlay, 1500);
        }
    </script>`;

            finalHtml = finalHtml
                .replace('</head>', () => giftStyle + '</head>')
                .replace('<body>', () => '<body>' + giftHtml)
                .replace('</body>', () => giftScript + '</body>');
        }

        // Dynamic Items (shared between collages, 3D cube, and flipbooks)
        const itemsList = Array.isArray(data.items)
            ? data.items
            : Array.isArray(data.it)
                ? data.it
                : [];

        const urlTokenSet = new Set([
            'audio_src',
            'image_src',
            'imagen_src',
            'sc_img',
            'img2',
            'image_src_2',
            'drive_folder',
            'vitamina_a_img',
            'vitamina_b_img',
            'vitamina_c_img',
            'vitamina_d_img',
        ]);
        const multilineTextSet = new Set([
            'message',
            'vitamina_a_msg',
            'vitamina_b_msg',
            'vitamina_c_msg',
            'vitamina_d_msg',
        ]);

        const tokens = {
            name: data.name || '',
            sender: data.sender || '',
            message: data.message || '',
            extra_text: extraText,
            extra: extraText,
            extra_text_2: extraText2,
            extra_2: extraText2,
            start_date: startDate,
            startDate: startDate,
            template_title: introConfig.title.toUpperCase(),

            audio_src: audioSrc,
            youtube_id: ytId,
            audio_display: hasAudioFlag ? 'block' : 'none',
            has_audio: hasAudioFlag ? 'true' : 'false',

            image_src: imageSrc,
            imagen_src: imageSrc,
            sc_img: imageSrc,
            img2: imageSrc2,
            image_src_2: imageSrc2,
            image_display: imageSrc ? 'block' : 'none',
            extra_display: extraText ? 'block' : 'none',
            drive_folder: driveFolder,

            // Vitaminas Amor
            vitamina_a_text: data.vitamina_a_text || data.va_text || data.va_t || '',
            vitamina_a_msg: data.vitamina_a_msg || data.va_msg || data.va_m || '',
            vitamina_a_emoji: data.vitamina_a_emoji || data.va_emoji || data.va_e || '',
            vitamina_a_img: sanitizeUrl(fixImageUrl(data.vitamina_a_img || data.va_img || data.va_i || ''), 'image'),
            vitamina_a_img_display: (data.vitamina_a_img || data.va_img || data.va_i) ? 'block' : 'none',

            vitamina_b_text: data.vitamina_b_text || data.vb_text || data.vb_t || '',
            vitamina_b_msg: data.vitamina_b_msg || data.vb_msg || data.vb_m || '',
            vitamina_b_emoji: data.vitamina_b_emoji || data.vb_emoji || data.vb_e || '',
            vitamina_b_img: sanitizeUrl(fixImageUrl(data.vitamina_b_img || data.vb_img || data.vb_i || ''), 'image'),
            vitamina_b_img_display: (data.vitamina_b_img || data.vb_img || data.vb_i) ? 'block' : 'none',

            vitamina_c_text: data.vitamina_c_text || data.vc_text || data.vc_t || '',
            vitamina_c_msg: data.vitamina_c_msg || data.vc_msg || data.vc_m || '',
            vitamina_c_emoji: data.vitamina_c_emoji || data.vc_emoji || data.vc_e || '',
            vitamina_c_img: sanitizeUrl(fixImageUrl(data.vitamina_c_img || data.vc_img || data.vc_i || ''), 'image'),
            vitamina_c_img_display: (data.vitamina_c_img || data.vc_img || data.vc_i) ? 'block' : 'none',

            vitamina_d_text: data.vitamina_d_text || data.vd_text || data.vd_t || '',
            vitamina_d_msg: data.vitamina_d_msg || data.vd_msg || data.vd_m || '',
            vitamina_d_emoji: data.vitamina_d_emoji || data.vd_emoji || data.vd_e || '',
            vitamina_d_img: sanitizeUrl(fixImageUrl(data.vitamina_d_img || data.vd_img || data.vd_i || ''), 'image'),
            vitamina_d_img_display: (data.vitamina_d_img || data.vd_img || data.vd_i) ? 'block' : 'none',

            // Tarjeta Futbolista
            sc_rating: data.soccer_rating || data.sr || '82',
            sc_pos: data.soccer_pos || data.sp || 'ST',
            sc_name: data.soccer_name || data.sn || 'Messi',
            sc_info: data.soccer_info || data.si || '',
            sc_flag: String(data.soccer_flag || data.sf || '').replace(/[^a-zA-Z0-9-]/g, '').toLowerCase(),
            sc_pac: data.soccer_pac || data.sa || '0',
            sc_sho: data.soccer_sho || data.ss || '0',
            sc_pas: data.soccer_pas || data.sl || '0',
            sc_dri: data.soccer_dri || data.sdr || '0',
            sc_def: data.soccer_def || data.se || '0',
            sc_phy: data.soccer_phy || data.sy || '0',
        };

        // Pre-populate cyclic item_0_url .. item_24_url (eliminates broken placeholders when fewer photos uploaded)
        const maxGallerySlots = 25;
        for (let idx = 0; idx < maxGallerySlots; idx++) {
            const url =
                itemsList.length > 0
                    ? sanitizeUrl(fixImageUrl(itemsList[idx % itemsList.length]?.content || ''), 'image')
                    : '';
            tokens[`item_${idx}_url`] = url;
            tokens[`item_${idx}`] = url;
            urlTokenSet.add(`item_${idx}_url`);
            urlTokenSet.add(`item_${idx}`);
        }
        itemsList.forEach((item, idx) => {
            if (idx >= maxGallerySlots) {
                const url = sanitizeUrl(fixImageUrl(item?.content || ''), 'image');
                tokens[`item_${idx}_url`] = url;
                tokens[`item_${idx}`] = url;
                urlTokenSet.add(`item_${idx}_url`);
                urlTokenSet.add(`item_${idx}`);
            }
        });

        // Include any extra scalar keys passed directly in data
        const skipExtraKeys = new Set([
            'audioSrc', 'audioFile', 'hasAudio', 'hasImage', 'audio', 'audioOption',
            'items', 'it', 'asrc', 'img', 'img2', 'imageSrc', 'imageSrc2',
            'et', 'et2', 'extraText', 'extraText2', 'sd', 'startDate',
            'df', 'driveFolderUrl', 'html', 'dynamic_pages', 'item_1_content',
        ]);
        Object.keys(data).forEach((key) => {
            if (skipExtraKeys.has(key) || Object.prototype.hasOwnProperty.call(tokens, key)) return;
            if (data[key] !== undefined && data[key] !== null && typeof data[key] !== 'object') {
                tokens[key] = String(data[key]);
            }
        });

        // Context-aware token substitution: escape JS string literals inside <script>, HTML text/URLs outside
        const parts = finalHtml.split(/(<script\b[^>]*>[\s\S]*?<\/script>)/gi);
        let inBodyHtml = false;
        finalHtml = parts
            .map((part, idx) => {
                if (idx % 2 === 1) {
                    return part.replace(/{{\s*([a-zA-Z0-9_]+)\s*}}/g, (full, key) => {
                        if (key === 'dynamic_pages' || key === 'item_1_content') return full;
                        if (!Object.prototype.hasOwnProperty.call(tokens, key)) return '';
                        return escapeJsString(tokens[key]);
                    });
                }

                const result = part.replace(/{{\s*([a-zA-Z0-9_]+)\s*}}/g, (full, key) => {
                    if (key === 'dynamic_pages' || key === 'item_1_content') return full;
                    if (!Object.prototype.hasOwnProperty.call(tokens, key)) return '';
                    const val = tokens[key];
                    if (urlTokenSet.has(key)) return escapeHtmlAttrUrl(val);
                    const escaped = escapeHtml(val);
                    if (inBodyHtml && multilineTextSet.has(key)) {
                        return escaped.replace(/\r\n|\r|\n/g, '<br>');
                    }
                    return inBodyHtml ? escaped : escaped.replace(/\r\n|\r|\n/g, ' ');
                });

                if (/<body\b/i.test(part)) inBodyHtml = true;
                return result;
            })
            .join('');

        // Dynamic book pages (must run after scalar substitution so captions cannot expand {{tokens}})
        const isBookWithStatic = tid === 'marvel-book' || tid === 'book-love';
        const parsedOffset = parseInt(data.pageOffset, 10);
        const itemsOffset = isBookWithStatic
            ? Math.max(Number.isFinite(parsedOffset) ? parsedOffset : 5, 5)
            : (Number.isFinite(parsedOffset) ? parsedOffset : 2);

        if (itemsList.length > 0) {
            let dynamicHtml = '';
            let firstItemHtml = '';

            itemsList.forEach((item, index) => {
                let itemHtml = '';
                if (item && item.type === 'image') {
                    const frameClass = tid === 'marvel-book' ? 'pixel-frame' : 'photo-frame';
                    const processedItemSrc = escapeHtmlAttrUrl(
                        sanitizeUrl(fixImageUrl(item.content || ''), 'image') || DEFAULT_FALLBACK_PHOTO_SVG
                    );
                    itemHtml = `
                        <div class="${frameClass}">
                            <img src="${processedItemSrc}" alt="Foto ${index + 1}">
                        </div>
                    `;
                } else {
                    const safeContent = escapeHtml(item?.content || '...').replace(/\r\n|\r|\n/g, '<br>');
                    if (tid === 'marvel-book') {
                        itemHtml = `<div class="comic-text" style="font-size: 1.3rem; padding: 15px 25px; max-width: 85%; margin: 0 auto;">${safeContent}</div>`;
                    } else {
                        itemHtml = `<p style="font-size: 1.3rem; line-height: 1.6; text-align: center; max-width: 90%; color: #333; margin: 0 auto;">${safeContent}</p>`;
                    }
                }

                if (index === 0 && !isBookWithStatic && !data.pageOffset) {
                    firstItemHtml = itemHtml;
                } else {
                    const actualPageNum = isBookWithStatic || data.pageOffset ? index + itemsOffset : index + 2;
                    dynamicHtml += `
                        <div class="page page${actualPageNum}" id="page${actualPageNum}">
                            <div class="front inner-page">${itemHtml}</div>
                            <div class="back inner-page decorative-back">
                                <div class="logo-back">❤️</div>
                            </div>
                        </div>
                    `;
                }
            });

            finalHtml = finalHtml
                .replace(/{{item_1_content}}/g, () => firstItemHtml)
                .replace(/{{dynamic_pages}}/g, () => dynamicHtml);
        } else {
            finalHtml = finalHtml
                .replace(/{{item_1_content}}/g, () => '')
                .replace(/{{dynamic_pages}}/g, () => '');
        }

        return finalHtml;
    },

    generate: (shareUrl, data = {}, renderedHtml = null) => {
        const safeFileSlug = (data.name || 'sorpresa')
            .toString()
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '') || 'sorpresa';

        if (renderedHtml && typeof renderedHtml === 'string') {
            const blob = new Blob([renderedHtml], { type: 'text/html;charset=utf-8' });
            saveAs(blob, `mensaje-magico-${safeFileSlug}.html`);
            return;
        }

        const safeName = escapeHtml(data.name || 'Alguien especial');
        const safeSender = escapeHtml(data.sender || 'Con cariño');
        const safeHref = escapeHtmlAttrUrl(sanitizeUrl(shareUrl, 'link') || 'https://magic.atpdev.dev/');
        const safeJsUrl = escapeJsString(sanitizeUrl(shareUrl, 'link') || 'https://magic.atpdev.dev/');

        const redirectorHtml = `<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Mensaje Mágico para ${safeName}</title>
    <meta property="og:type" content="website" />
    <meta property="og:title" content="InteractivoMagic | Un mensaje para ${safeName}" />
    <meta property="og:description" content="Haz clic para abrir tu sorpresa interactiva de parte de ${safeSender} ✨" />
    <meta property="og:image" content="https://magic.atpdev.dev/og-image.png" />
    <style>
        body {
            background: #0a0514;
            color: white;
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            height: 100vh;
            margin: 0;
            text-align: center;
        }
        .container {
            padding: 2rem;
            background: rgba(255, 255, 255, 0.05);
            backdrop-filter: blur(10px);
            border-radius: 24px;
            border: 1px solid rgba(255, 255, 255, 0.1);
            box-shadow: 0 20px 50px rgba(0,0,0,0.5);
            max-width: 400px;
            width: 90%;
        }
        h1 { color: #ff4d94; margin-bottom: 0.5rem; }
        p { color: rgba(255,255,255,0.7); line-height: 1.6; }
        .btn {
            display: inline-block;
            margin-top: 1.5rem;
            padding: 12px 24px;
            background: #ff4d94;
            color: white;
            text-decoration: none;
            border-radius: 12px;
            font-weight: bold;
            transition: transform 0.2s;
        }
        .btn:active { transform: scale(0.95); }
        .loader {
            width: 40px;
            height: 40px;
            border: 4px solid rgba(255,255,255,0.1);
            border-left-color: #ff4d94;
            border-radius: 50%;
            animation: spin 1s linear infinite;
            margin: 1.5rem auto;
        }
        @keyframes spin { to { transform: rotate(360deg); } }
    </style>
    <script>
        setTimeout(() => {
            window.location.href = "${safeJsUrl}";
        }, 1500);
    </script>
</head>
<body>
    <div class="container">
        <h1>✨ InteractivoMagic ✨</h1>
        <p>Preparando tu sorpresa de parte de <strong>${safeSender}</strong>...</p>
        <div class="loader"></div>
        <p style="font-size: 0.9rem; margin-top: 1rem;">Si no eres redirigido, haz clic en el botón:</p>
        <a href="${safeHref}" class="btn">Abrir Sorpresa ❤️</a>
    </div>
</body>
</html>`;

        const blob = new Blob([redirectorHtml], { type: 'text/html;charset=utf-8' });
        saveAs(blob, `mensaje-magico-${safeFileSlug}.html`);
    }
};

export default TemplateEngine;
