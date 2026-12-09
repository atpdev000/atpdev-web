import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Copy,
  Check,
  Download,
  Terminal,
  Sparkles,
  Heart,
  TreePine,
  PartyPopper,
  Sun,
  Flower2,
  Play,
  Code2,
} from 'lucide-react';

function pyStr(value) {
  return JSON.stringify(String(value ?? '').replace(/\r\n/g, '\n'));
}

function getUpcomingYear() {
  const now = new Date();
  return now.getMonth() >= 10 ? now.getFullYear() + 1 : now.getFullYear();
}

const PYTHON_PROJECTS = [
  {
    id: 'py-christmas',
    title: 'Árbol de Navidad + Regalos',
    badge: 'Temporada',
    runtime: 'turtle (Estándar)',
    description: 'Dibuja un árbol iluminado con estrella dorada, nieve, 3 regalos y tu dedicatoria navideña.',
    icon: TreePine,
    defaultAccent: '#e12d6c',
    defaultMessage: 'Que esta Navidad llene tu hogar de paz, salud y alegría.',
    buildCode: ({ name, sender, message, accent }) => `# -*- coding: utf-8 -*-
# Generado en InteractivoMagic (https://magic.atpdev.dev)
# Sin librerías externas: ejecuta con -> python arbol_navidad.py

import turtle
import random

PARA = ${pyStr(name)}
DE = ${pyStr(sender)}
MENSAJE = ${pyStr(message)}
ACENTO = ${pyStr(accent)}

screen = turtle.Screen()
screen.setup(width=760, height=700)
screen.bgcolor("#071320")
screen.title(f"Feliz Navidad, {PARA}")
screen.tracer(0)

t = turtle.Turtle()
t.hideturtle()
t.speed(0)

def rect(x, y, w, h, color):
    t.penup()
    t.goto(x, y)
    t.fillcolor(color)
    t.pencolor(color)
    t.begin_fill()
    for _ in range(2):
        t.forward(w)
        t.left(90)
        t.forward(h)
        t.left(90)
    t.end_fill()

def triangle(cx, bottom_y, width, height, color):
    t.penup()
    t.goto(cx - width / 2, bottom_y)
    t.fillcolor(color)
    t.pencolor(color)
    t.begin_fill()
    t.goto(cx + width / 2, bottom_y)
    t.goto(cx, bottom_y + height)
    t.goto(cx - width / 2, bottom_y)
    t.end_fill()

def draw_star(cx, cy, size, color):
    t.penup()
    t.goto(cx - size / 2, cy + size / 6)
    t.setheading(0)
    t.fillcolor(color)
    t.pencolor("#fff6cc")
    t.begin_fill()
    for _ in range(5):
        t.forward(size)
        t.right(144)
    t.end_fill()

def draw_gift(x, y, size, box_color, ribbon_color):
    rect(x, y, size, size, box_color)
    rect(x + size * 0.42, y, size * 0.16, size, ribbon_color)
    rect(x, y + size * 0.42, size, size * 0.16, ribbon_color)

# 1. Nieve y estrellas en el cielo
for _ in range(85):
    t.penup()
    t.goto(random.randint(-360, 360), random.randint(-280, 330))
    t.dot(random.randint(2, 5), "#f8fafc")

# 2. Tronco y capas del árbol
rect(-22, -165, 44, 58, "#6b3e26")
triangle(0, -110, 260, 125, "#0d5c3a")
triangle(0, -30, 210, 115, "#147a4c")
triangle(0, 45, 150, 105, "#1d9a61")

# 3. Estrella dorada
draw_star(0, 162, 42, "#ffd54f")

# 4. Esferas y luces navideñas
ornaments = [
    (-75, -80, ACENTO), (0, -90, "#ffd54f"), (72, -78, "#38bdf8"),
    (-52, -15, "#ffd54f"), (14, -22, ACENTO), (58, -10, "#72efdd"),
    (-30, 52, ACENTO), (28, 60, "#ffd54f"), (0, 100, "#ff9f1c"),
]
for ox, oy, col in ornaments:
    t.penup()
    t.goto(ox, oy)
    t.dot(14, col)

# 5. Tres cajas de regalo al pie del árbol
draw_gift(-125, -172, 46, ACENTO, "#ffd54f")
draw_gift(-23, -180, 48, "#1d8a5b", "#ffd54f")
draw_gift(78, -172, 46, "#2563eb", "#ffe082")

# 6. Dedicatoria personalizada
t.penup()
t.goto(0, 235)
t.pencolor("#ffe082")
t.write(f"¡Feliz Navidad, {PARA}!", align="center", font=("Georgia", 26, "bold"))

t.goto(0, -238)
t.pencolor("#f8fafc")
t.write(MENSAJE, align="center", font=("Arial", 13, "normal"))

t.goto(0, -275)
t.pencolor("#ffd54f")
t.write(f"Con cariño, {DE}", align="center", font=("Arial", 13, "bold"))

screen.update()
turtle.done()
`,
  },
  {
    id: 'py-newyear',
    title: 'Año Nuevo + Fuegos Artificiales',
    badge: 'Temporada',
    runtime: 'turtle (Estándar)',
    description: 'Lanza fuegos artificiales animados en cielo nocturno con el año entrante en dorado y tu mensaje.',
    icon: PartyPopper,
    defaultAccent: '#f3c44d',
    defaultMessage: 'Que este nuevo año traiga salud, metas cumplidas y grandes alegrías.',
    buildCode: ({ name, sender, message, accent }) => {
      const nextYear = getUpcomingYear();
      return `# -*- coding: utf-8 -*-
# Generado en InteractivoMagic (https://magic.atpdev.dev)
# Sin librerías externas: ejecuta con -> python anio_nuevo.py

import turtle
import random
import math

PARA = ${pyStr(name)}
DE = ${pyStr(sender)}
MENSAJE = ${pyStr(message)}
ANIO = "${nextYear}"
ACENTO = ${pyStr(accent)}

screen = turtle.Screen()
screen.setup(width=780, height=660)
screen.bgcolor("#07060d")
screen.title(f"¡Feliz Año Nuevo {ANIO}, {PARA}!")
screen.tracer(0)

t = turtle.Turtle()
t.hideturtle()
t.speed(0)

palette = ["#fff1b8", "#f3c44d", ACENTO, "#fb7185", "#38bdf8", "#a78bfa"]

# Estrellas de fondo
for _ in range(70):
    t.penup()
    t.goto(random.randint(-370, 370), random.randint(-300, 310))
    t.dot(random.randint(2, 4), "#e2e8f0")

# Fuegos artificiales en el cielo
def draw_firework(cx, cy, radius, color):
    rays = 24
    for i in range(rays):
        angle = math.radians(i * (360 / rays))
        x2 = cx + math.cos(angle) * radius
        y2 = cy + math.sin(angle) * radius
        t.penup()
        t.goto(cx, cy)
        t.pencolor(color)
        t.pensize(2)
        t.pendown()
        t.goto(x2, y2)
        t.dot(5, "#fff9dc")

bursts = [
    (-240, 175, 68, "#f3c44d"),
    (230, 185, 74, ACENTO),
    (-190, -145, 55, "#38bdf8"),
    (215, -135, 60, "#fb7185"),
    (0, 215, 52, "#fff1b8"),
]
for bx, by, br, bc in bursts:
    draw_firework(bx, by, br, bc)

# Año dorado central y dedicatoria
t.penup()
t.goto(0, 40)
t.pencolor("#f3c44d")
t.write(ANIO, align="center", font=("Georgia", 64, "bold"))

t.goto(0, -25)
t.pencolor("#ffffff")
t.write(f"¡Feliz Año Nuevo, {PARA}!", align="center", font=("Arial", 22, "bold"))

t.goto(0, -85)
t.pencolor("#e2e8f0")
t.write(MENSAJE, align="center", font=("Arial", 13, "normal"))

t.goto(0, -140)
t.pencolor("#f3c44d")
t.write(f"Con los mejores deseos, {DE}", align="center", font=("Arial", 13, "bold"))

screen.update()
turtle.done()
`;
    },
  },
  {
    id: 'py-sunflower',
    title: 'Flor Amarilla / Girasol Viral',
    badge: 'Viral TikTok',
    runtime: 'turtle (Estándar)',
    description: 'Dibuja un girasol dorado usando geometría espiral de Fibonacci (137.5°) con dedicatoria.',
    icon: Sun,
    defaultAccent: '#f59e0b',
    defaultMessage: 'Para que nunca te falten flores amarillas ni razones para sonreír.',
    buildCode: ({ name, sender, message }) => `# -*- coding: utf-8 -*-
# Generado en InteractivoMagic (https://magic.atpdev.dev)
# Sin librerías externas: ejecuta con -> python flor_amarilla.py

import turtle
import math

PARA = ${pyStr(name)}
DE = ${pyStr(sender)}
MENSAJE = ${pyStr(message)}

screen = turtle.Screen()
screen.setup(width=740, height=700)
screen.bgcolor("#0b0a10")
screen.title(f"Flores Amarillas para {PARA}")
screen.tracer(0)

t = turtle.Turtle()
t.hideturtle()
t.speed(0)

# 1. Tallo verde y hojas
t.penup()
t.goto(0, 10)
t.setheading(-90)
t.pencolor("#16a34a")
t.pensize(10)
t.pendown()
t.forward(210)

def leaf(x, y, heading):
    t.penup()
    t.goto(x, y)
    t.setheading(heading)
    t.fillcolor("#22c55e")
    t.pencolor("#15803d")
    t.pensize(2)
    t.begin_fill()
    for _ in range(2):
        t.circle(55, 70)
        t.left(110)
    t.end_fill()

leaf(0, -110, 20)
leaf(0, -135, 130)

# 2. Pétalos amarillos en corona
t.penup()
t.goto(0, 40)
for i in range(20):
    t.penup()
    t.goto(0, 40)
    t.setheading(i * 18)
    t.forward(38)
    t.fillcolor("#facc15" if i % 2 == 0 else "#f59e0b")
    t.pencolor("#ca8a04")
    t.pensize(1.5)
    t.begin_fill()
    t.circle(46, 65)
    t.left(115)
    t.circle(46, 65)
    t.end_fill()

# 3. Centro espiral de semillas (ángulo áureo 137.5°)
phi = 137.508 * (math.pi / 180.0)
for n in range(130):
    r = 3.6 * math.sqrt(n)
    theta = n * phi
    x = r * math.cos(theta)
    y = 40 + r * math.sin(theta)
    t.penup()
    t.goto(x, y)
    t.dot(6, "#451a03" if n % 2 == 0 else "#78350f")

# 4. Dedicatoria
t.penup()
t.goto(0, 245)
t.pencolor("#fde047")
t.write(f"Para ti, {PARA}", align="center", font=("Georgia", 26, "bold"))

t.goto(0, -240)
t.pencolor("#f8fafc")
t.write(MENSAJE, align="center", font=("Arial", 13, "normal"))

t.goto(0, -278)
t.pencolor("#facc15")
t.write(f"Con cariño, {DE}", align="center", font=("Arial", 13, "bold"))

screen.update()
turtle.done()
`,
  },
  {
    id: 'py-heart',
    title: 'Corazón Matemático Animado',
    badge: 'Clásico',
    runtime: 'turtle (Estándar)',
    description: 'Traza la curva paramétrica del corazón en capas luminosas con tu nombre en el centro.',
    icon: Heart,
    defaultAccent: '#e12d6c',
    defaultMessage: 'Cada línea de este código lleva un pedacito de mi cariño por ti.',
    buildCode: ({ name, sender, message, accent }) => `# -*- coding: utf-8 -*-
# Generado en InteractivoMagic (https://magic.atpdev.dev)
# Sin librerías externas: ejecuta con -> python corazon_matematico.py

import turtle
import math

PARA = ${pyStr(name)}
DE = ${pyStr(sender)}
MENSAJE = ${pyStr(message)}
COLOR = ${pyStr(accent)}

screen = turtle.Screen()
screen.setup(width=760, height=680)
screen.bgcolor("#0b0a10")
screen.title(f"Para {PARA}")

t = turtle.Turtle()
t.hideturtle()
t.speed(0)

def heart_point(k, scale):
    x = 16 * (math.sin(k) ** 3) * scale
    y = (13 * math.cos(k) - 5 * math.cos(2 * k) - 2 * math.cos(3 * k) - math.cos(4 * k)) * scale
    return x, y + 30

# Capas concéntricas del corazón
scales = [13.5, 11.8, 10.2]
colors = [COLOR, "#fb7185", "#fda4af"]

for sc, col in zip(scales, colors):
    t.penup()
    x0, y0 = heart_point(0, sc)
    t.goto(x0, y0)
    t.pencolor(col)
    t.pensize(3 if sc == 13.5 else 1.8)
    t.pendown()
    for step in range(1, 361):
        k = math.radians(step)
        x, y = heart_point(k, sc)
        t.goto(x, y)

# Texto central y firma
t.penup()
t.goto(0, 35)
t.pencolor("#ffffff")
t.write(PARA, align="center", font=("Georgia", 28, "bold"))

t.goto(0, -210)
t.pencolor("#f1f5f9")
t.write(MENSAJE, align="center", font=("Arial", 13, "normal"))

t.goto(0, -250)
t.pencolor("#fda4af")
t.write(f"De: {DE}", align="center", font=("Arial", 13, "bold"))

turtle.done()
`,
  },
  {
    id: 'py-rose',
    title: 'Rosa Geométrica Polar',
    badge: 'Romántico',
    runtime: 'turtle (Estándar)',
    description: 'Dibuja una rosa matemática r = a·cos(kθ) con tallo verde y dedicatoria elegante.',
    icon: Flower2,
    defaultAccent: '#e12d6c',
    defaultMessage: 'Una rosa que nunca se marchita, hecha especialmente para ti.',
    buildCode: ({ name, sender, message, accent }) => `# -*- coding: utf-8 -*-
# Generado en InteractivoMagic (https://magic.atpdev.dev)
# Sin librerías externas: ejecuta con -> python rosa_dedicatoria.py

import turtle
import math

PARA = ${pyStr(name)}
DE = ${pyStr(sender)}
MENSAJE = ${pyStr(message)}
COLOR = ${pyStr(accent)}

screen = turtle.Screen()
screen.setup(width=740, height=700)
screen.bgcolor("#0b0a10")
screen.title(f"Una rosa para {PARA}")
screen.tracer(0)

t = turtle.Turtle()
t.hideturtle()
t.speed(0)

# Tallo
t.penup()
t.goto(0, 45)
t.setheading(-90)
t.pencolor("#15803d")
t.pensize(8)
t.pendown()
t.forward(235)

# Capas de pétalos con curva polar r = a * cos(5 * theta)
for radius, col, width in [(145, COLOR, 3), (105, "#fb7185", 2.2), (65, "#ffe4e6", 1.8)]:
    t.penup()
    t.pencolor(col)
    t.pensize(width)
    for deg in range(361):
        rad = math.radians(deg)
        r = radius * math.sin(5 * rad)
        x = r * math.cos(rad)
        y = 65 + r * math.sin(rad)
        if deg == 0:
            t.goto(x, y)
            t.pendown()
        else:
            t.goto(x, y)

# Dedicatoria
t.penup()
t.goto(0, 245)
t.pencolor("#fda4af")
t.write(f"Una rosa para {PARA}", align="center", font=("Georgia", 25, "bold"))

t.goto(0, -235)
t.pencolor("#f8fafc")
t.write(MENSAJE, align="center", font=("Arial", 13, "normal"))

t.goto(0, -275)
t.pencolor("#fda4af")
t.write(f"Con cariño, {DE}", align="center", font=("Arial", 13, "bold"))

screen.update()
turtle.done()
`,
  },
  {
    id: 'py-terminal',
    title: 'Carta Animada en Consola',
    badge: 'PC y Celular',
    runtime: 'Terminal ANSI',
    description: 'Funciona en cualquier terminal, VS Code, Replit o celular (Pydroid 3) con efecto máquina de escribir.',
    icon: Terminal,
    defaultAccent: '#e12d6c',
    defaultMessage: 'Gracias por iluminar mis días. Nunca olvides lo especial que eres.',
    buildCode: ({ name, sender, message }) => `# -*- coding: utf-8 -*-
# Generado en InteractivoMagic (https://magic.atpdev.dev)
# Funciona en Windows, Mac, Linux, Replit y Pydroid 3 -> python carta_consola.py

import time
import sys

PARA = ${pyStr(name)}
DE = ${pyStr(sender)}
MENSAJE = ${pyStr(message)}

ROSE = "\\033[95m"
GOLD = "\\033[93m"
CYAN = "\\033[96m"
RESET = "\\033[0m"
BOLD = "\\033[1m"

def escribir_lento(texto, pausa=0.035):
    for ch in texto:
        sys.stdout.write(ch)
        sys.stdout.flush()
        time.sleep(pausa)
    print()

corazon = [
    "     *****       *****     ",
    "   *********   *********   ",
    "  *********** ***********  ",
    "  ***********************  ",
    "   *********************   ",
    "     *****************     ",
    "       *************       ",
    "         *********         ",
    "           *****           ",
    "             *             ",
]

print()
for linea in corazon:
    print(ROSE + linea + RESET)
    time.sleep(0.08)

print()
escribir_lento(f"{GOLD}{BOLD}✨ Para: {PARA} ✨{RESET}", 0.045)
print(CYAN + "-" * 48 + RESET)
escribir_lento(MENSAJE, 0.035)
print(CYAN + "-" * 48 + RESET)
escribir_lento(f"{GOLD}Con todo mi cariño, {DE} ❤️{RESET}", 0.04)
print()
`,
  },
];

const ACCENT_SWATCHES = [
  { label: 'Rosa Carmesí', hex: '#e12d6c' },
  { label: 'Oro Gala', hex: '#f3c44d' },
  { label: 'Esmeralda', hex: '#10b981' },
  { label: 'Azul Estelar', hex: '#38bdf8' },
];

function PythonPreviewCanvas({ projectId, name, sender, message, accent }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = 520;
    const H = 340;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Background
    ctx.fillStyle = projectId === 'py-christmas' ? '#071320' : '#0b0a10';
    ctx.fillRect(0, 0, W, H);

    // Subtle stars
    for (let i = 0; i < 42; i++) {
      const sx = ((i * 97) % W);
      const sy = ((i * 53) % H);
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.arc(sx, sy, (i % 2) + 0.8, 0, Math.PI * 2);
      ctx.fill();
    }

    const cx = W / 2;

    if (projectId === 'py-christmas') {
      // Trunk
      ctx.fillStyle = '#6b3e26';
      ctx.fillRect(cx - 12, 224, 24, 30);
      // 3 pine triangles
      const tri = (yBot, w, h, col) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(cx - w / 2, yBot);
        ctx.lineTo(cx + w / 2, yBot);
        ctx.lineTo(cx, yBot - h);
        ctx.closePath();
        ctx.fill();
      };
      tri(228, 160, 78, '#0d5c3a');
      tri(180, 128, 70, '#147a4c');
      tri(136, 92, 62, '#1d9a61');
      // Star
      ctx.fillStyle = '#ffd54f';
      ctx.beginPath();
      ctx.arc(cx, 70, 9, 0, Math.PI * 2);
      ctx.fill();
      // Ornaments
      [
        [cx - 38, 206, accent], [cx + 2, 212, '#ffd54f'], [cx + 42, 204, '#38bdf8'],
        [cx - 26, 162, '#ffd54f'], [cx + 16, 164, accent], [cx, 120, '#ff9f1c'],
      ].forEach(([ox, oy, c]) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(ox, oy, 4.5, 0, Math.PI * 2);
        ctx.fill();
      });
      // 3 gifts
      const gift = (gx, gy, col) => {
        ctx.fillStyle = col;
        ctx.fillRect(gx, gy, 28, 24);
        ctx.fillStyle = '#ffd54f';
        ctx.fillRect(gx + 12, gy, 4, 24);
        ctx.fillRect(gx, gy + 10, 28, 4);
      };
      gift(cx - 76, 232, accent);
      gift(cx - 14, 236, '#1d8a5b');
      gift(cx + 48, 232, '#2563eb');
      // Title
      ctx.fillStyle = '#ffe082';
      ctx.font = '700 18px Outfit, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`¡Feliz Navidad, ${name || 'María'}!`, cx, 36);
    } else if (projectId === 'py-newyear') {
      const burst = (bx, by, r, col) => {
        for (let i = 0; i < 18; i++) {
          const a = (Math.PI * 2 * i) / 18;
          ctx.strokeStyle = col;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(bx + Math.cos(a) * r, by + Math.sin(a) * r);
          ctx.stroke();
        }
      };
      burst(95, 86, 42, '#f3c44d');
      burst(425, 92, 46, accent);
      burst(112, 255, 32, '#38bdf8');
      burst(410, 248, 34, '#fb7185');
      ctx.fillStyle = '#f3c44d';
      ctx.font = '900 54px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(getUpcomingYear()), cx, 164);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 17px Outfit, sans-serif';
      ctx.fillText(`¡Feliz Año Nuevo, ${name || 'María'}!`, cx, 200);
    } else if (projectId === 'py-sunflower') {
      // Stem
      ctx.strokeStyle = '#16a34a';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(cx, 150);
      ctx.lineTo(cx, 274);
      ctx.stroke();
      // Petals
      for (let i = 0; i < 18; i++) {
        const a = (Math.PI * 2 * i) / 18;
        ctx.save();
        ctx.translate(cx, 145);
        ctx.rotate(a);
        ctx.fillStyle = i % 2 === 0 ? '#facc15' : '#f59e0b';
        ctx.beginPath();
        ctx.ellipse(42, 0, 24, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      // Seeds
      ctx.fillStyle = '#451a03';
      ctx.beginPath();
      ctx.arc(cx, 145, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.font = '700 18px Outfit, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Para ti, ${name || 'María'}`, cx, 36);
    } else if (projectId === 'py-heart') {
      [5.5, 4.6, 3.8].forEach((sc, idx) => {
        ctx.strokeStyle = idx === 0 ? accent : idx === 1 ? '#fb7185' : '#fda4af';
        ctx.lineWidth = idx === 0 ? 3 : 1.5;
        ctx.beginPath();
        for (let d = 0; d <= 360; d++) {
          const k = (d * Math.PI) / 180;
          const x = cx + 16 * Math.pow(Math.sin(k), 3) * sc;
          const y = 148 - (13 * Math.cos(k) - 5 * Math.cos(2 * k) - 2 * Math.cos(3 * k) - Math.cos(4 * k)) * sc;
          if (d === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 19px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(name || 'María', cx, 152);
    } else if (projectId === 'py-rose') {
      ctx.strokeStyle = '#15803d';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx, 145);
      ctx.lineTo(cx, 272);
      ctx.stroke();
      [
        [72, accent, 2.5],
        [52, '#fb7185', 1.8],
        [32, '#ffe4e6', 1.5],
      ].forEach(([rad, col, lw]) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = lw;
        ctx.beginPath();
        for (let d = 0; d <= 360; d++) {
          const rA = (d * Math.PI) / 180;
          const r = rad * Math.sin(5 * rA);
          const x = cx + r * Math.cos(rA);
          const y = 140 - r * Math.sin(rA);
          if (d === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });
      ctx.fillStyle = '#fda4af';
      ctx.font = '700 18px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Una rosa para ${name || 'María'}`, cx, 36);
    } else {
      // Terminal ANSI Preview
      ctx.fillStyle = '#11111b';
      ctx.fillRect(24, 20, W - 48, H - 40);
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.strokeRect(24, 20, W - 48, H - 40);
      ['#ef4444', '#f59e0b', '#22c55e'].forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(44 + i * 16, 36, 4.5, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 11px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('$ python carta_consola.py', 96, 40);
      const heartLines = [
        '   *****     *****   ',
        ' ********* ********* ',
        '  *****************  ',
        '    *************    ',
        '       *******       ',
        '          *          ',
      ];
      ctx.fillStyle = accent;
      ctx.font = '700 13px monospace';
      ctx.textAlign = 'center';
      heartLines.forEach((l, i) => ctx.fillText(l, cx, 78 + i * 17));
      ctx.fillStyle = '#fde047';
      ctx.font = '700 14px monospace';
      ctx.fillText(`✨ Para: ${name || 'María'} ✨`, cx, 202);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '500 11.5px monospace';
      ctx.fillText((message || '').slice(0, 48), cx, 228);
      ctx.fillStyle = '#fda4af';
      ctx.fillText(`Con cariño, ${sender || 'Percy'} ❤️`, cx, 256);
    }

    // Bottom message preview for turtle canvases
    if (projectId !== 'py-terminal') {
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '500 12px Outfit, sans-serif';
      ctx.textAlign = 'center';
      const trimmed = (message || '').slice(0, 62);
      ctx.fillText(trimmed, cx, 298);
      ctx.fillStyle = '#ffd54f';
      ctx.font = '700 12px Outfit, sans-serif';
      ctx.fillText(`De: ${sender || 'Percy'}`, cx, 320);
    }
  }, [projectId, name, sender, message, accent]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        width: '100%',
        aspectRatio: '520 / 340',
        borderRadius: '14px',
        border: '1px solid var(--glass-border)',
        display: 'block',
        background: '#0b0a10',
      }}
    />
  );
}

export default function PythonCodeStudio() {
  const [activeId, setActiveId] = useState(PYTHON_PROJECTS[0].id);
  const [name, setName] = useState('María');
  const [sender, setSender] = useState('Percy');
  const [message, setMessage] = useState(PYTHON_PROJECTS[0].defaultMessage);
  const [accent, setAccent] = useState(PYTHON_PROJECTS[0].defaultAccent);
  const [copied, setCopied] = useState(false);

  const activeProject = useMemo(
    () => PYTHON_PROJECTS.find((p) => p.id === activeId) || PYTHON_PROJECTS[0],
    [activeId]
  );

  const handleSelectProject = (proj) => {
    setActiveId(proj.id);
    setMessage(proj.defaultMessage);
    setAccent(proj.defaultAccent);
    setCopied(false);
  };

  const generatedCode = useMemo(
    () => activeProject.buildCode({ name: name || 'Persona Especial', sender: sender || 'Con cariño', message: message || activeProject.defaultMessage, accent }),
    [activeProject, name, sender, message, accent]
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(generatedCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = generatedCode;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  const handleDownloadPy = () => {
    const safeSlug = (name || 'dedicatoria')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'dedicatoria';
    const fileName = `${activeProject.id.replace('py-', '')}_${safeSlug}.py`;
    const blob = new Blob([generatedCode], { type: 'text/x-python;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <section id="python-studio" className="container" style={{ marginTop: '2.5rem', marginBottom: '5rem' }}>
      <div style={{ textAlign: 'center', marginBottom: '2.25rem' }}>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem',
            padding: '0.35rem 0.9rem',
            borderRadius: '999px',
            background: 'var(--primary-soft)',
            color: 'var(--primary)',
            fontSize: '0.78rem',
            fontWeight: 700,
            marginBottom: '0.75rem',
          }}
        >
          <Code2 size={15} /> Código Python 100 % ejecutable · Cero pip install
        </span>
        <h2
          style={{
            fontSize: 'clamp(1.85rem, 4vw, 2.65rem)',
            color: 'var(--text-light)',
            fontWeight: 800,
            letterSpacing: '-0.03em',
            marginBottom: '0.6rem',
          }}
        >
          Estudio de Dedicatorias en Python
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '1.02rem', maxWidth: '54ch', margin: '0 auto', lineHeight: 1.55 }}>
          Personaliza nombres y mensaje, previsualiza el resultado y copia o descarga el archivo <code>.py</code> listo para ejecutar en VS Code, IDLE, Thonny, Replit o Pydroid 3.
        </p>
      </div>

      {/* 6 Python Templates Selector */}
      <div className="py-projects-grid">
        {PYTHON_PROJECTS.map((proj) => {
          const Icon = proj.icon;
          const isSelected = proj.id === activeProject.id;
          return (
            <button
              key={proj.id}
              type="button"
              onClick={() => handleSelectProject(proj)}
              className={`py-project-card ${isSelected ? 'active' : ''}`}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', width: '100%' }}>
                <span className="py-project-icon">
                  <Icon size={18} />
                </span>
                <span className="py-project-badge">{proj.badge}</span>
              </div>
              <strong className="py-project-title">{proj.title}</strong>
              <span className="py-project-desc">{proj.description}</span>
            </button>
          );
        })}
      </div>

      {/* Main Split Workbench: Form + Live Canvas Preview | Code Output */}
      <div className="py-workbench">
        {/* Left column: Controls + Visual Preview */}
        <div className="py-panel">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <h3 style={{ fontSize: '1.08rem', color: 'var(--text-light)', margin: 0, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <Sparkles size={17} color="var(--primary)" /> Personaliza tu script
            </h3>
            <span style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-muted)' }}>
              {activeProject.runtime}
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem', color: 'var(--text-muted)' }}>
                Para (Nombre)
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. María"
                style={{ padding: '0.7rem 0.9rem', fontSize: '0.92rem', borderRadius: '11px' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem', color: 'var(--text-muted)' }}>
                De parte de
              </label>
              <input
                type="text"
                value={sender}
                onChange={(e) => setSender(e.target.value)}
                placeholder="Ej. Percy"
                style={{ padding: '0.7rem 0.9rem', fontSize: '0.92rem', borderRadius: '11px' }}
              />
            </div>
          </div>

          <div style={{ marginBottom: '0.85rem' }}>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem', color: 'var(--text-muted)' }}>
              Mensaje personalizado
            </label>
            <textarea
              rows={2}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Escribe tu dedicatoria..."
              style={{ padding: '0.7rem 0.9rem', fontSize: '0.92rem', borderRadius: '11px', resize: 'vertical' }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1.1rem' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)' }}>Color destacado:</span>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              {ACCENT_SWATCHES.map((sw) => (
                <button
                  key={sw.hex}
                  type="button"
                  title={sw.label}
                  aria-label={sw.label}
                  onClick={() => setAccent(sw.hex)}
                  style={{
                    width: '26px',
                    height: '26px',
                    borderRadius: '999px',
                    background: sw.hex,
                    border: accent === sw.hex ? '2px solid var(--text-light)' : '2px solid transparent',
                    outline: accent === sw.hex ? '2px solid var(--primary)' : 'none',
                    cursor: 'pointer',
                  }}
                />
              ))}
            </div>
          </div>

          <div style={{ marginBottom: '0.5rem', fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <Play size={14} color="var(--primary)" /> Vista previa del resultado
          </div>
          <PythonPreviewCanvas
            projectId={activeProject.id}
            name={name}
            sender={sender}
            message={message}
            accent={accent}
          />
        </div>

        {/* Right column: Copyable Python Code + Run Instructions */}
        <div className="py-panel py-code-panel">
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '0.9rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Terminal size={17} color="var(--primary)" />
              <strong style={{ fontSize: '0.95rem', color: 'var(--text-light)' }}>
                {activeProject.id.replace('py-', '')}.py
              </strong>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button type="button" onClick={handleCopy} className="btn btn-primary" style={{ padding: '0.55rem 1rem', fontSize: '0.85rem' }}>
                {copied ? <Check size={16} /> : <Copy size={16} />}
                <span>{copied ? '¡Código copiado!' : 'Copiar código'}</span>
              </button>
              <button type="button" onClick={handleDownloadPy} className="btn btn-secondary" style={{ padding: '0.55rem 1rem', fontSize: '0.85rem' }}>
                <Download size={16} />
                <span>Descargar .py</span>
              </button>
            </div>
          </div>

          <pre className="py-code-box" aria-label="Código fuente Python ejecutable">
            <code>{generatedCode}</code>
          </pre>

          <div className="py-run-tips">
            <strong>¿Cómo ejecutarlo en 10 segundos?</strong>
            <span>
              <strong>PC (Windows / Mac / Linux):</strong> guarda o descarga el archivo y corre <code>python archivo.py</code> en VS Code, IDLE o Thonny.{' '}
              <strong>Sin instalar nada:</strong> pégalo en <em>trinket.io/turtle</em> o <em>Replit</em>.{' '}
              <strong>Android:</strong> ábrelo con la app gratuita <em>Pydroid 3</em>.
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
