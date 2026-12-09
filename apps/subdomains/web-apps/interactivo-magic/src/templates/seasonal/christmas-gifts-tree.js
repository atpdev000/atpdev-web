export const CHRISTMAS_GIFTS_TREE_TEMPLATE = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Feliz Navidad, {{name}} 🎄</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Mountains+of+Christmas:wght@700&family=Outfit:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <style>
    :root {
      --gold: #ffd86b;
      --crimson: #e12d6c;
      --cream: #fdfaf3;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: 100%;
      height: 100%;
      background: radial-gradient(ellipse 85% 65% at 50% 35%, #0c2238 0%, #050f1c 58%, #02060c 100%);
      color: var(--cream);
      font-family: 'Outfit', system-ui, sans-serif;
      overflow: hidden;
      user-select: none;
      -webkit-tap-highlight-color: transparent;
    }
    #tree3d {
      position: fixed;
      inset: 0;
      width: 100%;
      height: 100%;
      display: block;
      z-index: 1;
      cursor: grab;
      touch-action: none;
    }
    #tree3d:active { cursor: grabbing; }

    /* Top HUD */
    .hud-top {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      z-index: 5;
      padding: 16px 16px 0;
      text-align: center;
      pointer-events: none;
    }
    .pill {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 5px 14px;
      border-radius: 999px;
      background: rgba(255, 216, 107, 0.14);
      border: 1px solid rgba(255, 216, 107, 0.38);
      color: var(--gold);
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      backdrop-filter: blur(8px);
      margin-bottom: 6px;
    }
    h1 {
      font-family: 'Mountains of Christmas', cursive;
      font-size: clamp(2.1rem, 6.5vw, 3.4rem);
      line-height: 1.04;
      color: #fff8e6;
      text-shadow: 0 4px 28px rgba(255, 216, 107, 0.45), 0 2px 8px rgba(0,0,0,0.8);
    }
    .subtitle {
      margin-top: 4px;
      color: #d0e1f2;
      font-size: clamp(0.82rem, 2.2vw, 0.96rem);
      text-shadow: 0 2px 8px rgba(0,0,0,0.85);
    }
    .subtitle strong { color: var(--gold); }

    /* Interactive 3D Gifts pinned directly onto the rotating tree */
    #gifts-layer {
      position: fixed;
      inset: 0;
      z-index: 6;
      pointer-events: none;
      overflow: hidden;
    }
    .tree-gift-btn {
      position: absolute;
      left: 0;
      top: 0;
      pointer-events: auto;
      background: none;
      border: none;
      cursor: pointer;
      padding: 0;
      transform: translate(-50%, -50%);
      will-change: transform, opacity;
      transition: filter 0.2s ease;
    }
    .tree-gift-btn:hover {
      filter: brightness(1.18) drop-shadow(0 0 18px rgba(255, 216, 107, 0.95));
      z-index: 40 !important;
    }
    .gift-3d-cube {
      position: relative;
      width: 48px;
      height: 48px;
      border-radius: 12px;
      background: var(--g-bg);
      box-shadow:
        0 10px 24px rgba(0, 0, 0, 0.65),
        0 0 18px var(--g-glow),
        inset 0 2px 2px rgba(255, 255, 255, 0.45),
        inset 0 -4px 8px rgba(0, 0, 0, 0.35);
      border: 1.5px solid rgba(255, 240, 190, 0.65);
      display: flex;
      align-items: center;
      justify-content: center;
      animation: giftFloat 2.6s ease-in-out infinite;
    }
    @keyframes giftFloat {
      0%, 100% { transform: translateY(0) scale(1); }
      50% { transform: translateY(-4px) scale(1.04); }
    }
    .gift-3d-cube::before {
      content: "";
      position: absolute;
      inset: 0;
      width: 18%;
      margin: 0 auto;
      background: linear-gradient(180deg, #fff5cc 0%, #f5c445 100%);
    }
    .gift-3d-cube::after {
      content: "";
      position: absolute;
      left: 0;
      right: 0;
      height: 18%;
      top: 41%;
      background: linear-gradient(90deg, #fff5cc 0%, #f5c445 100%);
    }
    .gift-3d-lid {
      position: absolute;
      top: -7px;
      left: -4px;
      right: -4px;
      height: 14px;
      border-radius: 6px;
      background: var(--g-bg);
      border: 1px solid rgba(255, 240, 190, 0.6);
      box-shadow: 0 4px 10px rgba(0,0,0,0.45), inset 0 2px 2px rgba(255,255,255,0.45);
      transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
      z-index: 2;
    }
    .gift-3d-lid::before {
      content: "";
      position: absolute;
      inset: 0;
      width: 20%;
      margin: 0 auto;
      background: #ffe380;
    }
    .gift-3d-num {
      position: relative;
      z-index: 3;
      width: 22px;
      height: 22px;
      border-radius: 999px;
      background: rgba(7, 15, 28, 0.88);
      border: 1.5px solid #ffe380;
      color: #fff6d1;
      font-size: 0.72rem;
      font-weight: 800;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 2px 8px rgba(0,0,0,0.6);
    }
    .gift-pulse-ring {
      position: absolute;
      inset: -7px;
      border-radius: 16px;
      border: 1.5px solid rgba(255, 216, 107, 0.65);
      animation: ringPulse 2.2s ease-out infinite;
      pointer-events: none;
    }
    @keyframes ringPulse {
      0% { transform: scale(0.92); opacity: 0.9; }
      100% { transform: scale(1.38); opacity: 0; }
    }
    .tree-gift-btn.opened .gift-3d-lid {
      transform: translateY(-9px) rotate(-16deg);
    }
    .tree-gift-btn.opened .gift-pulse-ring {
      display: none;
    }
    .tree-gift-btn.opened .gift-3d-num {
      background: #10b981;
      border-color: #ffffff;
      color: #ffffff;
    }

    /* Bottom Glass Control Bar */
    .hud-bottom {
      position: fixed;
      bottom: 14px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 8;
      width: min(560px, calc(100vw - 24px));
      padding: 10px 14px;
      border-radius: 20px;
      background: rgba(6, 16, 30, 0.78);
      border: 1px solid rgba(255, 216, 107, 0.28);
      backdrop-filter: blur(12px);
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      box-shadow: 0 18px 40px rgba(0,0,0,0.55);
    }
    .hud-status {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 0.82rem;
      color: #d6e6f5;
    }
    .counter-pill {
      padding: 3px 10px;
      border-radius: 999px;
      background: rgba(255, 216, 107, 0.18);
      border: 1px solid rgba(255, 216, 107, 0.45);
      color: var(--gold);
      font-weight: 800;
      font-size: 0.76rem;
    }
    .hud-actions {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .hud-btn {
      padding: 8px 14px;
      border-radius: 999px;
      border: 1px solid rgba(255, 216, 107, 0.45);
      background: rgba(255, 216, 107, 0.16);
      color: #fff6d6;
      font-family: inherit;
      font-size: 0.8rem;
      font-weight: 700;
      cursor: pointer;
      transition: background 0.2s ease, transform 0.2s ease;
    }
    .hud-btn:hover { background: rgba(255, 216, 107, 0.3); transform: translateY(-1px); }
    .hud-btn.primary {
      background: linear-gradient(135deg, #e12d6c 0%, #b81d52 100%);
      border-color: rgba(255, 255, 255, 0.25);
      color: #ffffff;
    }

    /* Gift Reveal Modal */
    .modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 60;
      background: rgba(2, 8, 18, 0.78);
      backdrop-filter: blur(10px);
      display: none;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    .modal-backdrop.open { display: flex; }
    .modal-card {
      position: relative;
      width: 100%;
      max-width: 440px;
      border-radius: 26px;
      background: linear-gradient(160deg, rgba(19, 39, 61, 0.96) 0%, rgba(9, 20, 34, 0.98) 100%);
      border: 1px solid rgba(255, 216, 107, 0.48);
      box-shadow: 0 30px 70px rgba(0, 0, 0, 0.75), 0 0 40px rgba(255, 216, 107, 0.14);
      padding: 28px 24px 24px;
      text-align: center;
      animation: popIn 0.3s cubic-bezier(0.22, 1, 0.36, 1);
    }
    @keyframes popIn {
      from { opacity: 0; transform: translateY(18px) scale(0.92); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }
    .modal-emoji { font-size: 2.8rem; margin-bottom: 6px; }
    .modal-kicker {
      font-size: 0.74rem;
      font-weight: 700;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      color: var(--gold);
      margin-bottom: 6px;
    }
    .modal-title {
      font-family: 'Mountains of Christmas', cursive;
      font-size: 2.05rem;
      color: #ffffff;
      margin-bottom: 12px;
    }
    .modal-text {
      color: #ebf2fa;
      font-size: 1.02rem;
      line-height: 1.65;
      white-space: pre-line;
      margin-bottom: 16px;
    }
    .modal-sign {
      color: var(--gold);
      font-weight: 700;
      font-size: 0.9rem;
      margin-bottom: 18px;
    }
    .modal-close {
      padding: 11px 26px;
      border-radius: 999px;
      border: none;
      background: linear-gradient(135deg, #e12d6c, #b81d52);
      color: #ffffff;
      font-family: inherit;
      font-size: 0.9rem;
      font-weight: 700;
      cursor: pointer;
      box-shadow: 0 10px 24px rgba(225, 45, 108, 0.4);
    }
    .modal-close:hover { filter: brightness(1.08); }

    @media (max-width: 520px) {
      .gift-3d-cube { width: 42px; height: 42px; }
      .hud-bottom { justify-content: center; text-align: center; }
    }
  </style>
</head>
<body>
  <canvas id="tree3d"></canvas>
  <div id="gifts-layer" aria-label="Regalos interactivos en el árbol"></div>

  <!-- Safe hidden payload carriers (escaped by TemplateEngine) -->
  <div id="tpl-data" style="display:none"
    data-name="{{name}}"
    data-sender="{{sender}}"
    data-extra="{{extra_text}}"
  >{{message}}</div>

  <header class="hud-top">
    <div class="pill">🎄 Árbol 3D Interactivo · Gira o toca los regalos</div>
    <h1>¡Feliz Navidad, {{name}}!</h1>
    <p class="subtitle">Toca los <strong>5 regalos brillantes en el árbol</strong> para abrir tus mensajes de <strong>{{sender}}</strong></p>
  </header>

  <div class="hud-bottom">
    <div class="hud-status">
      <span class="counter-pill" id="opened-counter">🎁 0 / 5 abiertos</span>
      <span>Arrastra para girar 360°</span>
    </div>
    <div class="hud-actions">
      <button type="button" class="hud-btn" id="sparkle-btn">✨ Más brillo</button>
      <button type="button" class="hud-btn primary" id="open-main-letter">💌 Carta principal</button>
    </div>
  </div>

  <div class="modal-backdrop" id="gift-modal" role="dialog" aria-modal="true">
    <div class="modal-card">
      <div class="modal-emoji" id="modal-emoji">🎁</div>
      <div class="modal-kicker" id="modal-kicker">Regalo #1</div>
      <h2 class="modal-title" id="modal-title">Un deseo para ti</h2>
      <p class="modal-text" id="modal-text"></p>
      <div class="modal-sign" id="modal-sign"></div>
      <button type="button" class="modal-close" id="modal-close">Seguir abriendo regalos</button>
    </div>
  </div>

  <script>
    (function () {
      const carrier = document.getElementById('tpl-data');
      const recipient = (carrier && carrier.dataset.name ? carrier.dataset.name : 'Persona especial').trim();
      const sender = (carrier && carrier.dataset.sender ? carrier.dataset.sender : 'Con cariño').trim();
      const rawExtra = (carrier && carrier.dataset.extra ? carrier.dataset.extra : '').trim();
      const mainMessage = (carrier && carrier.textContent ? carrier.textContent : '').trim() ||
        'Que esta Navidad ilumine cada rincón de tu vida con paz, abrazos sinceros y sueños cumplidos.';

      const defaultGifts = [
        { emoji: '🌟', title: 'Luz y Alegría', text: 'Que nunca falte una sonrisa en tus mañanas ni motivos reales para celebrar la vida.', bg: 'linear-gradient(145deg,#e12d6c,#9e1545)', glow: 'rgba(225,45,108,0.65)' },
        { emoji: '💛', title: 'Salud y Paz', text: 'Te deseo calma en el corazón, salud abundante y personas nobles caminando siempre a tu lado.', bg: 'linear-gradient(145deg,#d97706,#92400e)', glow: 'rgba(245,180,50,0.65)' },
        { emoji: '🎄', title: 'Magia en Casa', text: 'Que cada abrazo esta Nochebuena recargue tus fuerzas y llene tu hogar de calidez.', bg: 'linear-gradient(145deg,#10b981,#047857)', glow: 'rgba(16,185,129,0.65)' },
        { emoji: '🚀', title: 'Sueños Cumplidos', text: 'Que todo aquello por lo que tanto trabajaste florezca con éxito y nuevas oportunidades.', bg: 'linear-gradient(145deg,#2563eb,#1d4ed8)', glow: 'rgba(59,130,246,0.65)' },
        { emoji: '💝', title: 'Mi Gratitud', text: 'Gracias por existir y por hacer más bonito cada momento compartido este año.', bg: 'linear-gradient(145deg,#9333ea,#6b21a8)', glow: 'rgba(168,85,247,0.65)' }
      ];

      // Safe split (no raw regex backslashes inside template literal!)
      const sep = rawExtra.indexOf('|||') !== -1 ? '|||' : '|';
      const parsedParts = rawExtra
        ? rawExtra.split(sep).map(function (s) { return s.trim(); }).filter(Boolean)
        : [];

      const gifts = defaultGifts.map(function (def, i) {
        return {
          emoji: def.emoji,
          title: def.title,
          text: parsedParts[i] || def.text,
          bg: def.bg,
          glow: def.glow
        };
      });

      // 3D coordinates of the 5 gifts nestled directly on the Christmas tree branches
      // h = normalized height (0 = top star, 1 = bottom boughs), angle = spiral angle around cone
      const giftNodes = [
        { idx: 0, h: 0.34, angle: 0.35 },
        { idx: 1, h: 0.50, angle: 2.35 },
        { idx: 2, h: 0.64, angle: 4.25 },
        { idx: 3, h: 0.78, angle: 1.15 },
        { idx: 4, h: 0.90, angle: 3.35 }
      ];

      const giftsLayer = document.getElementById('gifts-layer');
      const openedSet = new Set();
      const counterEl = document.getElementById('opened-counter');
      const modal = document.getElementById('gift-modal');
      const mEmoji = document.getElementById('modal-emoji');
      const mKicker = document.getElementById('modal-kicker');
      const mTitle = document.getElementById('modal-title');
      const mText = document.getElementById('modal-text');
      const mSign = document.getElementById('modal-sign');
      const mClose = document.getElementById('modal-close');

      function showModal(emoji, kicker, title, text, closeLabel) {
        mEmoji.textContent = emoji;
        mKicker.textContent = kicker;
        mTitle.textContent = title;
        mText.textContent = text;
        mSign.textContent = 'Para ' + recipient + ' — De ' + sender;
        mClose.textContent = closeLabel || 'Seguir abriendo regalos';
        modal.classList.add('open');
        if (typeof confetti === 'function') {
          confetti({ particleCount: 85, spread: 75, origin: { y: 0.6 }, colors: ['#ffd86b', '#e12d6c', '#10b981', '#ffffff'] });
        }
      }

      const giftEls = giftNodes.map(function (node) {
        const g = gifts[node.idx];
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tree-gift-btn';
        btn.setAttribute('aria-label', 'Abrir regalo ' + (node.idx + 1));
        btn.style.setProperty('--g-bg', g.bg);
        btn.style.setProperty('--g-glow', g.glow);
        btn.innerHTML =
          '<div class="gift-3d-cube">' +
            '<span class="gift-pulse-ring"></span>' +
            '<div class="gift-3d-lid"></div>' +
            '<span class="gift-3d-num">' + (node.idx + 1) + '</span>' +
          '</div>';
        btn.addEventListener('click', function (ev) {
          ev.stopPropagation();
          btn.classList.add('opened');
          const numEl = btn.querySelector('.gift-3d-num');
          if (numEl) numEl.textContent = '✓';
          openedSet.add(node.idx);
          counterEl.textContent = '🎁 ' + openedSet.size + ' / 5 abiertos';
          spawnBurst(node.screenX || W / 2, node.screenY || H / 2);
          const allDone = openedSet.size === 5;
          showModal(
            g.emoji,
            'Regalo ' + (node.idx + 1) + ' de 5',
            g.title,
            g.text,
            allDone ? 'Abrir carta final 💌' : 'Seguir abriendo regalos'
          );
          if (allDone) mClose.dataset.showFinal = '1';
        });
        giftsLayer.appendChild(btn);
        return btn;
      });

      document.getElementById('open-main-letter').addEventListener('click', function () {
        delete mClose.dataset.showFinal;
        showModal('💌', 'Carta Principal de Navidad', 'Para ti, ' + recipient, mainMessage, 'Volver al árbol 🎄');
      });

      mClose.addEventListener('click', function () {
        if (mClose.dataset.showFinal === '1') {
          delete mClose.dataset.showFinal;
          showModal('🎄✨', '¡Abriste los 5 regalos!', 'Feliz Navidad, ' + recipient, mainMessage, 'Volver al árbol 🎄');
        } else {
          modal.classList.remove('open');
        }
      });

      modal.addEventListener('click', function (e) {
        if (e.target === modal) modal.classList.remove('open');
      });

      // ============================================================
      // REALISTIC 3D VOLUMETRIC CHRISTMAS TREE + BLOOMING LIGHTS
      // ============================================================
      const canvas = document.getElementById('tree3d');
      const ctx = canvas.getContext('2d');
      let W = 0, H = 0;

      function resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        W = window.innerWidth;
        H = window.innerHeight;
        canvas.width = W * dpr;
        canvas.height = H * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      resize();
      window.addEventListener('resize', resize);

      // Build 3D volumetric tree particles: pine needles, spiraling golden garland, glowing bulbs, trunk
      const particles = [];
      const bulbColors = ['#ffd86b', '#ff4d79', '#38bdf8', '#4ade80', '#fb923c', '#fff6cc'];

      // 1. Lush layered 3D pine foliage (920 volumetric needles with bough ridges)
      for (let i = 0; i < 920; i++) {
        const h = Math.pow(Math.random(), 0.72); // denser toward bottom
        const tierWave = 1 + 0.14 * Math.sin(h * Math.PI * 11);
        const maxR = h * 0.95 * tierWave;
        const r = maxR * (0.35 + 0.65 * Math.pow(Math.random(), 0.45));
        const ang = Math.random() * Math.PI * 2;
        const shade = Math.random();
        const col = shade > 0.72 ? '#29b36b' : shade > 0.35 ? '#157a48' : '#0b4a2b';
        particles.push({
          type: 'pine',
          h: h,
          r: r,
          ang: ang,
          size: 2.1 + Math.random() * 2.8,
          col: col,
          phase: Math.random() * Math.PI * 2
        });
      }

      // 2. Spiraling Golden Garland Ribbon (220 shimmering gold points)
      for (let i = 0; i < 220; i++) {
        const h = 0.06 + (i / 220) * 0.91;
        const ang = h * Math.PI * 10.5;
        const r = h * 0.97 + 0.025;
        particles.push({
          type: 'garland',
          h: h,
          r: r,
          ang: ang,
          size: 2.4 + Math.random() * 1.6,
          col: '#ffe27a',
          phase: i * 0.22
        });
      }

      // 3. Radiant Twinkling Fairy Lights (115 blooming bulbs)
      for (let i = 0; i < 115; i++) {
        const h = 0.08 + Math.random() * 0.89;
        const ang = Math.random() * Math.PI * 2;
        const r = h * 0.99 + 0.035;
        particles.push({
          type: 'bulb',
          h: h,
          r: r,
          ang: ang,
          size: 3.4 + Math.random() * 2.6,
          col: bulbColors[i % bulbColors.length],
          phase: Math.random() * Math.PI * 2,
          speed: 0.035 + Math.random() * 0.05
        });
      }

      // 4. Snowflakes (3D parallax)
      const snow = Array.from({ length: 95 }, function () {
        return {
          x: Math.random() * (W || 900),
          y: Math.random() * (H || 700),
          z: 0.4 + Math.random() * 1.2,
          vy: 0.45 + Math.random() * 1.1,
          vx: (Math.random() - 0.5) * 0.4,
          phase: Math.random() * Math.PI * 2
        };
      });

      // Sparkle burst particles when gifts open or user clicks sparkle boost
      const sparks = [];
      function spawnBurst(x, y) {
        for (let i = 0; i < 42; i++) {
          const a = Math.random() * Math.PI * 2;
          const sp = 1.5 + Math.random() * 4.5;
          sparks.push({
            x: x,
            y: y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp - 1.2,
            life: 1,
            col: bulbColors[i % bulbColors.length],
            size: 2 + Math.random() * 2.5
          });
        }
      }

      let boostGlow = 1;
      document.getElementById('sparkle-btn').addEventListener('click', function () {
        boostGlow = boostGlow === 1 ? 1.75 : 1;
        spawnBurst(W * 0.5, H * 0.45);
        this.textContent = boostGlow > 1 ? '🌟 Brillo máximo' : '✨ Más brillo';
      });

      // Drag to rotate 360 degrees
      let rotY = 0;
      let velY = 0.0055;
      let dragging = false;
      let lastX = 0;

      canvas.addEventListener('pointerdown', function (e) {
        dragging = true;
        lastX = e.clientX;
      });
      window.addEventListener('pointermove', function (e) {
        if (!dragging) return;
        const dx = e.clientX - lastX;
        lastX = e.clientX;
        rotY += dx * 0.009;
        velY = dx * 0.0022;
      });
      window.addEventListener('pointerup', function () { dragging = false; });
      window.addEventListener('pointercancel', function () { dragging = false; });

      let tClock = 0;
      let rafId = 0;

      function renderFrame() {
        tClock += 0.025;
        if (!dragging) {
          rotY += velY;
          velY += (0.0055 - velY) * 0.04;
        }

        ctx.clearRect(0, 0, W, H);

        // Tree physical geometry adapted cleanly to viewport
        const treeH = Math.min(H * 0.56, 460);
        const treeMaxR = Math.min(W * 0.34, treeH * 0.44);
        const topY = Math.max(122, H * 0.5 - treeH * 0.46);
        const centerX = W * 0.5;
        const fov = 720;

        // Soft snowy floor reflection under tree
        const baseY = topY + treeH + 14;
        const floorGrad = ctx.createRadialGradient(centerX, baseY, 8, centerX, baseY, treeMaxR * 1.45);
        floorGrad.addColorStop(0, 'rgba(255, 224, 130, 0.22)');
        floorGrad.addColorStop(0.45, 'rgba(180, 220, 255, 0.10)');
        floorGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = floorGrad;
        ctx.beginPath();
        ctx.ellipse(centerX, baseY, treeMaxR * 1.45, 36, 0, 0, Math.PI * 2);
        ctx.fill();

        // Warm 3D Wooden Trunk
        const trunkW = Math.max(18, treeMaxR * 0.16);
        const trunkGrad = ctx.createLinearGradient(centerX - trunkW, baseY - 38, centerX + trunkW, baseY - 38);
        trunkGrad.addColorStop(0, '#3a1d0f');
        trunkGrad.addColorStop(0.5, '#7c4527');
        trunkGrad.addColorStop(1, '#2c1409');
        ctx.fillStyle = trunkGrad;
        ctx.fillRect(centerX - trunkW / 2, topY + treeH - 12, trunkW, 30);

        // Project all 3D tree particles and depth-sort (painter's algorithm)
        const projected = [];
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          const a = p.ang + rotY;
          const x3 = Math.cos(a) * p.r * treeMaxR;
          const z3 = Math.sin(a) * p.r * treeMaxR;
          const y3 = topY + p.h * treeH;
          const scale = fov / (fov + z3 + 220);
          projected.push({
            p: p,
            sx: centerX + x3 * scale,
            sy: y3 + z3 * 0.08,
            z: z3,
            scale: scale
          });
        }
        projected.sort(function (a, b) { return b.z - a.z; });

        // Draw pine + garland + glowing bulbs
        for (let i = 0; i < projected.length; i++) {
          const item = projected[i];
          const p = item.p;
          const depthAlpha = Math.max(0.32, Math.min(1, 0.72 - item.z / (treeMaxR * 2.2)));

          if (p.type === 'pine') {
            ctx.globalAlpha = depthAlpha;
            ctx.fillStyle = p.col;
            ctx.beginPath();
            ctx.arc(item.sx, item.sy, p.size * item.scale, 0, Math.PI * 2);
            ctx.fill();
          } else if (p.type === 'garland') {
            const shimmer = 0.55 + 0.45 * Math.sin(tClock * 2.6 + p.phase);
            ctx.globalAlpha = depthAlpha * shimmer;
            ctx.fillStyle = '#ffe27a';
            ctx.beginPath();
            ctx.arc(item.sx, item.sy, p.size * item.scale, 0, Math.PI * 2);
            ctx.fill();
          } else {
            // Radiant Blooming Fairy Light!
            const pulse = 0.52 + 0.48 * Math.sin(tClock * (p.speed * 45) + p.phase);
            const rCore = p.size * item.scale * (0.85 + 0.35 * pulse);
            const rHalo = rCore * (3.2 * boostGlow);

            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const glowG = ctx.createRadialGradient(item.sx, item.sy, 0, item.sx, item.sy, rHalo);
            glowG.addColorStop(0, '#ffffff');
            glowG.addColorStop(0.28, p.col);
            glowG.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.globalAlpha = Math.min(1, depthAlpha * (0.65 + 0.35 * pulse) * boostGlow);
            ctx.fillStyle = glowG;
            ctx.beginPath();
            ctx.arc(item.sx, item.sy, rHalo, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
        ctx.globalAlpha = 1;

        // Radiant 3D Golden Star at apex with light rays
        const starPulse = 1 + 0.12 * Math.sin(tClock * 3.2);
        const starY = topY - 4;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const starHalo = ctx.createRadialGradient(centerX, starY, 2, centerX, starY, 54 * starPulse * boostGlow);
        starHalo.addColorStop(0, 'rgba(255, 252, 224, 0.98)');
        starHalo.addColorStop(0.3, 'rgba(255, 214, 90, 0.65)');
        starHalo.addColorStop(1, 'rgba(255, 214, 90, 0)');
        ctx.fillStyle = starHalo;
        ctx.beginPath();
        ctx.arc(centerX, starY, 54 * starPulse * boostGlow, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // 5-point golden star crisp geometry
        ctx.save();
        ctx.translate(centerX, starY);
        ctx.rotate(Math.sin(tClock * 1.2) * 0.14);
        ctx.scale(starPulse, starPulse);
        ctx.beginPath();
        for (let k = 0; k < 10; k++) {
          const rad = k % 2 === 0 ? 20 : 8.5;
          const ang = (Math.PI / 5) * k - Math.PI / 2;
          const x = Math.cos(ang) * rad;
          const y = Math.sin(ang) * rad;
          if (k === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fillStyle = '#fff3b0';
        ctx.strokeStyle = '#ffd54f';
        ctx.lineWidth = 1.5;
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Position the 5 Interactive 3D Gifts directly ON the rotating tree!
        for (let i = 0; i < giftNodes.length; i++) {
          const node = giftNodes[i];
          const el = giftEls[i];
          const a = node.angle + rotY;
          const rad3 = node.h * treeMaxR * 0.96 + 10;
          const x3 = Math.cos(a) * rad3;
          const z3 = Math.sin(a) * rad3;
          const y3 = topY + node.h * treeH;
          const scale = fov / (fov + z3 + 210);
          const sx = centerX + x3 * scale;
          const sy = y3 + z3 * 0.08;
          node.screenX = sx;
          node.screenY = sy;

          // Front gifts scale slightly larger and stay crisp; back gifts soften cleanly
          const isFront = z3 <= 20;
          const visualScale = Math.max(0.74, Math.min(1.12, scale * 1.25));
          el.style.transform = 'translate(' + sx.toFixed(1) + 'px, ' + sy.toFixed(1) + 'px) translate(-50%, -50%) scale(' + visualScale.toFixed(3) + ')';
          el.style.opacity = isFront ? '1' : '0.68';
          el.style.zIndex = String(Math.round(30 - z3 * 0.08));
        }

        // Foreground & Background Snowfall
        for (let i = 0; i < snow.length; i++) {
          const f = snow[i];
          f.phase += 0.015;
          f.x += f.vx + Math.sin(f.phase) * 0.35;
          f.y += f.vy * f.z;
          if (f.y > H + 8) { f.y = -8; f.x = Math.random() * W; }
          if (f.x > W + 8) f.x = -8;
          if (f.x < -8) f.x = W + 8;
          ctx.fillStyle = 'rgba(255, 250, 240, ' + (0.35 + f.z * 0.35) + ')';
          ctx.beginPath();
          ctx.arc(f.x, f.y, 1.3 * f.z, 0, Math.PI * 2);
          ctx.fill();
        }

        // Sparkle Bursts
        for (let i = sparks.length - 1; i >= 0; i--) {
          const s = sparks[i];
          s.x += s.vx;
          s.y += s.vy;
          s.vy += 0.08;
          s.life -= 0.025;
          if (s.life <= 0) { sparks.splice(i, 1); continue; }
          ctx.globalAlpha = s.life;
          ctx.fillStyle = s.col;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        rafId = requestAnimationFrame(renderFrame);
      }

      document.addEventListener('visibilitychange', function () {
        if (document.hidden) cancelAnimationFrame(rafId);
        else renderFrame();
      });
      renderFrame();
    })();
  </script>
</body>
</html>`;
