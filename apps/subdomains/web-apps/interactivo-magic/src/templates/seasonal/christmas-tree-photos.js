export const CHRISTMAS_TREE_PHOTOS_TEMPLATE = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Feliz Navidad, {{name}} 🎄</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Mountains+of+Christmas:wght@700&family=Outfit:wght@400;500;600;700;800;900&display=swap" rel="stylesheet" />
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

    /* Intro 3D Gift Overlay (triggers audio/video cleanly on first tap) */
    #wall {
      position: fixed;
      inset: 0;
      z-index: 90;
      background: radial-gradient(ellipse 85% 65% at 50% 35%, #102a45 0%, #050f1c 62%, #02060c 100%);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      padding: 24px;
      text-align: center;
      transition: opacity 0.75s ease, transform 0.75s ease;
    }
    #wall.hide {
      opacity: 0;
      transform: scale(1.06);
      pointer-events: none;
    }
    .wall-gift {
      position: relative;
      width: 112px;
      height: 96px;
      border-radius: 18px;
      background: linear-gradient(145deg, #f43f5e, #be123c 65%, #881337);
      border: 2px solid rgba(255, 224, 130, 0.7);
      box-shadow: 0 20px 50px rgba(0,0,0,0.65), 0 0 42px rgba(244, 63, 94, 0.55);
      animation: wallBounce 2.1s ease-in-out infinite;
    }
    @keyframes wallBounce {
      0%, 100% { transform: translateY(0) rotate(0deg); }
      30% { transform: translateY(-10px) rotate(-3deg); }
      70% { transform: translateY(-10px) rotate(3deg); }
    }
    .wall-gift::before {
      content: "";
      position: absolute;
      inset: 0;
      width: 20px;
      margin: 0 auto;
      background: linear-gradient(180deg, #fff5cc, #f59e0b);
    }
    .wall-gift::after {
      content: "";
      position: absolute;
      left: 0; right: 0;
      top: 50%; transform: translateY(-50%);
      height: 18px;
      background: linear-gradient(90deg, #f59e0b, #fff5cc, #f59e0b);
    }
    .wall-lid {
      position: absolute;
      top: -16px; left: -8px; right: -8px;
      height: 28px;
      border-radius: 10px;
      background: linear-gradient(145deg, #fb7185, #e11d48);
      border: 2px solid rgba(255, 224, 130, 0.75);
      transition: transform 0.45s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.4s ease;
    }
    #wall.opening .wall-lid {
      transform: translateY(-42px) rotate(-14deg);
      opacity: 0;
    }
    .wall-bow {
      position: absolute;
      top: -34px; left: 50%; transform: translateX(-50%);
      font-size: 38px;
      filter: drop-shadow(0 4px 12px rgba(255, 216, 107, 0.8));
    }
    .wall-title {
      margin-top: 26px;
      font-family: 'Mountains of Christmas', cursive;
      font-size: clamp(2rem, 7vw, 3.2rem);
      color: #fff8e6;
      text-shadow: 0 4px 24px rgba(255, 216, 107, 0.45);
    }
    .wall-sub {
      margin-top: 6px;
      color: #cbd5e1;
      font-size: 0.96rem;
    }
    .wall-sub strong { color: var(--gold); }
    .wall-cta {
      margin-top: 22px;
      padding: 12px 28px;
      border-radius: 999px;
      background: linear-gradient(135deg, #ffd86b, #f59e0b);
      color: #1f1200;
      font-weight: 900;
      font-size: 0.9rem;
      letter-spacing: 1.5px;
      text-transform: uppercase;
      box-shadow: 0 10px 30px rgba(245, 158, 11, 0.45);
    }

    /* Fullscreen 3D Canvas */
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
      padding: 14px 52px 0;
      text-align: center;
      pointer-events: none;
    }
    .pill {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 4px 12px;
      border-radius: 999px;
      background: rgba(255, 216, 107, 0.14);
      border: 1px solid rgba(255, 216, 107, 0.38);
      color: var(--gold);
      font-size: 0.68rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      backdrop-filter: blur(8px);
      margin-bottom: 5px;
    }
    h1 {
      font-family: 'Mountains of Christmas', cursive;
      font-size: clamp(1.55rem, 5.4vw, 3.3rem);
      line-height: 1.06;
      color: #fff8e6;
      text-shadow: 0 4px 28px rgba(255, 216, 107, 0.45), 0 2px 8px rgba(0,0,0,0.8);
    }
    .subtitle {
      margin-top: 4px;
      color: #d0e1f2;
      font-size: clamp(0.76rem, 2.2vw, 0.94rem);
      text-shadow: 0 2px 8px rgba(0,0,0,0.85);
    }
    .subtitle strong { color: var(--gold); }

    /* Interactive 3D Photo Gift Boxes pinned onto the rotating tree */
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
      z-index: 45 !important;
    }
    .gift-3d-cube {
      position: relative;
      width: 46px;
      height: 46px;
      border-radius: 12px;
      background: var(--g-bg);
      box-shadow:
        0 10px 24px rgba(0, 0, 0, 0.65),
        0 0 18px var(--g-glow),
        inset 0 2px 2px rgba(255, 255, 255, 0.45),
        inset 0 -4px 8px rgba(0, 0, 0, 0.35);
      border: 1.5px solid rgba(255, 240, 190, 0.68);
      display: flex;
      align-items: center;
      justify-content: center;
      animation: giftFloat 2.6s ease-in-out infinite;
      overflow: visible;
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
      border-radius: 2px;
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
      height: 13px;
      border-radius: 6px;
      background: var(--g-bg);
      border: 1px solid rgba(255, 240, 190, 0.65);
      box-shadow: 0 4px 10px rgba(0,0,0,0.45), inset 0 2px 2px rgba(255,255,255,0.45);
      transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.3s ease;
      z-index: 3;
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
      z-index: 4;
      width: 22px;
      height: 22px;
      border-radius: 999px;
      background: rgba(7, 15, 28, 0.88);
      border: 1.5px solid #ffe380;
      color: #fff6d1;
      font-size: 0.7rem;
      font-weight: 800;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 2px 8px rgba(0,0,0,0.6);
    }
    .gift-thumb {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      border-radius: 10px;
      opacity: 0;
      z-index: 5;
      transition: opacity 0.35s ease;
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
    /* When opened: lid pops off & photo thumbnail glows on the tree! */
    .tree-gift-btn.opened .gift-3d-lid {
      transform: translateY(-12px) rotate(-18deg);
      opacity: 0;
    }
    .tree-gift-btn.opened .gift-pulse-ring {
      display: none;
    }
    .tree-gift-btn.opened .gift-3d-cube {
      border: 2px solid #fff8e6;
      box-shadow: 0 10px 24px rgba(0,0,0,0.65), 0 0 20px rgba(255, 216, 107, 0.6);
    }
    .tree-gift-btn.opened .gift-thumb {
      opacity: 1;
    }
    .tree-gift-btn.opened .gift-3d-num {
      position: absolute;
      right: -5px;
      bottom: -5px;
      width: 18px;
      height: 18px;
      font-size: 0.62rem;
      background: #10b981;
      border-color: #ffffff;
      color: #ffffff;
      z-index: 6;
    }

    /* YouTube Video Dock (always rendered with non-zero dimensions so browsers never block playback) */
    #yt-wrap {
      position: fixed;
      right: 16px;
      bottom: 96px;
      width: 260px;
      height: 146px;
      border-radius: 16px;
      overflow: hidden;
      border: 2px solid rgba(255, 216, 107, 0.55);
      box-shadow: 0 18px 45px rgba(0, 0, 0, 0.72);
      background: #000;
      z-index: 25;
      transition: transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.3s ease;
    }
    #yt-wrap.mini-hidden {
      opacity: 0.01;
      pointer-events: none;
      transform: translateY(20px) scale(0.9);
    }
    #yt-wrap.visible-video {
      opacity: 1;
      pointer-events: auto;
      transform: translateY(0) scale(1);
    }
    #yt-wrap iframe {
      width: 100%;
      height: 100%;
      border: none;
    }

    /* Bottom Glass Control Bar */
    .hud-bottom {
      position: fixed;
      bottom: 14px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 12;
      width: min(640px, calc(100vw - 20px));
      padding: 10px 14px;
      border-radius: 20px;
      background: rgba(6, 16, 30, 0.82);
      border: 1px solid rgba(255, 216, 107, 0.3);
      backdrop-filter: blur(14px);
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      box-shadow: 0 18px 40px rgba(0,0,0,0.58);
    }
    .hud-status {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 0.8rem;
      color: #d6e6f5;
    }
    .counter-pill {
      padding: 4px 10px;
      border-radius: 999px;
      background: rgba(255, 216, 107, 0.18);
      border: 1px solid rgba(255, 216, 107, 0.45);
      color: var(--gold);
      font-weight: 800;
      font-size: 0.75rem;
    }
    .hud-actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 6px;
    }
    .hud-btn {
      padding: 7px 12px;
      border-radius: 999px;
      border: 1px solid rgba(255, 216, 107, 0.45);
      background: rgba(255, 216, 107, 0.15);
      color: #fff6d6;
      font-family: inherit;
      font-size: 0.78rem;
      font-weight: 700;
      cursor: pointer;
      transition: background 0.2s ease, transform 0.2s ease;
      white-space: nowrap;
    }
    .hud-btn:hover { background: rgba(255, 216, 107, 0.3); transform: translateY(-1px); }
    .hud-btn.active { background: var(--gold); color: #1b1000; }
    .hud-btn.primary {
      background: linear-gradient(135deg, #e12d6c 0%, #b81d52 100%);
      border-color: rgba(255, 255, 255, 0.25);
      color: #ffffff;
    }

    /* Gift Photo & Letter Modal */
    .modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 60;
      background: rgba(2, 8, 18, 0.82);
      backdrop-filter: blur(12px);
      display: none;
      align-items: center;
      justify-content: center;
      padding: 18px;
    }
    .modal-backdrop.open { display: flex; }
    .modal-card {
      position: relative;
      width: 100%;
      max-width: 440px;
      border-radius: 26px;
      background: linear-gradient(160deg, rgba(19, 39, 61, 0.96) 0%, rgba(9, 20, 34, 0.98) 100%);
      border: 1px solid rgba(255, 216, 107, 0.5);
      box-shadow: 0 30px 70px rgba(0, 0, 0, 0.78), 0 0 40px rgba(255, 216, 107, 0.16);
      padding: 22px 20px 20px;
      text-align: center;
      animation: popIn 0.28s cubic-bezier(0.22, 1, 0.36, 1);
    }
    @keyframes popIn {
      from { opacity: 0; transform: translateY(18px) scale(0.92); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }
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
      font-size: 1.95rem;
      color: #ffffff;
      margin-bottom: 12px;
    }
    .polaroid-frame {
      display: none;
      background: #fffdf7;
      padding: 10px 10px 14px;
      border-radius: 14px;
      margin-bottom: 14px;
      box-shadow: 0 14px 32px rgba(0,0,0,0.45);
    }
    .polaroid-frame.show { display: block; }
    .polaroid-frame img {
      width: 100%;
      max-height: 46vh;
      object-fit: contain;
      border-radius: 8px;
      background: #0a1626;
      display: block;
    }
    .modal-text {
      color: #ebf2fa;
      font-size: 0.98rem;
      line-height: 1.6;
      white-space: pre-line;
      margin-bottom: 12px;
    }
    .modal-sign {
      color: var(--gold);
      font-weight: 700;
      font-size: 0.88rem;
      margin-bottom: 14px;
    }
    .modal-drive {
      display: none;
      margin-bottom: 14px;
    }
    .modal-drive a {
      display: inline-block;
      padding: 8px 16px;
      border-radius: 999px;
      border: 1.5px solid var(--gold);
      color: var(--gold);
      text-decoration: none;
      font-size: 0.84rem;
      font-weight: 700;
    }
    .modal-footer {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
    }
    .modal-nav-btn {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      border: 1px solid rgba(255, 216, 107, 0.5);
      background: rgba(255, 216, 107, 0.14);
      color: var(--gold);
      font-size: 1.25rem;
      cursor: pointer;
      display: none;
      align-items: center;
      justify-content: center;
    }
    .modal-nav-btn.show { display: flex; }
    .modal-close {
      padding: 10px 22px;
      border-radius: 999px;
      border: none;
      background: linear-gradient(135deg, #e12d6c, #b81d52);
      color: #ffffff;
      font-family: inherit;
      font-size: 0.88rem;
      font-weight: 700;
      cursor: pointer;
      box-shadow: 0 10px 24px rgba(225, 45, 108, 0.4);
    }

    @media (max-width: 560px) {
      .hud-top { padding: 12px 54px 0 18px; }
      .pill { display: none; }
      .gift-3d-cube { width: 32px; height: 32px; border-radius: 9px; }
      .gift-3d-lid { top: -5px; left: -3px; right: -3px; height: 9px; }
      .gift-3d-num { width: 17px; height: 17px; font-size: 0.6rem; }
      .hud-bottom { justify-content: center; text-align: center; padding: 8px 10px; gap: 6px; bottom: 10px; }
      .hud-btn { padding: 6px 10px; font-size: 0.74rem; }
      #yt-wrap { width: 200px; height: 112px; right: 10px; bottom: 116px; }
    }
  </style>
</head>
<body>
  <!-- Intro 3D Gift Box -->
  <div id="wall" onclick="initApp()">
    <div class="wall-gift">
      <div class="wall-lid"><div class="wall-bow">🎀</div></div>
    </div>
    <h2 class="wall-title">¡Feliz Navidad, {{name}}!</h2>
    <p class="wall-sub">Toca para encender tu <strong>Árbol 3D con cajitas de recuerdos</strong> de <strong>{{sender}}</strong> ✨</p>
    <div class="wall-cta">🎁 Abrir Regalo</div>
  </div>

  <canvas id="tree3d"></canvas>
  <div id="gifts-layer" aria-label="Cajitas de fotos interactivas en el árbol 3D"></div>

  <!-- Safe hidden payload carriers -->
  <div id="tpl-data" style="display:none"
    data-name="{{name}}"
    data-sender="{{sender}}"
    data-drive="{{drive_folder}}"
  >{{message}}</div>

  <header class="hud-top">
    <div class="pill">🎄 Árbol 3D Interactivo · Gira o toca las cajitas</div>
    <h1>¡Feliz Navidad, {{name}}!</h1>
    <p class="subtitle">Toca las <strong id="total-gifts-label">cajitas brillantes</strong> en el árbol para descubrir tus recuerdos de <strong>{{sender}}</strong></p>
  </header>

  <div class="hud-bottom">
    <div class="hud-status">
      <span class="counter-pill" id="opened-counter">🎁 0 / 0 abiertos</span>
      <span>Arrastra para girar 360°</span>
    </div>
    <div class="hud-actions">
      <button type="button" class="hud-btn" id="audio-toggle" style="display:none;">▶ Música</button>
      <button type="button" class="hud-btn" id="video-toggle-btn" style="display:none;">🎬 Video</button>
      <button type="button" class="hud-btn" id="sparkle-btn">✨ Más brillo</button>
      <button type="button" class="hud-btn primary" id="open-main-letter">💌 Carta principal</button>
    </div>
  </div>

  <!-- Photo & Letter Modal -->
  <div class="modal-backdrop" id="gift-modal" role="dialog" aria-modal="true">
    <div class="modal-card">
      <div class="modal-kicker" id="modal-kicker">Cajita #1</div>
      <h2 class="modal-title" id="modal-title">Recuerdo Navideño</h2>
      <div class="polaroid-frame" id="polaroid-frame">
        <img id="modal-photo" src="" alt="Recuerdo navideño" />
      </div>
      <p class="modal-text" id="modal-text"></p>
      <div class="modal-drive" id="modal-drive">
        <a id="modal-drive-link" href="#" target="_blank" rel="noopener noreferrer">📂 Ver Galería Completa</a>
      </div>
      <div class="modal-sign" id="modal-sign"></div>
      <div class="modal-footer">
        <button type="button" class="modal-close" id="modal-close">Seguir abriendo cajitas</button>
      </div>
    </div>
  </div>

  <!-- YouTube Player Container (real dimensions so playback works reliably) -->
  <div id="yt-wrap" class="mini-hidden"><div id="yt-player"></div></div>
  <audio id="player" src="{{audio_src}}" loop playsinline></audio>

  <script async src="https://cdn.jsdelivr.net/npm/canvas-confetti@1.6.0/dist/confetti.browser.min.js"></script>
  <script>
    (function () {
      'use strict';

      const carrier = document.getElementById('tpl-data');
      const recipient = (carrier && carrier.dataset.name ? carrier.dataset.name : 'Persona especial').trim();
      const sender = (carrier && carrier.dataset.sender ? carrier.dataset.sender : 'Con cariño').trim();
      const driveUrl = (carrier && carrier.dataset.drive ? carrier.dataset.drive : '').trim();
      const mainMessage = (carrier && carrier.textContent ? carrier.textContent : '').trim() ||
        'Esta Navidad mi mejor regalo eres tú. Gracias por llenar mis días de luz, risas y abrazos que se sienten como hogar. ¡Feliz Navidad!';

      // === 1. COLLECT UPLOADED PHOTOS ===
      const rawPlaceholders = [
        '{{item_0_url}}','{{item_1_url}}','{{item_2_url}}','{{item_3_url}}','{{item_4_url}}',
        '{{item_5_url}}','{{item_6_url}}','{{item_7_url}}','{{item_8_url}}','{{item_9_url}}',
        '{{item_10_url}}','{{item_11_url}}','{{item_12_url}}','{{item_13_url}}','{{item_14_url}}',
        '{{item_15_url}}','{{item_16_url}}','{{item_17_url}}','{{item_18_url}}','{{item_19_url}}',
        '{{item_20_url}}','{{item_21_url}}','{{item_22_url}}','{{item_23_url}}','{{item_24_url}}'
      ];
      const availablePhotos = rawPlaceholders.filter(function (u) {
        return u && !u.includes('{{') && u.length > 5;
      });

      const giftPalettes = [
        { bg: 'linear-gradient(145deg,#e12d6c,#9e1545)', glow: 'rgba(225,45,108,0.65)' },
        { bg: 'linear-gradient(145deg,#d97706,#92400e)', glow: 'rgba(245,180,50,0.65)' },
        { bg: 'linear-gradient(145deg,#10b981,#047857)', glow: 'rgba(16,185,129,0.65)' },
        { bg: 'linear-gradient(145deg,#2563eb,#1d4ed8)', glow: 'rgba(59,130,246,0.65)' },
        { bg: 'linear-gradient(145deg,#9333ea,#6b21a8)', glow: 'rgba(168,85,247,0.65)' }
      ];
      const romanticCaptions = [
        'Esta Navidad mi mejor regalo eres tú y cada instante a tu lado ✨',
        'Gracias por iluminar mis días con tu sonrisa tan bonita 💛',
        'De todos los recuerdos del año, los mejores siempre tienen tu nombre 🎄',
        'Contigo aprendí que el hogar no es un lugar, sino abrazarte ❤️',
        'Cada foto contigo es un tesoro que guardo para toda la vida 🎁',
        'No necesito pedirle nada a la Navidad si te tengo conmigo 🌟',
        'Tu risa es mi canción favorita en cualquier época del año 🎶',
        'Gracias por tu paciencia, tu ternura y tu forma tan linda de quererme 💖',
        'Si pudiera repetir un momento mil veces, elegiría estar así contigo ✨',
        'Eres la luz más cálida de mi vida y mi motivo favorito para sonreír 🕯️',
        'Prometo seguir coleccionando mil aventuras y fotos así a tu lado 📸',
        'A tu lado hasta los días normales se sienten como magia navideña ❄️',
        'Gracias por caminar conmigo y hacer que todo valga la pena 💫',
        'Cada vez que veo este recuerdo, me enamoro de ti un poquito más ❤️',
        'Que nuestra historia siga brillando más fuerte cada año que viene 🥂',
        'Te elijo hoy, esta Navidad y en todos los años que nos esperan 💝',
        'Eres mi paz, mi alegría y el regalo más hermoso que me dio la vida 🌟',
        'Contigo cada abrazo cura cualquier cansancio y llena el corazón 🤍',
        'Me encanta cómo haces especial hasta el detalle más pequeño ✨',
        'Gracias por ser mi compañía favorita en todas las estaciones 🎄',
        'Tu mirada tiene esa magia que me hace sentir afortunado cada día 💛',
        'Ojalá nunca nos falten risas, abrazos y momentos tan reales como este 🎁',
        'Lo más bonito de este año fue haberlo compartido contigo ❤️',
        'Brindo por nosotros y por todos los sueños que vamos a cumplir juntos ✨',
        'Feliz Navidad, mi amor: siempre vas a ser mi persona favorita 💖'
      ];

      const customCaptions = [
        '{{item_0_text}}','{{item_1_text}}','{{item_2_text}}','{{item_3_text}}','{{item_4_text}}',
        '{{item_5_text}}','{{item_6_text}}','{{item_7_text}}','{{item_8_text}}','{{item_9_text}}',
        '{{item_10_text}}','{{item_11_text}}','{{item_12_text}}','{{item_13_text}}','{{item_14_text}}',
        '{{item_15_text}}','{{item_16_text}}','{{item_17_text}}','{{item_18_text}}','{{item_19_text}}',
        '{{item_20_text}}','{{item_21_text}}','{{item_22_text}}','{{item_23_text}}','{{item_24_text}}'
      ];

      // Build gift nodes distributed cleanly around the 3D cone using golden-angle spiral
      const totalGifts = availablePhotos.length > 0 ? Math.min(availablePhotos.length, 16) : 8;
      const giftNodes = [];
      for (let i = 0; i < totalGifts; i++) {
        const frac = totalGifts === 1 ? 0.55 : i / (totalGifts - 1);
        const h = 0.22 + frac * 0.70; // well spaced from upper branches to base
        const angle = i * 2.3999632;  // golden angle prevents overlap around 360°
        const pal = giftPalettes[i % giftPalettes.length];
        const rawCap = customCaptions[i];
        const cleanCap = rawCap && !rawCap.includes('{{') && rawCap.trim().length > 1
          ? rawCap.trim()
          : romanticCaptions[i % romanticCaptions.length];
        giftNodes.push({
          idx: i,
          h: h,
          angle: angle,
          bg: pal.bg,
          glow: pal.glow,
          photo: availablePhotos.length > 0 ? availablePhotos[i % availablePhotos.length] : null,
          caption: cleanCap
        });
      }

      const totalLabel = document.getElementById('total-gifts-label');
      if (totalLabel) totalLabel.textContent = totalGifts + ' cajitas brillantes';

      const giftsLayer = document.getElementById('gifts-layer');
      const openedSet = new Set();
      const counterEl = document.getElementById('opened-counter');
      counterEl.textContent = '🎁 0 / ' + totalGifts + ' abiertos';

      const modal = document.getElementById('gift-modal');
      const mKicker = document.getElementById('modal-kicker');
      const mTitle = document.getElementById('modal-title');
      const mPolaroid = document.getElementById('polaroid-frame');
      const mPhoto = document.getElementById('modal-photo');
      const mText = document.getElementById('modal-text');
      const mSign = document.getElementById('modal-sign');
      const mDrive = document.getElementById('modal-drive');
      const mDriveLink = document.getElementById('modal-drive-link');
      const mClose = document.getElementById('modal-close');

      function openGiftModal(idx) {
        const node = giftNodes[idx];
        if (!node) return;
        markOpened(idx);

        mKicker.textContent = '🎁 Cajita ' + (idx + 1) + ' de ' + totalGifts;
        mTitle.textContent = 'Recuerdo #' + (idx + 1);
        if (node.photo) {
          mPhoto.src = node.photo;
          mPolaroid.classList.add('show');
        } else {
          mPolaroid.classList.remove('show');
        }
        mText.textContent = node.caption;
        mDrive.style.display = 'none';
        mSign.textContent = 'Para ' + recipient + ' — De ' + sender;

        const allDone = openedSet.size === totalGifts;
        mClose.textContent = allDone ? 'Abrir carta principal 💌' : 'Seguir abriendo cajitas';
        mClose.dataset.showFinal = allDone ? '1' : '';
        modal.classList.add('open');

        if (typeof confetti === 'function') {
          confetti({ particleCount: 65, spread: 70, origin: { y: 0.6 }, colors: ['#ffd86b', '#e12d6c', '#10b981', '#ffffff'] });
        }
      }

      function openLetterModal() {
        mKicker.textContent = '💌 Carta Principal de Navidad';
        mTitle.textContent = 'Para ti, ' + recipient;
        mPolaroid.classList.remove('show');
        mText.textContent = mainMessage;
        mSign.textContent = 'Con todo mi cariño, ' + sender;
        if (driveUrl && !driveUrl.includes('{{') && driveUrl.length > 5) {
          mDriveLink.href = driveUrl;
          mDrive.style.display = 'block';
        } else {
          mDrive.style.display = 'none';
        }
        mClose.textContent = 'Volver al árbol 🎄';
        mClose.dataset.showFinal = '';
        modal.classList.add('open');
      }

      const giftEls = giftNodes.map(function (node) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tree-gift-btn';
        btn.setAttribute('aria-label', 'Abrir cajita ' + (node.idx + 1));
        btn.style.setProperty('--g-bg', node.bg);
        btn.style.setProperty('--g-glow', node.glow);
        const thumbHtml = node.photo
          ? '<img class="gift-thumb" src="' + node.photo + '" alt="Foto ' + (node.idx + 1) + '" loading="lazy" />'
          : '';
        btn.innerHTML =
          '<div class="gift-3d-cube">' +
            '<span class="gift-pulse-ring"></span>' +
            '<div class="gift-3d-lid"></div>' +
            thumbHtml +
            '<span class="gift-3d-num">' + (node.idx + 1) + '</span>' +
          '</div>';
        btn.addEventListener('click', function (ev) {
          ev.stopPropagation();
          spawnBurst(node.screenX || W / 2, node.screenY || H / 2);
          openGiftModal(node.idx);
        });
        giftsLayer.appendChild(btn);
        return btn;
      });

      function markOpened(idx) {
        const btn = giftEls[idx];
        if (!btn) return;
        btn.classList.add('opened');
        const numEl = btn.querySelector('.gift-3d-num');
        if (numEl) numEl.textContent = '✓';
        openedSet.add(idx);
        counterEl.textContent = '🎁 ' + openedSet.size + ' / ' + totalGifts + ' abiertos';
      }

      document.getElementById('open-main-letter').addEventListener('click', openLetterModal);
      mClose.addEventListener('click', function () {
        if (mClose.dataset.showFinal === '1') {
          openLetterModal();
        } else {
          modal.classList.remove('open');
        }
      });
      modal.addEventListener('click', function (e) {
        if (e.target === modal) modal.classList.remove('open');
      });
      document.addEventListener('keydown', function (e) {
        if (!modal.classList.contains('open')) return;
        if (e.key === 'Escape') modal.classList.remove('open');
      });

      // === 2. AUDIO & YOUTUBE VIDEO SYSTEM ===
      const player = document.getElementById('player');
      const audioToggle = document.getElementById('audio-toggle');
      const videoToggleBtn = document.getElementById('video-toggle-btn');
      const ytWrap = document.getElementById('yt-wrap');

      const ytId = "{{youtube_id}}";
      const hasYt = ytId && !ytId.includes('{{') && ytId.trim().length >= 8;
      const audioSrc = "{{audio_src}}";
      const hasNativeAudio = audioSrc && !audioSrc.includes('{{') && !audioSrc.includes('undefined') && audioSrc.trim().length > 5;
      const hasAudio = '{{has_audio}}' === 'true' || hasYt || hasNativeAudio;

      let ytPlayer = null;
      let isYtReady = false;
      let isPlaying = false;
      let pendingYtPlay = false;
      let videoVisible = false;

      if (hasAudio && audioToggle) audioToggle.style.display = 'inline-block';
      if (hasYt && videoToggleBtn) {
        videoToggleBtn.style.display = 'inline-block';
        videoToggleBtn.addEventListener('click', function () {
          videoVisible = !videoVisible;
          ytWrap.classList.toggle('mini-hidden', !videoVisible);
          ytWrap.classList.toggle('visible-video', videoVisible);
          videoToggleBtn.classList.toggle('active', videoVisible);
          videoToggleBtn.textContent = videoVisible ? '✕ Video' : '🎬 Video';
        });
      }

      function setPlayingUI(playing) {
        isPlaying = playing;
        if (audioToggle) {
          audioToggle.textContent = playing ? '⏸ Pausar' : '▶ Música';
          audioToggle.classList.toggle('active', playing);
        }
      }

      function startYtPlayback() {
        if (!ytPlayer || !isYtReady) {
          pendingYtPlay = true;
          return;
        }
        try {
          if (typeof ytPlayer.unMute === 'function') ytPlayer.unMute();
          if (typeof ytPlayer.setVolume === 'function') ytPlayer.setVolume(100);
          ytPlayer.playVideo();
          setPlayingUI(true);
        } catch (err) {}
      }

      function createYouTubePlayer() {
        if (ytPlayer) return;
        try {
          const pv = {
            autoplay: 0,
            controls: 1,
            playsinline: 1,
            rel: 0,
            modestbranding: 1,
            loop: 1,
            playlist: ytId,
            enablejsapi: 1
          };
          if (window.location && window.location.origin && window.location.origin !== 'null') {
            pv.origin = window.location.origin;
          }
          ytPlayer = new YT.Player('yt-player', {
            width: '260',
            height: '146',
            videoId: ytId,
            playerVars: pv,
            events: {
              onReady: function () {
                isYtReady = true;
                if (pendingYtPlay) {
                  pendingYtPlay = false;
                  startYtPlayback();
                }
              },
              onStateChange: function (ev) {
                if (ev.data === YT.PlayerState.PLAYING) setPlayingUI(true);
                else if (ev.data === YT.PlayerState.PAUSED || ev.data === YT.PlayerState.ENDED) setPlayingUI(false);
              }
            }
          });
        } catch (err) {}
      }

      if (hasYt && hasAudio) {
        if (typeof YT !== 'undefined' && YT.Player) {
          createYouTubePlayer();
        } else {
          const prev = window.onYouTubeIframeAPIReady;
          window.onYouTubeIframeAPIReady = function () {
            if (typeof prev === 'function') prev();
            createYouTubePlayer();
          };
          if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
            const tag = document.createElement('script');
            tag.src = 'https://www.youtube.com/iframe_api';
            tag.async = true;
            document.head.appendChild(tag);
          }
        }
      }

      if (audioToggle) {
        audioToggle.addEventListener('click', function () {
          if (hasYt && ytPlayer && isYtReady) {
            const st = ytPlayer.getPlayerState ? ytPlayer.getPlayerState() : -1;
            if (st === YT.PlayerState.PLAYING) {
              ytPlayer.pauseVideo();
              setPlayingUI(false);
            } else {
              startYtPlayback();
            }
          } else if (hasNativeAudio && player) {
            if (player.paused) {
              player.play().then(function () { setPlayingUI(true); }).catch(function () {});
            } else {
              player.pause();
              setPlayingUI(false);
            }
          }
        });
      }

      let appStarted = false;
      window.initApp = function () {
        if (appStarted) return;
        appStarted = true;
        const wall = document.getElementById('wall');
        if (wall) {
          wall.classList.add('opening');
          setTimeout(function () { wall.classList.add('hide'); }, 280);
          setTimeout(function () { wall.style.display = 'none'; }, 1050);
        }
        spawnBurst(W * 0.5, H * 0.45);
        if (typeof confetti === 'function') {
          confetti({ particleCount: 120, spread: 90, origin: { y: 0.6 }, colors: ['#ffd86b', '#e12d6c', '#10b981', '#ffffff'] });
        }
        if (hasAudio) {
          if (hasYt) {
            startYtPlayback();
            let tries = 0;
            const iv = setInterval(function () {
              tries++;
              if (isYtReady && ytPlayer && ytPlayer.playVideo) {
                clearInterval(iv);
                if (!isPlaying) startYtPlayback();
              } else if (tries >= 24) {
                clearInterval(iv);
              }
            }, 400);
          } else if (hasNativeAudio && player && player.src) {
            player.play().then(function () { setPlayingUI(true); }).catch(function () {});
          }
        }
      };

      // ============================================================
      // 3. VOLUMETRIC 3D ROTATING CHRISTMAS TREE + BLOOMING LIGHTS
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

      const particles = [];
      const bulbColors = ['#ffd86b', '#ff4d79', '#38bdf8', '#4ade80', '#fb923c', '#fff6cc'];

      // 1. Lush 3D pine foliage
      for (let i = 0; i < 950; i++) {
        const h = Math.pow(Math.random(), 0.72);
        const tierWave = 1 + 0.14 * Math.sin(h * Math.PI * 11);
        const maxR = h * 0.95 * tierWave;
        const r = maxR * (0.35 + 0.65 * Math.pow(Math.random(), 0.45));
        const ang = Math.random() * Math.PI * 2;
        const shade = Math.random();
        const col = shade > 0.72 ? '#29b36b' : shade > 0.35 ? '#157a48' : '#0b4a2b';
        particles.push({ type: 'pine', h: h, r: r, ang: ang, size: 2.1 + Math.random() * 2.8, col: col, phase: Math.random() * Math.PI * 2 });
      }

      // 2. Spiraling Golden Garland
      for (let i = 0; i < 230; i++) {
        const h = 0.06 + (i / 230) * 0.91;
        const ang = h * Math.PI * 10.5;
        const r = h * 0.97 + 0.025;
        particles.push({ type: 'garland', h: h, r: r, ang: ang, size: 2.4 + Math.random() * 1.6, col: '#ffe27a', phase: i * 0.22 });
      }

      // 3. Radiant Twinkling Fairy Lights
      for (let i = 0; i < 125; i++) {
        const h = 0.08 + Math.random() * 0.89;
        const ang = Math.random() * Math.PI * 2;
        const r = h * 0.99 + 0.035;
        particles.push({
          type: 'bulb', h: h, r: r, ang: ang,
          size: 3.4 + Math.random() * 2.6,
          col: bulbColors[i % bulbColors.length],
          phase: Math.random() * Math.PI * 2,
          speed: 0.035 + Math.random() * 0.05
        });
      }

      // 4. 3D Parallax Snowfall
      const snow = Array.from({ length: 105 }, function () {
        return {
          x: Math.random() * (W || 900),
          y: Math.random() * (H || 700),
          z: 0.4 + Math.random() * 1.2,
          vy: 0.45 + Math.random() * 1.1,
          vx: (Math.random() - 0.5) * 0.4,
          phase: Math.random() * Math.PI * 2
        };
      });

      const sparks = [];
      function spawnBurst(x, y) {
        for (let i = 0; i < 42; i++) {
          const a = Math.random() * Math.PI * 2;
          const sp = 1.5 + Math.random() * 4.5;
          sparks.push({
            x: x, y: y,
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

      // Drag to rotate 360°
      let rotY = 0;
      let velY = 0.0055;
      let dragging = false;
      let lastX = 0;

      canvas.addEventListener('pointerdown', function (e) { dragging = true; lastX = e.clientX; });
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

        const isMobile = W <= 560;
        const treeH = isMobile ? Math.min(H * 0.48, 370) : Math.min(H * 0.56, 460);
        const treeMaxR = isMobile ? Math.min(W * 0.43, treeH * 0.54) : Math.min(W * 0.34, treeH * 0.46);
        const topY = isMobile ? Math.max(152, (H - treeH) * 0.44) : Math.max(122, H * 0.5 - treeH * 0.46);
        const centerX = W * 0.5;
        const fov = 720;

        // Snowy glowing floor reflection
        const baseY = topY + treeH + 14;
        const floorGrad = ctx.createRadialGradient(centerX, baseY, 8, centerX, baseY, treeMaxR * 1.45);
        floorGrad.addColorStop(0, 'rgba(255, 224, 130, 0.24)');
        floorGrad.addColorStop(0.45, 'rgba(180, 220, 255, 0.10)');
        floorGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = floorGrad;
        ctx.beginPath();
        ctx.ellipse(centerX, baseY, treeMaxR * 1.45, 36, 0, 0, Math.PI * 2);
        ctx.fill();

        // 3D Trunk
        const trunkW = Math.max(18, treeMaxR * 0.16);
        const trunkGrad = ctx.createLinearGradient(centerX - trunkW, baseY - 38, centerX + trunkW, baseY - 38);
        trunkGrad.addColorStop(0, '#3a1d0f');
        trunkGrad.addColorStop(0.5, '#7c4527');
        trunkGrad.addColorStop(1, '#2c1409');
        ctx.fillStyle = trunkGrad;
        ctx.fillRect(centerX - trunkW / 2, topY + treeH - 12, trunkW, 30);

        // Project & depth-sort 3D particles
        const projected = [];
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          const a = p.ang + rotY;
          const x3 = Math.cos(a) * p.r * treeMaxR;
          const z3 = Math.sin(a) * p.r * treeMaxR;
          const y3 = topY + p.h * treeH;
          const scale = fov / (fov + z3 + 220);
          projected.push({ p: p, sx: centerX + x3 * scale, sy: y3 + z3 * 0.08, z: z3, scale: scale });
        }
        projected.sort(function (a, b) { return b.z - a.z; });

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

        // Radiant Golden Star at apex
        const starPulse = 1 + 0.12 * Math.sin(tClock * 3.2);
        const starY = topY - 4;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const starHalo = ctx.createRadialGradient(centerX, starY, 2, centerX, starY, 56 * starPulse * boostGlow);
        starHalo.addColorStop(0, 'rgba(255, 252, 224, 0.98)');
        starHalo.addColorStop(0.3, 'rgba(255, 214, 90, 0.65)');
        starHalo.addColorStop(1, 'rgba(255, 214, 90, 0)');
        ctx.fillStyle = starHalo;
        ctx.beginPath();
        ctx.arc(centerX, starY, 56 * starPulse * boostGlow, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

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

        // Position Interactive 3D Photo Gift Boxes ON the rotating tree!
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

          const isFront = z3 <= 22;
          const visualScale = Math.max(0.72, Math.min(1.12, scale * 1.24));
          el.style.transform = 'translate(' + sx.toFixed(1) + 'px, ' + sy.toFixed(1) + 'px) translate(-50%, -50%) scale(' + visualScale.toFixed(3) + ')';
          el.style.opacity = isFront ? '1' : '0.62';
          el.style.zIndex = String(Math.round(30 - z3 * 0.08));
        }

        // Snowfall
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

        // Sparkle bursts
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
