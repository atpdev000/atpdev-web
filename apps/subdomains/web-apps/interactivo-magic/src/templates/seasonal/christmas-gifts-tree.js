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
      --sky-top: #040b14;
      --sky-mid: #0a1b2e;
      --sky-bot: #102a3d;
      --gold: #f5c84c;
      --gold-soft: rgba(245, 200, 76, 0.25);
      --crimson: #d9264e;
      --pine-1: #0f5c3a;
      --pine-2: #167a4d;
      --pine-3: #1e965f;
      --cream: #fdfaf3;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      min-height: 100%;
      background: radial-gradient(ellipse 80% 55% at 50% 18%, #15344f 0%, var(--sky-mid) 45%, var(--sky-top) 100%);
      color: var(--cream);
      font-family: 'Outfit', system-ui, sans-serif;
      overflow-x: hidden;
    }
    #snow-canvas {
      position: fixed;
      inset: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      z-index: 1;
    }
    .scene {
      position: relative;
      z-index: 2;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: space-between;
      padding: 28px 16px 36px;
      gap: 18px;
    }
    .header {
      text-align: center;
      max-width: 640px;
    }
    .pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 6px 14px;
      border-radius: 999px;
      background: rgba(245, 200, 76, 0.14);
      border: 1px solid rgba(245, 200, 76, 0.35);
      color: var(--gold);
      font-size: 0.78rem;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      margin-bottom: 10px;
    }
    h1 {
      font-family: 'Mountains of Christmas', cursive;
      font-size: clamp(2.3rem, 7vw, 3.8rem);
      line-height: 1.05;
      color: #fff8e7;
      text-shadow: 0 4px 24px rgba(245, 200, 76, 0.35);
    }
    .subtitle {
      margin-top: 6px;
      color: #c8d8e6;
      font-size: clamp(0.92rem, 2.4vw, 1.05rem);
    }
    .subtitle strong { color: var(--gold); }

    /* Interactive Tree Stage */
    .stage {
      position: relative;
      width: 100%;
      max-width: 560px;
      display: flex;
      flex-direction: column;
      align-items: center;
    }
    .tree-wrap {
      position: relative;
      width: min(330px, 78vw);
      filter: drop-shadow(0 24px 36px rgba(0, 0, 0, 0.55));
    }
    .tree-svg {
      width: 100%;
      height: auto;
      display: block;
    }
    .star-glow {
      transform-origin: 160px 30px;
      animation: starPulse 2.4s ease-in-out infinite;
    }
    @keyframes starPulse {
      0%, 100% { transform: scale(1) rotate(0deg); filter: drop-shadow(0 0 10px #ffd95a); }
      50% { transform: scale(1.12) rotate(8deg); filter: drop-shadow(0 0 22px #ffe484); }
    }
    .bulb {
      animation: twinkle 2.2s ease-in-out infinite;
    }
    .bulb.d1 { animation-delay: 0.35s; }
    .bulb.d2 { animation-delay: 0.8s; }
    .bulb.d3 { animation-delay: 1.25s; }
    .bulb.d4 { animation-delay: 1.7s; }
    @keyframes twinkle {
      0%, 100% { opacity: 0.45; }
      50% { opacity: 1; }
    }

    /* Snow hill + 5 interactive gift boxes */
    .gifts-shelf {
      position: relative;
      width: 100%;
      margin-top: -26px;
      padding: 20px 14px 18px;
      border-radius: 26px;
      background: linear-gradient(180deg, rgba(255, 255, 255, 0.12) 0%, rgba(12, 30, 48, 0.72) 100%);
      border: 1px solid rgba(255, 255, 255, 0.15);
      backdrop-filter: blur(10px);
      text-align: center;
    }
    .gifts-hint {
      font-size: 0.85rem;
      color: #dce9f5;
      margin-bottom: 14px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      flex-wrap: wrap;
    }
    .counter-badge {
      background: rgba(245, 200, 76, 0.2);
      border: 1px solid rgba(245, 200, 76, 0.45);
      color: var(--gold);
      padding: 3px 10px;
      border-radius: 999px;
      font-size: 0.76rem;
      font-weight: 700;
    }
    .gifts-row {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 10px;
      align-items: end;
    }
    .gift-btn {
      position: relative;
      background: none;
      border: none;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
      padding: 6px 2px;
      color: var(--cream);
      transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .gift-btn:hover { transform: translateY(-7px) scale(1.05); }
    .gift-btn:active { transform: translateY(-2px) scale(0.98); }
    .gift-box {
      position: relative;
      width: 100%;
      max-width: 78px;
      aspect-ratio: 1 / 1;
      border-radius: 14px;
      background: var(--box-bg);
      box-shadow: 0 10px 20px -6px rgba(0, 0, 0, 0.6), inset 0 2px 0 rgba(255, 255, 255, 0.32);
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: visible;
    }
    .gift-box::before {
      content: "";
      position: absolute;
      inset: 0;
      width: 16%;
      margin: 0 auto;
      background: var(--ribbon-bg);
      border-radius: 2px;
    }
    .gift-box::after {
      content: "";
      position: absolute;
      left: 0;
      right: 0;
      height: 16%;
      top: 42%;
      background: var(--ribbon-bg);
    }
    .gift-lid {
      position: absolute;
      top: -8px;
      left: -4px;
      right: -4px;
      height: 20px;
      border-radius: 8px;
      background: var(--box-bg);
      box-shadow: 0 4px 10px rgba(0, 0, 0, 0.35), inset 0 2px 0 rgba(255, 255, 255, 0.38);
      transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
      z-index: 2;
    }
    .gift-lid::before {
      content: "";
      position: absolute;
      inset: 0;
      width: 18%;
      margin: 0 auto;
      background: var(--ribbon-bg);
    }
    .gift-bow {
      position: absolute;
      top: -17px;
      left: 50%;
      transform: translateX(-50%);
      font-size: 1.15rem;
      z-index: 3;
      filter: drop-shadow(0 2px 4px rgba(0,0,0,0.4));
    }
    .gift-btn.opened .gift-lid {
      transform: translateY(-10px) rotate(-14deg);
    }
    .gift-btn.opened .gift-box {
      outline: 2px solid var(--gold);
      outline-offset: 2px;
    }
    .gift-tag {
      font-size: 0.72rem;
      font-weight: 700;
      color: #d6e4f0;
      white-space: nowrap;
    }
    .gift-btn.opened .gift-tag {
      color: var(--gold);
    }

    .actions-row {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
      justify-content: center;
      margin-top: 14px;
    }
    .action-btn {
      padding: 10px 18px;
      border-radius: 999px;
      border: 1px solid rgba(245, 200, 76, 0.45);
      background: rgba(245, 200, 76, 0.16);
      color: #fff6d6;
      font-family: inherit;
      font-size: 0.86rem;
      font-weight: 700;
      cursor: pointer;
      transition: background 0.2s ease, transform 0.2s ease;
    }
    .action-btn:hover {
      background: rgba(245, 200, 76, 0.28);
      transform: translateY(-1px);
    }

    /* Gift Message Modal */
    .modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 50;
      background: rgba(3, 9, 18, 0.78);
      backdrop-filter: blur(8px);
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
      border-radius: 24px;
      background: linear-gradient(160deg, #132539 0%, #0b1826 100%);
      border: 1px solid rgba(245, 200, 76, 0.42);
      box-shadow: 0 28px 60px rgba(0, 0, 0, 0.72);
      padding: 28px 24px 24px;
      text-align: center;
      animation: popIn 0.32s cubic-bezier(0.22, 1, 0.36, 1);
    }
    @keyframes popIn {
      from { opacity: 0; transform: translateY(16px) scale(0.94); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }
    .modal-emoji {
      font-size: 2.75rem;
      margin-bottom: 8px;
    }
    .modal-kicker {
      font-size: 0.75rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--gold);
      margin-bottom: 6px;
    }
    .modal-title {
      font-family: 'Mountains of Christmas', cursive;
      font-size: 2rem;
      color: #ffffff;
      margin-bottom: 12px;
    }
    .modal-text {
      color: #e6eef5;
      font-size: 1.02rem;
      line-height: 1.65;
      white-space: pre-line;
      margin-bottom: 18px;
    }
    .modal-sign {
      color: var(--gold);
      font-weight: 700;
      font-size: 0.92rem;
      margin-bottom: 18px;
    }
    .modal-close {
      padding: 10px 24px;
      border-radius: 999px;
      border: none;
      background: var(--crimson);
      color: #ffffff;
      font-family: inherit;
      font-size: 0.9rem;
      font-weight: 700;
      cursor: pointer;
    }
    .modal-close:hover { background: #b81d40; }

    .footer-sign {
      font-size: 0.85rem;
      color: #a9c0d4;
      text-align: center;
    }
    .footer-sign strong { color: var(--gold); }

    @media (max-width: 480px) {
      .gifts-row { gap: 6px; }
      .gift-tag { font-size: 0.65rem; }
      .gift-lid { height: 15px; top: -6px; }
    }
  </style>
</head>
<body>
  <canvas id="snow-canvas"></canvas>

  <!-- Safe hidden payload carriers (escaped by TemplateEngine) -->
  <div id="tpl-data" style="display:none"
    data-name="{{name}}"
    data-sender="{{sender}}"
    data-extra="{{extra_text}}"
  >{{message}}</div>

  <main class="scene">
    <header class="header">
      <div class="pill">🎄 Navidad Mágica · Regalos Interactivos</div>
      <h1>¡Feliz Navidad, {{name}}!</h1>
      <p class="subtitle">Debajo de este árbol hay <strong>5 regalos con mensajes especiales</strong> esperando por ti.</p>
    </header>

    <section class="stage">
      <div class="tree-wrap" aria-label="Árbol de Navidad iluminado">
        <svg class="tree-svg" viewBox="0 0 320 355" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="pineA" x1="160" y1="36" x2="160" y2="305" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#27a86b"/>
              <stop offset="55%" stop-color="#147346"/>
              <stop offset="100%" stop-color="#0a4228"/>
            </linearGradient>
            <linearGradient id="trunkG" x1="160" y1="295" x2="160" y2="348" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#6b3e26"/>
              <stop offset="100%" stop-color="#3e2112"/>
            </linearGradient>
          </defs>
          <!-- Trunk -->
          <rect x="139" y="294" width="42" height="50" rx="8" fill="url(#trunkG)" />
          <!-- Layered pine boughs -->
          <path d="M160 156 L36 300 Q160 322 284 300 Z" fill="url(#pineA)" />
          <path d="M160 100 L60 232 Q160 252 260 232 Z" fill="url(#pineA)" />
          <path d="M160 44 L88 158 Q160 174 232 158 Z" fill="url(#pineA)" />
          <!-- Gold Garland Ribbons -->
          <path d="M106 132 Q162 152 214 134" stroke="#f5c84c" stroke-width="3.5" stroke-linecap="round" opacity="0.82" fill="none" />
          <path d="M84 202 Q160 230 236 204" stroke="#f5c84c" stroke-width="4" stroke-linecap="round" opacity="0.82" fill="none" />
          <path d="M62 272 Q160 304 258 274" stroke="#f5c84c" stroke-width="4.5" stroke-linecap="round" opacity="0.82" fill="none" />
          <!-- Glowing Star -->
          <g class="star-glow">
            <polygon points="160,6 168,24 188,26 173,39 177,58 160,48 143,58 147,39 132,26 152,24" fill="#ffe169" stroke="#fff6cc" stroke-width="1.5" />
          </g>
          <!-- Twinkling Christmas Lights & Ornaments -->
          <circle class="bulb" cx="138" cy="116" r="6" fill="#ff4d6d" />
          <circle class="bulb d1" cx="182" cy="122" r="6" fill="#ffd166" />
          <circle class="bulb d2" cx="158" cy="144" r="5.5" fill="#4cc9f0" />
          <circle class="bulb d3" cx="116" cy="178" r="6.5" fill="#ffd166" />
          <circle class="bulb d4" cx="164" cy="186" r="6.5" fill="#ff4d6d" />
          <circle class="bulb" cx="206" cy="182" r="6" fill="#72efdd" />
          <circle class="bulb d2" cx="136" cy="222" r="6" fill="#ff9f1c" />
          <circle class="bulb d1" cx="192" cy="226" r="6.5" fill="#ff4d6d" />
          <circle class="bulb d3" cx="92" cy="264" r="7" fill="#ff4d6d" />
          <circle class="bulb d4" cx="144" cy="274" r="7" fill="#ffd166" />
          <circle class="bulb" cx="196" cy="272" r="7" fill="#4cc9f0" />
          <circle class="bulb d2" cx="232" cy="264" r="6.5" fill="#ff9f1c" />
        </svg>
      </div>

      <div class="gifts-shelf">
        <div class="gifts-hint">
          <span>🎁 Toca cada caja para abrir tu mensaje</span>
          <span class="counter-badge" id="opened-counter">0 / 5 abiertos</span>
        </div>

        <div class="gifts-row" id="gifts-row">
          <button type="button" class="gift-btn" data-idx="0" style="--box-bg:linear-gradient(145deg,#e12d5b,#a6153c);--ribbon-bg:#ffd966;">
            <div class="gift-box"><span class="gift-bow">🎀</span><div class="gift-lid"></div></div>
            <span class="gift-tag">Regalo 1</span>
          </button>
          <button type="button" class="gift-btn" data-idx="1" style="--box-bg:linear-gradient(145deg,#1d8a5b,#0e5938);--ribbon-bg:#f8d264;">
            <div class="gift-box"><span class="gift-bow">✨</span><div class="gift-lid"></div></div>
            <span class="gift-tag">Regalo 2</span>
          </button>
          <button type="button" class="gift-btn" data-idx="2" style="--box-bg:linear-gradient(145deg,#2d6cdf,#1a4499);--ribbon-bg:#ffe082;">
            <div class="gift-box"><span class="gift-bow">⭐</span><div class="gift-lid"></div></div>
            <span class="gift-tag">Regalo 3</span>
          </button>
          <button type="button" class="gift-btn" data-idx="3" style="--box-bg:linear-gradient(145deg,#c97a16,#8c510a);--ribbon-bg:#fff1c1;">
            <div class="gift-box"><span class="gift-bow">🔔</span><div class="gift-lid"></div></div>
            <span class="gift-tag">Regalo 4</span>
          </button>
          <button type="button" class="gift-btn" data-idx="4" style="--box-bg:linear-gradient(145deg,#8e3ad6,#5b1e96);--ribbon-bg:#ffd966;">
            <div class="gift-box"><span class="gift-bow">💝</span><div class="gift-lid"></div></div>
            <span class="gift-tag">Regalo 5</span>
          </button>
        </div>

        <div class="actions-row">
          <button type="button" class="action-btn" id="open-main-letter">💌 Leer carta principal</button>
        </div>
      </div>
    </section>

    <footer class="footer-sign">
      Con todo mi cariño, <strong>{{sender}}</strong> · Feliz Navidad ✨
    </footer>
  </main>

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
      const recipient = (carrier?.dataset.name || 'Persona especial').trim();
      const sender = (carrier?.dataset.sender || 'Con cariño').trim();
      const rawExtra = (carrier?.dataset.extra || '').trim();
      const mainMessage = (carrier?.textContent || '').trim() ||
        'Que esta Navidad ilumine cada rincón de tu vida con paz, abrazos sinceros y sueños cumplidos.';

      const defaultGifts = [
        { emoji: '🌟', title: 'Luz y Alegría', text: 'Que nunca falte una sonrisa en tus mañanas ni motivos reales para celebrar la vida.' },
        { emoji: '💛', title: 'Salud y Paz', text: 'Te deseo calma en el corazón, salud abundante y personas nobles caminando siempre a tu lado.' },
        { emoji: '🎄', title: 'Magia en Casa', text: 'Que cada abrazo esta Nochebuena recargue tus fuerzas y llene tu hogar de calidez.' },
        { emoji: '🚀', title: 'Sueños Cumplidos', text: 'Que todo aquello por lo que tanto trabajaste florezca con éxito y nuevas oportunidades.' },
        { emoji: '💝', title: 'Mi Gratitud', text: 'Gracias por existir y por hacer más bonito cada momento compartido este año.' }
      ];

      const parsedParts = rawExtra
        ? rawExtra.split(/\s*\|\s*|\n+/).map(s => s.trim()).filter(Boolean)
        : [];

      const gifts = defaultGifts.map((def, i) => ({
        emoji: def.emoji,
        title: def.title,
        text: parsedParts[i] || def.text
      }));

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
          confetti({ particleCount: 75, spread: 65, origin: { y: 0.65 }, colors: ['#f5c84c', '#d9264e', '#27a86b', '#ffffff'] });
        }
      }

      document.querySelectorAll('.gift-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.idx || 0);
          const g = gifts[idx] || gifts[0];
          btn.classList.add('opened');
          openedSet.add(idx);
          counterEl.textContent = openedSet.size + ' / 5 abiertos';
          const allDone = openedSet.size === 5;
          showModal(
            g.emoji,
            'Regalo ' + (idx + 1) + ' de 5',
            g.title,
            g.text,
            allDone ? 'Abrir carta final 💌' : 'Seguir abriendo regalos'
          );
          if (allDone) {
            mClose.dataset.showFinal = '1';
          }
        });
      });

      document.getElementById('open-main-letter').addEventListener('click', () => {
        delete mClose.dataset.showFinal;
        showModal('💌', 'Carta Principal de Navidad', 'Para ti, ' + recipient, mainMessage, 'Volver al árbol 🎄');
      });

      mClose.addEventListener('click', () => {
        if (mClose.dataset.showFinal === '1') {
          delete mClose.dataset.showFinal;
          showModal('🎄✨', '¡Abriste los 5 regalos!', 'Feliz Navidad, ' + recipient, mainMessage, 'Volver al árbol 🎄');
        } else {
          modal.classList.remove('open');
        }
      });

      modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.classList.remove('open');
      });

      // Gentle 60 FPS Snowfall Canvas
      const canvas = document.getElementById('snow-canvas');
      const ctx = canvas.getContext('2d');
      let W = 0, H = 0, flakes = [];
      function resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        W = window.innerWidth;
        H = window.innerHeight;
        canvas.width = W * dpr;
        canvas.height = H * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      function initFlakes() {
        flakes = Array.from({ length: 75 }, () => ({
          x: Math.random() * W,
          y: Math.random() * H,
          r: 1.2 + Math.random() * 2.8,
          vy: 0.45 + Math.random() * 1.15,
          vx: (Math.random() - 0.5) * 0.45,
          a: 0.35 + Math.random() * 0.65,
          phase: Math.random() * Math.PI * 2
        }));
      }
      resize();
      initFlakes();
      window.addEventListener('resize', resize);

      let rafId = 0;
      function drawSnow() {
        ctx.clearRect(0, 0, W, H);
        for (const f of flakes) {
          f.phase += 0.012;
          f.x += f.vx + Math.sin(f.phase) * 0.35;
          f.y += f.vy;
          if (f.y > H + 6) { f.y = -6; f.x = Math.random() * W; }
          if (f.x > W + 6) f.x = -6;
          if (f.x < -6) f.x = W + 6;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 250, 240, ' + f.a + ')';
          ctx.fill();
        }
        rafId = requestAnimationFrame(drawSnow);
      }
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) cancelAnimationFrame(rafId);
        else drawSnow();
      });
      drawSnow();
    })();
  </script>
</body>
</html>`;
