export const NEW_YEAR_GALA_TEMPLATE = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>¡Feliz Año Nuevo, {{name}}! 🥂</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@700;900&family=Outfit:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #07060d;
      --gold-1: #fff1b8;
      --gold-2: #f3c44d;
      --gold-3: #b77f1d;
      --rose: #e12d6c;
      --card: rgba(18, 15, 29, 0.86);
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      min-height: 100%;
      background: radial-gradient(ellipse 80% 55% at 50% 12%, #1d1532 0%, #0b0915 55%, var(--bg) 100%);
      color: #f8f5ec;
      font-family: 'Outfit', system-ui, sans-serif;
      overflow-x: hidden;
    }
    #fw-canvas {
      position: fixed;
      inset: 0;
      width: 100%;
      height: 100%;
      z-index: 1;
      cursor: crosshair;
    }
    .wrap {
      position: relative;
      z-index: 2;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 28px 16px 36px;
      pointer-events: none;
    }
    .gala-card {
      pointer-events: auto;
      width: 100%;
      max-width: 520px;
      border-radius: 28px;
      padding: clamp(24px, 5vw, 38px) clamp(20px, 5vw, 34px);
      background: var(--card);
      border: 1px solid rgba(243, 196, 77, 0.34);
      box-shadow: 0 30px 70px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255, 241, 184, 0.2);
      backdrop-filter: blur(12px);
      text-align: center;
    }
    .kicker {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 5px 14px;
      border-radius: 999px;
      background: rgba(243, 196, 77, 0.14);
      border: 1px solid rgba(243, 196, 77, 0.35);
      color: var(--gold-1);
      font-size: 0.75rem;
      font-weight: 700;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      margin-bottom: 12px;
    }
    .year-display {
      font-family: 'Cinzel', serif;
      font-size: clamp(3.6rem, 14vw, 5.6rem);
      font-weight: 900;
      line-height: 0.96;
      letter-spacing: 0.04em;
      background: linear-gradient(180deg, #fff9dc 0%, #f3c44d 50%, #b77f1d 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      filter: drop-shadow(0 6px 24px rgba(243, 196, 77, 0.3));
      margin-bottom: 8px;
    }
    h1 {
      font-size: clamp(1.35rem, 4.2vw, 1.85rem);
      font-weight: 800;
      color: #ffffff;
      letter-spacing: -0.02em;
      margin-bottom: 14px;
    }
    h1 span { color: var(--gold-2); }
    .message-box {
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid rgba(243, 196, 77, 0.22);
      border-radius: 18px;
      padding: 18px 18px;
      color: #ede7d9;
      font-size: 1rem;
      line-height: 1.65;
      white-space: pre-line;
      margin-bottom: 18px;
    }
    .wishes-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 10px;
      margin-bottom: 20px;
    }
    .wish-pill {
      padding: 12px 8px;
      border-radius: 14px;
      background: rgba(243, 196, 77, 0.08);
      border: 1px solid rgba(243, 196, 77, 0.25);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
    }
    .wish-pill .em { font-size: 1.25rem; }
    .wish-pill .txt {
      font-size: 0.78rem;
      font-weight: 700;
      color: #f9efc8;
      line-height: 1.25;
    }
    .btn-row {
      display: flex;
      gap: 10px;
      justify-content: center;
      flex-wrap: wrap;
      margin-bottom: 16px;
    }
    .toast-btn {
      padding: 12px 22px;
      border-radius: 999px;
      border: none;
      background: linear-gradient(135deg, #f3c44d 0%, #d4961e 100%);
      color: #161004;
      font-family: inherit;
      font-size: 0.92rem;
      font-weight: 800;
      cursor: pointer;
      box-shadow: 0 10px 26px -6px rgba(243, 196, 77, 0.55);
      transition: transform 0.2s ease, filter 0.2s ease;
    }
    .toast-btn:hover { transform: translateY(-2px); filter: brightness(1.06); }
    .sign {
      font-size: 0.9rem;
      color: #bfb5cc;
    }
    .sign strong { color: var(--gold-2); }
    .sky-tip {
      margin-top: 14px;
      font-size: 0.76rem;
      color: rgba(248, 245, 236, 0.58);
      letter-spacing: 0.03em;
    }
    @media (max-width: 480px) {
      .wishes-grid { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
  <canvas id="fw-canvas"></canvas>

  <div id="ny-data" style="display:none"
    data-name="{{name}}"
    data-sender="{{sender}}"
    data-extra="{{extra_text}}"
  >{{message}}</div>

  <main class="wrap">
    <section class="gala-card">
      <div class="kicker">✨ Celebración de Año Nuevo</div>
      <div class="year-display" id="ny-year">2027</div>
      <h1>¡Feliz Año Nuevo, <span>{{name}}</span>!</h1>

      <div class="message-box" id="ny-message"></div>

      <div class="wishes-grid" id="wishes-grid"></div>

      <div class="btn-row">
        <button type="button" class="toast-btn" id="brindis-btn">🥂 Lanzar brindis y fuegos artificiales</button>
      </div>

      <div class="sign">Con los mejores deseos, <strong>{{sender}}</strong></div>
    </section>
    <p class="sky-tip">Toca en cualquier lugar del cielo para lanzar más fuegos artificiales ✨</p>
  </main>

  <script>
    (function () {
      const carrier = document.getElementById('ny-data');
      const rawExtra = (carrier?.dataset.extra || '').trim();
      const msg = (carrier?.textContent || '').trim() ||
        'Que este nuevo año te traiga salud, metas cumplidas, viajes inolvidables y momentos llenos de felicidad junto a quienes amas.';
      document.getElementById('ny-message').textContent = msg;

      // Dynamic upcoming year (December -> next year, Jan-Nov -> current year)
      const now = new Date();
      const targetYear = now.getMonth() >= 10 ? now.getFullYear() + 1 : now.getFullYear();
      document.getElementById('ny-year').textContent = String(targetYear);

      const defaultWishes = [
        { em: '🌟', txt: 'Nuevos logros y éxito' },
        { em: '💛', txt: 'Salud, amor y calma' },
        { em: '✈️', txt: 'Aventuras inolvidables' }
      ];
      const sep = rawExtra.indexOf('|||') !== -1 ? '|||' : '|';
      const parts = rawExtra ? rawExtra.split(sep).map(function (s) { return s.trim(); }).filter(Boolean) : [];
      const wishesEl = document.getElementById('wishes-grid');
      defaultWishes.forEach((w, i) => {
        const div = document.createElement('div');
        div.className = 'wish-pill';
        const em = document.createElement('span');
        em.className = 'em';
        em.textContent = w.em;
        const txt = document.createElement('span');
        txt.className = 'txt';
        txt.textContent = parts[i] || w.txt;
        div.appendChild(em);
        div.appendChild(txt);
        wishesEl.appendChild(div);
      });

      // Interactive 60 FPS Fireworks Canvas
      const canvas = document.getElementById('fw-canvas');
      const ctx = canvas.getContext('2d');
      let W = 0, H = 0;
      const particles = [];
      const palette = ['#fff1b8', '#f3c44d', '#e12d6c', '#fb7185', '#38bdf8', '#a78bfa'];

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

      function burst(x, y, count) {
        const color = palette[Math.floor(Math.random() * palette.length)];
        const n = count || 46;
        for (let i = 0; i < n; i++) {
          const ang = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.15;
          const spd = 1.6 + Math.random() * 4.4;
          particles.push({
            x, y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            alpha: 1,
            decay: 0.012 + Math.random() * 0.014,
            size: 1.5 + Math.random() * 2.2,
            color: Math.random() > 0.25 ? color : '#fff9dc'
          });
        }
      }

      canvas.addEventListener('pointerdown', (e) => {
        burst(e.clientX, e.clientY, 56);
      });

      document.getElementById('brindis-btn').addEventListener('click', () => {
        for (let i = 0; i < 6; i++) {
          setTimeout(() => {
            burst(W * (0.15 + Math.random() * 0.7), H * (0.14 + Math.random() * 0.42), 58);
          }, i * 180);
        }
        if (typeof confetti === 'function') {
          confetti({ particleCount: 110, spread: 80, origin: { y: 0.6 }, colors: ['#f3c44d', '#fff1b8', '#e12d6c', '#ffffff'] });
        }
      });

      let timer = 0, rafId = 0;
      function loop() {
        ctx.fillStyle = 'rgba(7, 6, 13, 0.22)';
        ctx.fillRect(0, 0, W, H);
        timer++;
        if (timer % 55 === 0) {
          burst(W * (0.15 + Math.random() * 0.7), H * (0.12 + Math.random() * 0.36), 44);
        }
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.042;
          p.vx *= 0.985;
          p.alpha -= p.decay;
          if (p.alpha <= 0) {
            particles.splice(i, 1);
            continue;
          }
          ctx.globalAlpha = p.alpha;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fillStyle = p.color;
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        rafId = requestAnimationFrame(loop);
      }
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) cancelAnimationFrame(rafId);
        else loop();
      });
      // Initial celebration burst
      setTimeout(() => burst(W * 0.28, H * 0.24, 52), 200);
      setTimeout(() => burst(W * 0.72, H * 0.22, 52), 520);
      loop();
    })();
  </script>
</body>
</html>`;

