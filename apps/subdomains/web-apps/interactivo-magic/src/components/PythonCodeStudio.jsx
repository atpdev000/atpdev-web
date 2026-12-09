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
  Send,
  Clock,
  Phone,
  Users,
} from 'lucide-react';

function pyStr(value) {
  return JSON.stringify(String(value ?? '').replace(/\r\n/g, '\n'));
}

function getUpcomingYear() {
  const now = new Date();
  return now.getMonth() >= 10 ? now.getFullYear() + 1 : now.getFullYear();
}

function cleanPhone(raw) {
  const digits = String(raw || '').replace(/[^0-9]/g, '');
  return digits ? `+${digits}` : '+51999888777';
}

const WA_QUICK_MESSAGES = [
  { label: '🎄 Navidad', text: '¡Feliz Navidad, {nombre}! 🎄✨ Que esta noche llene tu hogar de paz, salud y abrazos sinceros.' },
  { label: '🥂 Año Nuevo', text: `¡Feliz Año Nuevo ${getUpcomingYear()}, {nombre}! 🥂🎆 Que este año venga cargado de éxitos y alegrías.` },
  { label: '❤️ Dedicatoria', text: 'Hola {nombre} ❤️ Solo pasaba a recordarte lo especial que eres para mí. ¡Que tengas un día increíble!' },
  { label: '📅 Recordatorio', text: 'Hola {nombre}, te envío este mensaje programado con Python para recordarte nuestra reunión de hoy. ¡Nos vemos!' },
];

const WA_MODES = [
  {
    id: 'pywhatkit-instant',
    label: 'Automático inmediato (pywhatkit)',
    pipCmd: 'pip install pywhatkit',
    runtime: 'Python + pywhatkit',
  },
  {
    id: 'pywhatkit-love-loop',
    label: '❤️ Bucle 100 Te Amo (for)',
    pipCmd: 'pip install pywhatkit',
    runtime: 'Python for + pywhatkit',
  },
  {
    id: 'pywhatkit-schedule',
    label: 'Programar hora exacta (pywhatkit)',
    pipCmd: 'pip install pywhatkit',
    runtime: 'Python + pywhatkit',
  },
  {
    id: 'stdlib-web',
    label: 'Sin instalar nada (estándar)',
    pipCmd: '',
    runtime: 'Solo librería estándar',
  },
  {
    id: 'pywhatkit-list',
    label: 'Lista de contactos (saludo personalizado)',
    pipCmd: 'pip install pywhatkit',
    runtime: 'Python + pywhatkit',
  },
];

const WA_LOOP_QUICK_PHRASES = [
  { label: '❤️ Te amo', text: 'Te amo, {nombre}' },
  { label: '💖 Eres mi todo', text: 'Eres lo mejor de mi vida, {nombre}' },
  { label: '🌹 Te extraño', text: 'Te extraño muchísimo, {nombre}' },
  { label: '🎄 Feliz Navidad', text: '¡Feliz Navidad, {nombre}!' },
];

const WHATSAPP_HEART_ART = [
  '🤍🤍❤️❤️🤍🤍❤️❤️🤍🤍',
  '🤍❤️❤️❤️❤️❤️❤️❤️❤️🤍',
  '❤️❤️❤️❤️❤️❤️❤️❤️❤️❤️',
  '❤️❤️❤️❤️❤️❤️❤️❤️❤️❤️',
  '🤍❤️❤️❤️❤️❤️❤️❤️❤️🤍',
  '🤍🤍❤️❤️❤️❤️❤️❤️🤍🤍',
  '🤍🤍🤍❤️❤️❤️❤️🤍🤍🤍',
  '🤍🤍🤍🤍❤️❤️🤍🤍🤍🤍',
].join('\n');

const ACROSTIC_BANK = {
  A: [
    'Adoro cada sonrisa, abrazo y momento que comparto contigo',
    'Amo tu forma de ser, tu ternura y la paz que me das',
    'A tu lado cualquier día común se convierte en mi favorito',
  ],
  B: [
    'Brillas con una luz propia que enamora a cualquiera',
    'Basta escuchar tu voz para que todo mi día mejore',
  ],
  C: [
    'Contigo aprendí lo bonito que es querer sin medida',
    'Cada recuerdo a tu lado vale oro para mi corazón',
  ],
  D: [
    'Desde que llegaste, mi vida tiene mil razones más para sonreír',
    'Daría todo por verte feliz hoy, mañana y siempre',
  ],
  E: [
    'Eres mi lugar favorito en todo el mundo entero',
    'En tus ojos encuentro la calma que siempre busqué',
    'Eres ese detalle hermoso que le da sentido a mis días',
  ],
  F: [
    'Felicidad es poder caminar de tu mano hacia nuestros sueños',
    'Formas parte de mis pensamientos más bonitos cada día',
  ],
  G: [
    'Gracias por existir y por coincidir conmigo en esta vida',
    'Guardo cada instante contigo como mi mayor tesoro',
  ],
  H: [
    'Haces que lo cotidiano se vuelva mágico solo con estar cerca',
    'Hoy y siempre te elegiría a ti sin dudarlo ni un segundo',
  ],
  I: [
    'Iluminas hasta mis días más grises con una sola sonrisa',
    'Inmenso es el cariño sincero que siento por ti',
  ],
  J: [
    'Juntos somos el mejor equipo y la historia más bonita',
    'Jamás me cansaré de recordarte lo especial que eres',
  ],
  K: [
    'Kilómetros de abrazos y besos te debo por hacerme tan feliz',
  ],
  L: [
    'Llegaste a mi vida para llenarla de amor, risas y calma',
    'Lo mejor de mi día siempre empieza cuando hablo contigo',
  ],
  M: [
    'Me encantas tal y como eres, con cada pequeño detalle',
    'Mi corazón late más feliz cada vez que escucha tu nombre',
  ],
  N: [
    'Nunca imaginé encontrar a alguien tan increíble como tú',
    'No importa el tiempo que pase, me sigues enamorando igual',
  ],
  'Ñ': [
    'Ñoñerías, risas y momentos tiernos solo quiero vivirlos contigo',
  ],
  O: [
    'Ojalá nunca se nos acaben las ganas de reír y soñar juntos',
    'Orgulloso estoy de la persona maravillosa que eres',
  ],
  P: [
    'Pensar en ti es mi parte favorita al despertar y al dormir',
    'Para mí eres el regalo más bonito que me dio la vida',
  ],
  Q: [
    'Qué suerte tan grande la mía de tenerte en mi camino',
    'Quiero seguir creando recuerdos inolvidables a tu lado',
  ],
  R: [
    'Regalas alegría y calidez a cada lugar al que llegas',
    'Razones para quererte me sobran todos los días del año',
  ],
  S: [
    'Siempre tendrás en mí un abrazo sincero y un apoyo real',
    'Solo tú logras sacarme una sonrisa en medio de cualquier día',
  ],
  T: [
    'Tu mirada tiene una magia que me conquista una y otra vez',
    'Te amo bonito, sincero y con todo mi corazón',
  ],
  U: [
    'Única, especial e irremplazable: así eres tú para mí',
  ],
  V: [
    'Valoro cada palabra, cada gesto y cada risa compartida contigo',
    'Vivir la vida a tu lado es mi plan favorito para siempre',
  ],
  W: [
    'Wow, todavía me sorprende la suerte de haberte conocido',
  ],
  X: [
    'X siempre guardaré un lugar especial para ti en mi corazón',
  ],
  Y: [
    'Yo te elegiría a ti en esta y en mil vidas más',
    'Y cada día descubro una nueva razón para quererte más',
  ],
  Z: [
    'Zarpemos juntos hacia todas las aventuras que nos esperan',
  ],
};

function buildAcrosticLines(rawName, useHearts = true) {
  const clean = String(rawName || 'AMOR').trim() || 'AMOR';
  const hearts = ['❤️', '💖', '💕', '💗', '🌹', '✨'];
  const usedCount = {};
  const lines = [];
  let idx = 0;

  for (const ch of clean) {
    if (!/[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ]/.test(ch)) continue;
    const upper = ch.toUpperCase();
    const key =
      upper === 'Ñ'
        ? 'Ñ'
        : upper.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const pool = ACROSTIC_BANK[key] || ['Eres una persona maravillosa que ilumina mi vida'];
    const pickIdx = (usedCount[key] || 0) % pool.length;
    usedCount[key] = (usedCount[key] || 0) + 1;
    const icon = useHearts ? ` ${hearts[idx % hearts.length]}` : '';
    lines.push(`*${upper}:* ${pool[pickIdx]}${icon}`);
    idx++;
  }
  return lines;
}

const ROMANTIC_RANDOM_PHRASES = [
  'Te amo muchísimo, {nombre}, más de lo que las palabras alcanzan a decir',
  'Eres mi lugar favorito en todo el mundo, {nombre}',
  'Contigo cualquier día normal se vuelve mágico',
  'Tu sonrisa tiene el poder de iluminar hasta mis días grises',
  'Gracias por existir y por coincidir conmigo en esta vida, {nombre}',
  'Te elegiría a ti en esta y en mil vidas más',
  'Cada mensaje tuyo me saca una sonrisa instantánea',
  'Pensar en ti es mi parte favorita de todos los días',
  'Qué suerte la mía de tenerte cerca, {nombre}',
  'Me encantas tal y como eres, sin cambiarle nada',
  'Eres la persona con la que quiero compartir todos mis sueños',
  'A tu lado todo se siente más bonito y tranquilo',
  'No importa cuántos días pasen, me sigues enamorando igual, {nombre}',
  'Eres mi pensamiento bonito al despertar y antes de dormir',
  'Gracias por llenarme la vida de abrazos, risas y paz',
  'Me haces creer que las cosas más lindas existen de verdad',
  'Contigo aprendí lo bonito que es querer sin medida',
  'Tu voz es mi sonido favorito del mundo, {nombre}',
  'Si pudiera pedir un deseo hoy, volvería a pedirte a ti',
  'Eres ese detalle lindo que le da sentido a mis días',
  'Admiro tu forma de ser, tu fuerza y tu corazón enorme',
  'Mi plan favorito siempre será cualquier plan contigo',
  'Llegaste a mi vida para hacerla mil veces más feliz, {nombre}',
  'Me encanta la paz que siento cuando hablo contigo',
  'Eres mi persona favorita hoy, mañana y siempre',
  'Cada momento a tu lado vale oro para mí',
  'Te quiero bonito, sincero y para siempre, {nombre}',
  'Solo pasaba a recordarte lo increíble y especial que eres',
  'Ojalá nunca se nos acaben las ganas de reír juntos',
  'Te amo con todo mi corazón, {nombre}',
];

function buildWhatsAppPythonCode({
  waMode,
  phone,
  name,
  sender,
  message,
  hour,
  minute,
  contactsText,
  loopCount = 10,
  loopNumbered = false,
  loopHearts = true,
  loopDelivery = 'separate',
  loopContent = 'random',
  loopDrawHeart = true,
}) {
  const safePhone = cleanPhone(phone);
  const safeName = name || 'mi amor';
  const resolvedMsg = (message || '').replace(/\{nombre\}/gi, safeName);
  const fullMsg = sender ? `${resolvedMsg}\n\n— ${sender}` : resolvedMsg;
  const h = Math.max(0, Math.min(23, Number.parseInt(hour, 10) || 0));
  const m = Math.max(0, Math.min(59, Number.parseInt(minute, 10) || 0));
  const maxLoop = loopDelivery === 'separate' ? 30 : 100;
  const safeCount = Math.max(1, Math.min(maxLoop, Number.parseInt(loopCount, 10) || (loopDelivery === 'separate' ? 10 : 50)));

  if (waMode === 'pywhatkit-love-loop') {
    const basePhrase = resolvedMsg.trim() || `Te amo, ${safeName}`;
    const phrasesPyList = ROMANTIC_RANDOM_PHRASES
      .map((p) => `    ${pyStr(p.replace(/\{nombre\}/gi, safeName))},`)
      .join('\n');
    const acrosticList = buildAcrosticLines(safeName, loopHearts);
    const acrosticPyList = acrosticList.map((line) => `    ${pyStr(line)},`).join('\n');

    if (loopContent === 'acrostic') {
      if (loopDelivery === 'separate') {
        return `# -*- coding: utf-8 -*-
# Generado en InteractivoMagic (https://magic.atpdev.dev)
# Usa tu WhatsApp YA ABIERTO (Web o Desktop): espera a que entres al chat y envía Corazón + Acróstico de ${safeName}
# Paso 1 (solo la primera vez): pip install pyautogui pyperclip
# Paso 2: ten abierto el chat de ${safeName} en WhatsApp y corre -> python acrostico_amor.py

import ctypes
import platform
import time
import pyautogui
import pyperclip

# Seguridad: mueve el mouse a la esquina superior izquierda para detener al instante
pyautogui.FAILSAFE = True

DESTINATARIO = ${pyStr(safeName)}
PAUSA_SEGUNDOS = 1.6
DIBUJAR_CORAZON = ${loopDrawHeart ? 'True' : 'False'}
FIRMA = ${pyStr(sender || '')}

CORAZON_ARTE = ${pyStr(WHATSAPP_HEART_ART)}

ACROSTICO = [
${acrosticPyList}
]

es_windows = platform.system() == "Windows"
tecla_pegar = "command" if platform.system() == "Darwin" else "ctrl"

def titulo_ventana_activa():
    if not es_windows:
        return ""
    hwnd = ctypes.windll.user32.GetForegroundWindow()
    largo = ctypes.windll.user32.GetWindowTextLengthW(hwnd)
    buf = ctypes.create_unicode_buffer(largo + 1)
    ctypes.windll.user32.GetWindowTextW(hwnd, buf, largo + 1)
    return buf.value.lower()

def esperar_whatsapp():
    if es_windows:
        print(f"Cambia a tu ventana de WhatsApp (Web o Desktop) en el chat de {DESTINATARIO} y haz clic en 'Escribe un mensaje'...")
        print("Esperando a que WhatsApp esté en primer plano (NO abrirá otra pestaña)...")
        while "whatsapp" not in titulo_ventana_activa():
            time.sleep(0.3)
        print("¡WhatsApp detectado! Empezando en 2 segundos (asegúrate de tener el cursor en el cuadro de texto)...")
        time.sleep(2.0)
    else:
        print(f"Cambia a tu chat de WhatsApp de {DESTINATARIO} y haz clic en la caja de texto...")
        for seg in range(6, 0, -1):
            print(f"Empezando en {seg}...")
            time.sleep(1)

def enviar_burbuja(texto):
    # Si saliste de WhatsApp, pausa hasta que vuelvas (nunca pega en VS Code ni PowerShell)
    if es_windows:
        while "whatsapp" not in titulo_ventana_activa():
            time.sleep(0.4)
    # Portapapeles: garantiza emojis ❤️💖🌹✨ 100 % nítidos sin rombos
    pyperclip.copy(texto)
    time.sleep(0.15)
    pyautogui.hotkey(tecla_pegar, "v")
    time.sleep(0.35)
    pyautogui.press("enter")

esperar_whatsapp()

if DIBUJAR_CORAZON:
    enviar_burbuja(CORAZON_ARTE)
    time.sleep(PAUSA_SEGUNDOS)

enviar_burbuja(f"✨ *Para ti, {DESTINATARIO}* ✨")
time.sleep(PAUSA_SEGUNDOS)

for linea in ACROSTICO:
    enviar_burbuja(linea)
    print(f"Enviado: {linea}")
    time.sleep(PAUSA_SEGUNDOS)

if FIRMA:
    enviar_burbuja(f"Con todo mi amor, *{FIRMA}* ❤️")

print("¡Acróstico romántico enviado letra por letra al 100 %! ❤️")
`;
      }

      return `# -*- coding: utf-8 -*-
# Generado en InteractivoMagic (https://magic.atpdev.dev)
# Envía un Corazón de Emojis + Acróstico completo con el nombre en 1 solo mensaje de WhatsApp
# Paso 1 (solo la primera vez): pip install pywhatkit
# Paso 2: inicia sesión en WhatsApp Web y ejecuta -> python acrostico_amor.py

import pywhatkit

TELEFONO = ${pyStr(safePhone)}  # Incluye código de país (ej. +51 Perú)
DESTINATARIO = ${pyStr(safeName)}
DIBUJAR_CORAZON = ${loopDrawHeart ? 'True' : 'False'}
FIRMA = ${pyStr(sender || '')}

CORAZON_ARTE = ${pyStr(WHATSAPP_HEART_ART)}

ACROSTICO = [
${acrosticPyList}
]

bloques = []
if DIBUJAR_CORAZON:
    bloques.append(CORAZON_ARTE)
bloques.append(f"✨ *Para ti, {DESTINATARIO}* ✨")
bloques.append("\\n".join(ACROSTICO))
if FIRMA:
    bloques.append(f"— Con todo mi amor, *{FIRMA}* ❤️")

MENSAJE_COMPLETO = "\\n\\n".join(bloques)

print(f"Enviando acróstico de {DESTINATARIO} a {TELEFONO}...")

pywhatkit.sendwhatmsg_instantly(
    phone_no=TELEFONO,
    message=MENSAJE_COMPLETO,
    wait_time=15,
    tab_close=True,
    close_time=4,
)

print("¡Acróstico enviado con éxito! ❤️")
`;
    }

    if (loopDelivery === 'separate') {
      return `# -*- coding: utf-8 -*-
# Generado en InteractivoMagic (https://magic.atpdev.dev)
# Usa tu WhatsApp YA ABIERTO (Web o Desktop): espera a que entres al chat y envía ${safeCount} mensajes UNO POR UNO
# Paso 1 (solo la primera vez): pip install pyautogui pyperclip
# Paso 2: ten abierto el chat de ${safeName} en WhatsApp y corre -> python bucle_mensajes_amor.py

import ctypes
import platform
import random
import time
import pyautogui
import pyperclip

# Seguridad: mueve el mouse a la esquina superior izquierda para detener al instante
pyautogui.FAILSAFE = True

DESTINATARIO = ${pyStr(safeName)}
CANTIDAD = ${safeCount}
PAUSA_SEGUNDOS = 1.6          # Pausa humana segura entre cada burbuja
MODO_ALEATORIO = ${loopContent === 'random' ? 'True' : 'False'}
DIBUJAR_CORAZON = ${loopDrawHeart ? 'True' : 'False'}
FRASE_FIJA = ${pyStr(basePhrase)}
NUMERAR = ${loopNumbered ? 'True' : 'False'}
USAR_CORAZONES = ${loopHearts ? 'True' : 'False'}
FIRMA = ${pyStr(sender || '')}
CORAZONES = ["❤️", "💖", "💕", "💗", "🌹", "✨"]

CORAZON_ARTE = ${pyStr(WHATSAPP_HEART_ART)}

FRASES_AMOR = [
${phrasesPyList}
]

es_windows = platform.system() == "Windows"
tecla_pegar = "command" if platform.system() == "Darwin" else "ctrl"

def titulo_ventana_activa():
    if not es_windows:
        return ""
    hwnd = ctypes.windll.user32.GetForegroundWindow()
    largo = ctypes.windll.user32.GetWindowTextLengthW(hwnd)
    buf = ctypes.create_unicode_buffer(largo + 1)
    ctypes.windll.user32.GetWindowTextW(hwnd, buf, largo + 1)
    return buf.value.lower()

def esperar_whatsapp():
    if es_windows:
        print(f"Cambia a tu ventana de WhatsApp (Web o Desktop) en el chat de {DESTINATARIO} y haz clic en 'Escribe un mensaje'...")
        print("Esperando a que WhatsApp esté en primer plano (NO abrirá otra pestaña)...")
        while "whatsapp" not in titulo_ventana_activa():
            time.sleep(0.3)
        print("¡WhatsApp detectado! Empezando en 2 segundos (asegúrate de tener el cursor en el cuadro de texto)...")
        time.sleep(2.0)
    else:
        print(f"Cambia a tu chat de WhatsApp de {DESTINATARIO} y haz clic en la caja de texto...")
        for seg in range(6, 0, -1):
            print(f"Empezando en {seg}...")
            time.sleep(1)

def enviar_burbuja(texto):
    # Si cambias de ventana, pausa hasta volver a WhatsApp (nunca pega en VS Code ni PowerShell)
    if es_windows:
        while "whatsapp" not in titulo_ventana_activa():
            time.sleep(0.4)
    # Usar portapapeles evita que los emojis salgan como rombos en Windows
    pyperclip.copy(texto)
    time.sleep(0.15)
    pyautogui.hotkey(tecla_pegar, "v")
    time.sleep(0.35)
    pyautogui.press("enter")

# Preparar lista sin repetir frases consecutivas
pool = FRASES_AMOR[:]
random.shuffle(pool)

esperar_whatsapp()

if DIBUJAR_CORAZON:
    enviar_burbuja(CORAZON_ARTE)
    time.sleep(PAUSA_SEGUNDOS)

for i in range(1, CANTIDAD + 1):
    if MODO_ALEATORIO:
        if not pool:
            pool = FRASES_AMOR[:]
            random.shuffle(pool)
        texto_base = pool.pop()
    else:
        texto_base = FRASE_FIJA

    prefijo = f"{i}. " if NUMERAR else ""
    icono = f" {CORAZONES[(i - 1) % len(CORAZONES)]}" if USAR_CORAZONES else ""
    mensaje = f"{prefijo}{texto_base}{icono}"

    enviar_burbuja(mensaje)
    print(f"[{i}/{CANTIDAD}] Enviado: {mensaje}")
    time.sleep(PAUSA_SEGUNDOS)

if FIRMA:
    enviar_burbuja(f"Con todo mi amor, *{FIRMA}* ❤️")

print(f"¡Listo! Se enviaron {CANTIDAD} mensajes bonitos uno por uno al 100 % ❤️")
`;
    }

    return `# -*- coding: utf-8 -*-
# Generado en InteractivoMagic (https://magic.atpdev.dev)
# Bucle Python romántico (${safeCount} líneas + corazón de emojis en 1 solo mensaje — sin riesgo de bloqueo)
# Paso 1 (solo la primera vez): pip install pywhatkit
# Paso 2: inicia sesión en WhatsApp Web y ejecuta -> python bucle_mensajes_amor.py

import random
import pywhatkit

TELEFONO = ${pyStr(safePhone)}  # Incluye código de país (ej. +51 Perú)
CANTIDAD = ${safeCount}
MODO_ALEATORIO = ${loopContent === 'random' ? 'True' : 'False'}
DIBUJAR_CORAZON = ${loopDrawHeart ? 'True' : 'False'}
FRASE_FIJA = ${pyStr(basePhrase)}
NUMERAR = ${loopNumbered ? 'True' : 'False'}
USAR_CORAZONES = ${loopHearts ? 'True' : 'False'}
FIRMA = ${pyStr(sender || '')}
CORAZONES = ["❤️", "💖", "💕", "💗", "🌹", "✨"]

CORAZON_ARTE = ${pyStr(WHATSAPP_HEART_ART)}

FRASES_AMOR = [
${phrasesPyList}
]

pool = FRASES_AMOR[:]
random.shuffle(pool)

lineas = []
if DIBUJAR_CORAZON:
    lineas.append(CORAZON_ARTE + "\\n")

for i in range(1, CANTIDAD + 1):
    if MODO_ALEATORIO:
        if not pool:
            pool = FRASES_AMOR[:]
            random.shuffle(pool)
        texto_base = pool.pop()
    else:
        texto_base = FRASE_FIJA

    prefijo = f"{i}. " if NUMERAR else ""
    icono = f" {CORAZONES[(i - 1) % len(CORAZONES)]}" if USAR_CORAZONES else ""
    lineas.append(f"{prefijo}{texto_base}{icono}")

if FIRMA:
    lineas.append(f"\\n— Con todo mi amor, *{FIRMA}* ❤️")

MENSAJE_COMPLETO = "\\n".join(lineas)

print(f"Generadas {CANTIDAD} líneas con bucle for. Enviando a {TELEFONO}...")

pywhatkit.sendwhatmsg_instantly(
    phone_no=TELEFONO,
    message=MENSAJE_COMPLETO,
    wait_time=15,
    tab_close=True,
    close_time=4,
)

print(f"¡Bucle de {CANTIDAD} líneas enviado con éxito!")
`;
  }

  if (waMode === 'stdlib-web') {
    return `# -*- coding: utf-8 -*-
# Generado en InteractivoMagic (https://magic.atpdev.dev)
# 100 % librería estándar (NO requiere pip install) — usa web.whatsapp.com para emojis 100 % nítidos
# Ejecuta con: python enviar_whatsapp.py

import webbrowser
import urllib.parse

TELEFONO = ${pyStr(safePhone.replace('+', ''))}  # Código país + número sin '+'
MENSAJE = ${pyStr(fullMsg)}

url = f"https://web.whatsapp.com/send?phone={TELEFONO}&text={urllib.parse.quote(MENSAJE)}"
print("Abriendo WhatsApp Web con tu mensaje y emojis listos para enviar...")
webbrowser.open(url)
`;
  }

  if (waMode === 'pywhatkit-schedule') {
    return `# -*- coding: utf-8 -*-
# Generado en InteractivoMagic (https://magic.atpdev.dev)
# Paso 1 (solo la primera vez): pip install pywhatkit
# Paso 2: ten abierta tu sesión de WhatsApp Web en tu navegador
# Paso 3: ejecuta -> python programar_whatsapp.py

import pywhatkit

TELEFONO = ${pyStr(safePhone)}  # Incluye código de país (ej. +51 Perú)
MENSAJE = ${pyStr(fullMsg)}
HORA = ${h}       # Formato 24h (0 a 23)
MINUTO = ${m}     # Minuto exacto (0 a 59)

print(f"Programando mensaje para {TELEFONO} a las {HORA:02d}:{MINUTO:02d}...")

pywhatkit.sendwhatmsg(
    phone_no=TELEFONO,
    message=MENSAJE,
    time_hour=HORA,
    time_min=MINUTO,
    wait_time=15,
    tab_close=True,
    close_time=4,
)

print("¡Mensaje enviado por WhatsApp con éxito!")
`;
  }

  if (waMode === 'pywhatkit-list') {
    const rawLines = String(contactsText || '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const parsedContacts = (rawLines.length > 0
      ? rawLines
      : [`${name || 'María'}, ${safePhone}`, 'Carlos, +51988777666']
    ).slice(0, 15).map((line) => {
      const parts = line.split(/[,;|]|\s+-\s+/).map((p) => p.trim());
      return {
        nombre: parts[0] || 'Amigo(a)',
        telefono: cleanPhone(parts[1] || safePhone),
      };
    });

    const contactsPy = parsedContacts
      .map((c) => `    {"nombre": ${pyStr(c.nombre)}, "telefono": ${pyStr(c.telefono)}},`)
      .join('\n');

    return `# -*- coding: utf-8 -*-
# Generado en InteractivoMagic (https://magic.atpdev.dev)
# Paso 1 (solo la primera vez): pip install pywhatkit
# Paso 2: inicia sesión en WhatsApp Web y ejecuta -> python saludos_whatsapp.py

import time
import pywhatkit

PLANTILLA = ${pyStr(sender ? `${message || ''}\n\n— ${sender}` : (message || ''))}

CONTACTOS = [
${contactsPy}
]

for c in CONTACTOS:
    texto = PLANTILLA.replace("{nombre}", c["nombre"])
    print(f"Enviando saludo a {c['nombre']} ({c['telefono']})...")
    pywhatkit.sendwhatmsg_instantly(
        phone_no=c["telefono"],
        message=texto,
        wait_time=15,
        tab_close=True,
        close_time=4,
    )
    print(f"Enviado a {c['nombre']} ✓")
    time.sleep(10)  # Pausa segura entre contactos

print("¡Todos los saludos fueron enviados!")
`;
  }

  // Default: pywhatkit-instant
  return `# -*- coding: utf-8 -*-
# Generado en InteractivoMagic (https://magic.atpdev.dev)
# Paso 1 (solo la primera vez): pip install pywhatkit
# Paso 2: inicia sesión en WhatsApp Web en tu navegador
# Paso 3: ejecuta -> python enviar_whatsapp.py

import pywhatkit

TELEFONO = ${pyStr(safePhone)}  # Incluye código de país (ej. +51 Perú)
MENSAJE = ${pyStr(fullMsg)}

print(f"Enviando mensaje automático a {TELEFONO}...")

pywhatkit.sendwhatmsg_instantly(
    phone_no=TELEFONO,
    message=MENSAJE,
    wait_time=15,
    tab_close=True,
    close_time=4,
)

print("¡Mensaje enviado por WhatsApp con éxito!")
`;
}

const PYTHON_PROJECTS = [
  {
    id: 'py-whatsapp',
    featured: true,
    title: 'Enviar Mensaje por WhatsApp (Python)',
    badge: 'Más pedido',
    runtime: 'pywhatkit / Estándar',
    description: 'Genera tu script Python real para enviar o programar mensajes automáticos por WhatsApp Web a uno o varios contactos.',
    icon: Send,
    defaultAccent: '#16a34a',
    defaultMessage: WA_QUICK_MESSAGES[0].text,
  },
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

for _ in range(85):
    t.penup()
    t.goto(random.randint(-360, 360), random.randint(-280, 330))
    t.dot(random.randint(2, 5), "#f8fafc")

rect(-22, -165, 44, 58, "#6b3e26")
triangle(0, -110, 260, 125, "#0d5c3a")
triangle(0, -30, 210, 115, "#147a4c")
triangle(0, 45, 150, 105, "#1d9a61")

draw_star(0, 162, 42, "#ffd54f")

ornaments = [
    (-75, -80, ACENTO), (0, -90, "#ffd54f"), (72, -78, "#38bdf8"),
    (-52, -15, "#ffd54f"), (14, -22, ACENTO), (58, -10, "#72efdd"),
    (-30, 52, ACENTO), (28, 60, "#ffd54f"), (0, 100, "#ff9f1c"),
]
for ox, oy, col in ornaments:
    t.penup()
    t.goto(ox, oy)
    t.dot(14, col)

draw_gift(-125, -172, 46, ACENTO, "#ffd54f")
draw_gift(-23, -180, 48, "#1d8a5b", "#ffd54f")
draw_gift(78, -172, 46, "#2563eb", "#ffe082")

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

for _ in range(70):
    t.penup()
    t.goto(random.randint(-370, 370), random.randint(-300, 310))
    t.dot(random.randint(2, 4), "#e2e8f0")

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

phi = 137.508 * (math.pi / 180.0)
for n in range(130):
    r = 3.6 * math.sqrt(n)
    theta = n * phi
    x = r * math.cos(theta)
    y = 40 + r * math.sin(theta)
    t.penup()
    t.goto(x, y)
    t.dot(6, "#451a03" if n % 2 == 0 else "#78350f")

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
    description: 'Dibuja una rosa matemática r = a·sen(5θ) con tallo verde y dedicatoria elegante.',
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

t.penup()
t.goto(0, 45)
t.setheading(-90)
t.pencolor("#15803d")
t.pensize(8)
t.pendown()
t.forward(235)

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

function WhatsAppPreviewCard({
  name,
  phone,
  sender,
  message,
  waMode,
  hour,
  minute,
  loopCount = 10,
  loopNumbered = false,
  loopHearts = true,
  loopDelivery = 'separate',
  loopContent = 'random',
  loopDrawHeart = true,
}) {
  const safeName = name || 'María';
  const resolved = (message || '').replace(/\{nombre\}/gi, safeName);
  const displayTime =
    waMode === 'pywhatkit-schedule'
      ? `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
      : 'Ahora';

  const previewBubbles = useMemo(() => {
    if (waMode !== 'pywhatkit-love-loop') {
      return [sender ? `${resolved}\n\n— ${sender}` : resolved];
    }

    if (loopContent === 'acrostic') {
      const acroLines = buildAcrosticLines(safeName, loopHearts).map((l) => l.replace(/\*/g, ''));
      if (loopDelivery === 'separate') {
        const bubbles = [];
        if (loopDrawHeart) bubbles.push(WHATSAPP_HEART_ART);
        const shown = acroLines.slice(0, 3);
        bubbles.push(...shown);
        if (acroLines.length > 3) {
          bubbles.push(`... (+${acroLines.length - 3} letras más del acróstico de ${safeName})`);
        }
        if (sender) bubbles.push(`Con todo mi amor, ${sender} ❤️`);
        return bubbles;
      }
      const blocks = [];
      if (loopDrawHeart) blocks.push(WHATSAPP_HEART_ART);
      blocks.push(`✨ Para ti, ${safeName} ✨`);
      blocks.push(acroLines.join('\n'));
      if (sender) blocks.push(`— Con todo mi amor, ${sender} ❤️`);
      return [blocks.join('\n\n')];
    }

    const hearts = ['❤️', '💖', '💕', '💗', '🌹', '✨'];
    const maxLoop = loopDelivery === 'separate' ? 30 : 100;
    const total = Math.max(1, Math.min(maxLoop, Number.parseInt(loopCount, 10) || 10));
    const fixedPhrase = resolved.trim() || `Te amo, ${safeName}`;
    const mkLine = (idx) => {
      const base =
        loopContent === 'random'
          ? ROMANTIC_RANDOM_PHRASES[(idx - 1) % ROMANTIC_RANDOM_PHRASES.length].replace(/\{nombre\}/gi, safeName)
          : fixedPhrase;
      const pref = loopNumbered ? `${idx}. ` : '';
      const icon = loopHearts ? ` ${hearts[(idx - 1) % hearts.length]}` : '';
      return `${pref}${base}${icon}`;
    };

    if (loopDelivery === 'separate') {
      const bubbles = [];
      if (loopDrawHeart) bubbles.push(WHATSAPP_HEART_ART);
      const shown = Math.min(3, total);
      for (let i = 1; i <= shown; i++) bubbles.push(mkLine(i));
      if (total > 3) {
        bubbles.push(`... (+${total - 3} burbujas bonitas más, 1 cada 1.8 s)`);
      }
      if (sender) bubbles.push(`Con todo mi amor, ${sender} ❤️`);
      return bubbles;
    }

    const lines = [];
    if (loopDrawHeart) lines.push(WHATSAPP_HEART_ART + '\n');
    const headCount = Math.min(4, total);
    for (let i = 1; i <= headCount; i++) lines.push(mkLine(i));
    if (total > 5) lines.push(`... (+${total - 5} líneas más del bucle) ...`);
    if (total > 4) lines.push(mkLine(total));
    if (sender) lines.push(`\n— Con todo mi amor, ${sender} ❤️`);
    return [lines.join('\n')];
  }, [waMode, resolved, sender, safeName, loopCount, loopNumbered, loopHearts, loopDelivery, loopContent, loopDrawHeart]);

  return (
    <div
      style={{
        borderRadius: '16px',
        overflow: 'hidden',
        border: '1px solid var(--glass-border)',
        background: '#0b141a',
        color: '#e9edef',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* WhatsApp Top Bar */}
      <div
        style={{
          background: '#1f2c34',
          padding: '0.7rem 1rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.6rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <div
            style={{
              width: '34px',
              height: '34px',
              borderRadius: '999px',
              background: '#16a34a',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              fontSize: '0.9rem',
            }}
          >
            {(name || 'M').slice(0, 1).toUpperCase()}
          </div>
          <div style={{ textAlign: 'left' }}>
            <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#ffffff' }}>
              {name || 'María'}
            </div>
            <div style={{ fontSize: '0.72rem', color: '#8696a0' }}>
              {cleanPhone(phone)} · en línea
            </div>
          </div>
        </div>
        <span
          style={{
            fontSize: '0.7rem',
            fontWeight: 700,
            padding: '3px 8px',
            borderRadius: '999px',
            background: 'rgba(22, 163, 74, 0.2)',
            color: '#4ade80',
          }}
        >
          WhatsApp Web
        </span>
      </div>

      {/* Chat Area */}
      <div
        style={{
          padding: '1.15rem 1rem',
          background: 'radial-gradient(circle at 20% 20%, rgba(22, 163, 74, 0.08), transparent 60%), #0b141a',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: '0.5rem',
          minHeight: '150px',
          justifyContent: 'center',
        }}
      >
        {previewBubbles.map((bubble, bIdx) => (
          <div
            key={bIdx}
            style={{
              maxWidth: '88%',
              background: '#005c4b',
              color: '#e9edef',
              borderRadius: '14px 2px 14px 14px',
              padding: '0.62rem 0.85rem',
              fontSize: '0.84rem',
              lineHeight: 1.45,
              textAlign: 'left',
              whiteSpace: 'pre-line',
              boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
            }}
          >
            {bubble}
            <div
              style={{
                marginTop: '0.28rem',
                fontSize: '0.66rem',
                color: '#99c4bc',
                textAlign: 'right',
              }}
            >
              {displayTime} ✓✓
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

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

    ctx.fillStyle = projectId === 'py-christmas' ? '#071320' : '#0b0a10';
    ctx.fillRect(0, 0, W, H);

    for (let i = 0; i < 42; i++) {
      const sx = (i * 97) % W;
      const sy = (i * 53) % H;
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.arc(sx, sy, (i % 2) + 0.8, 0, Math.PI * 2);
      ctx.fill();
    }

    const cx = W / 2;

    if (projectId === 'py-christmas') {
      ctx.fillStyle = '#6b3e26';
      ctx.fillRect(cx - 12, 224, 24, 30);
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
      ctx.fillStyle = '#ffd54f';
      ctx.beginPath();
      ctx.arc(cx, 70, 9, 0, Math.PI * 2);
      ctx.fill();
      [
        [cx - 38, 206, accent], [cx + 2, 212, '#ffd54f'], [cx + 42, 204, '#38bdf8'],
        [cx - 26, 162, '#ffd54f'], [cx + 16, 164, accent], [cx, 120, '#ff9f1c'],
      ].forEach(([ox, oy, c]) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(ox, oy, 4.5, 0, Math.PI * 2);
        ctx.fill();
      });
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
      ctx.strokeStyle = '#16a34a';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(cx, 150);
      ctx.lineTo(cx, 274);
      ctx.stroke();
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
  const [activeId, setActiveId] = useState('py-whatsapp');
  const [waMode, setWaMode] = useState('pywhatkit-instant');
  const [phone, setPhone] = useState('+51 999 888 777');
  const [hour, setHour] = useState('00');
  const [minute, setMinute] = useState('00');
  const [contactsText, setContactsText] = useState('María, +51999888777\nCarlos, +51988777666\nSofía, +51977666555');
  const [loopDelivery, setLoopDelivery] = useState('separate'); // 'separate' | 'single'
  const [loopContent, setLoopContent] = useState('acrostic'); // 'acrostic' | 'random' | 'repeat'
  const [loopDrawHeart, setLoopDrawHeart] = useState(true);
  const [loopCount, setLoopCount] = useState(10);
  const [loopNumbered, setLoopNumbered] = useState(false);
  const [loopHearts, setLoopHearts] = useState(true);
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [name, setName] = useState('María');
  const [sender, setSender] = useState('Percy');
  const [message, setMessage] = useState(WA_QUICK_MESSAGES[0].text);
  const [accent, setAccent] = useState('#16a34a');
  const [copied, setCopied] = useState(false);

  const featuredProject = PYTHON_PROJECTS[0];
  const creativeProjects = PYTHON_PROJECTS.slice(1);

  const activeProject = useMemo(
    () => PYTHON_PROJECTS.find((p) => p.id === activeId) || PYTHON_PROJECTS[0],
    [activeId]
  );

  const isWhatsApp = activeProject.id === 'py-whatsapp';
  const activeWaModeObj = WA_MODES.find((m) => m.id === waMode) || WA_MODES[0];

  const handleSelectProject = (proj) => {
    setActiveId(proj.id);
    setMessage(proj.defaultMessage);
    setAccent(proj.defaultAccent);
    setCopied(false);
  };

  const generatedCode = useMemo(() => {
    if (isWhatsApp) {
      return buildWhatsAppPythonCode({
        waMode,
        phone,
        name: name || 'María',
        sender: sender || '',
        message: message || WA_QUICK_MESSAGES[0].text,
        hour,
        minute,
        contactsText,
        loopCount,
        loopNumbered,
        loopHearts,
        loopDelivery,
        loopContent,
        loopDrawHeart,
      });
    }
    return activeProject.buildCode({
      name: name || 'Persona Especial',
      sender: sender || 'Con cariño',
      message: message || activeProject.defaultMessage,
      accent,
    });
  }, [isWhatsApp, waMode, phone, name, sender, message, hour, minute, contactsText, loopCount, loopNumbered, loopHearts, loopDelivery, loopContent, loopDrawHeart, activeProject, accent]);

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
    const safeSlug = (name || 'mensaje')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'mensaje';
    const prefix = isWhatsApp ? `whatsapp_${waMode.replace('pywhatkit-', '')}` : activeProject.id.replace('py-', '');
    const fileName = `${prefix}_${safeSlug}.py`;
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

  const fullPlainMessage = useMemo(() => {
    const safeName = name || 'María';
    const resolved = (message || '').replace(/\{nombre\}/gi, safeName);
    if (waMode === 'pywhatkit-love-loop') {
      if (loopContent === 'acrostic') {
        const blocks = [];
        if (loopDrawHeart) blocks.push(WHATSAPP_HEART_ART);
        blocks.push(`✨ *Para ti, ${safeName}* ✨`);
        blocks.push(buildAcrosticLines(safeName, loopHearts).join('\n'));
        if (sender) blocks.push(`— Con todo mi amor, *${sender}* ❤️`);
        return blocks.join('\n\n');
      }
      const hearts = ['❤️', '💖', '💕', '💗', '🌹', '✨'];
      const maxLoop = loopDelivery === 'separate' ? 30 : 100;
      const total = Math.max(1, Math.min(maxLoop, Number.parseInt(loopCount, 10) || 10));
      const fixedPhrase = resolved.trim() || `Te amo, ${safeName}`;
      const lines = [];
      if (loopDrawHeart) lines.push(WHATSAPP_HEART_ART + '\n');
      for (let i = 1; i <= total; i++) {
        const base =
          loopContent === 'random'
            ? ROMANTIC_RANDOM_PHRASES[(i - 1) % ROMANTIC_RANDOM_PHRASES.length].replace(/\{nombre\}/gi, safeName)
            : fixedPhrase;
        const pref = loopNumbered ? `${i}. ` : '';
        const icon = loopHearts ? ` ${hearts[(i - 1) % hearts.length]}` : '';
        lines.push(`${pref}${base}${icon}`);
      }
      if (sender) lines.push(`\n— Con todo mi amor, *${sender}* ❤️`);
      return lines.join('\n');
    }
    return sender ? `${resolved}\n\n— ${sender}` : resolved;
  }, [name, sender, message, waMode, loopCount, loopNumbered, loopHearts, loopDelivery, loopContent, loopDrawHeart]);

  const directWaHref = useMemo(() => {
    const digits = cleanPhone(phone).replace('+', '');
    const isMobileUa =
      typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
    // Bypass wa.me & api.whatsapp.com server-side bug that turns UTF-8 emojis into replacement diamonds
    if (isMobileUa) {
      return `whatsapp://send?phone=${digits}&text=${encodeURIComponent(fullPlainMessage)}`;
    }
    return `https://web.whatsapp.com/send?phone=${digits}&text=${encodeURIComponent(fullPlainMessage)}`;
  }, [phone, fullPlainMessage]);

  const handleCopyPlainMessage = async () => {
    try {
      await navigator.clipboard.writeText(fullPlainMessage);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = fullPlainMessage;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopiedMsg(true);
    setTimeout(() => setCopiedMsg(false), 2200);
  };

  return (
    <section id="python-studio" className="container" style={{ marginTop: '2rem', marginBottom: '5rem' }}>
      <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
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
          <Code2 size={15} /> Código Python 100 % real · Copia y ejecuta en tu PC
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
          Estudio Python: WhatsApp Automático y Dedicatorias
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '1.02rem', maxWidth: '58ch', margin: '0 auto', lineHeight: 1.55 }}>
          Genera código Python listo para enviar o programar mensajes por WhatsApp, o crea animaciones de Navidad, Año Nuevo y flores en <code>turtle</code>.
        </p>
      </div>

      {/* Featured Full-Width Card: WhatsApp Python Automation */}
      <button
        type="button"
        onClick={() => handleSelectProject(featuredProject)}
        className={`py-featured-wa ${isWhatsApp ? 'active' : ''}`}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem', textAlign: 'left' }}>
          <span
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '12px',
              background: 'rgba(22, 163, 74, 0.16)',
              color: '#16a34a',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Send size={20} />
          </span>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.2rem' }}>
              <strong style={{ fontSize: '1.05rem', color: 'var(--text-light)' }}>{featuredProject.title}</strong>
              <span
                style={{
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: '999px',
                  background: 'rgba(22, 163, 74, 0.15)',
                  color: '#16a34a',
                }}
              >
                Envío inmediato · Bucle 100 Te Amo · Programado · Lista
              </span>
            </div>
            <span style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
              {featuredProject.description}
            </span>
          </div>
        </div>
        <span
          style={{
            padding: '0.45rem 0.9rem',
            borderRadius: '999px',
            background: isWhatsApp ? '#16a34a' : 'var(--bg-elevated)',
            color: isWhatsApp ? '#ffffff' : 'var(--text-light)',
            fontSize: '0.78rem',
            fontWeight: 700,
            whiteSpace: 'nowrap',
          }}
        >
          {isWhatsApp ? 'Activo ✓' : 'Seleccionar'}
        </span>
      </button>

      {/* 6 Creative Visual Scripts (Symmetrical 3x2 grid) */}
      <div className="py-projects-grid">
        {creativeProjects.map((proj) => {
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

      {/* Main Split Workbench */}
      <div className="py-workbench">
        {/* Left Column: Controls + Preview */}
        <div className="py-panel">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <h3 style={{ fontSize: '1.08rem', color: 'var(--text-light)', margin: 0, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              {isWhatsApp ? <Send size={17} color="#16a34a" /> : <Sparkles size={17} color="var(--primary)" />}
              {isWhatsApp ? 'Configura tu envío por WhatsApp' : 'Personaliza tu script'}
            </h3>
            <span style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-muted)' }}>
              {isWhatsApp ? activeWaModeObj.runtime : activeProject.runtime}
            </span>
          </div>

          {isWhatsApp && (
            <>
              {/* WhatsApp Mode Pills */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginBottom: '0.95rem' }}>
                {WA_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setWaMode(m.id);
                      if (m.id === 'pywhatkit-love-loop' && message.length > 60) {
                        setMessage(WA_LOOP_QUICK_PHRASES[0].text);
                      }
                    }}
                    className={`category-chip ${waMode === m.id ? 'active' : ''}`}
                    style={{ padding: '0.42rem 0.78rem', fontSize: '0.77rem' }}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {/* Phone + Name */}
              {waMode !== 'pywhatkit-list' ? (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
                  <div>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem', color: 'var(--text-muted)' }}>
                      <Phone size={13} /> Número WhatsApp (con código país)
                    </label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+51 999 888 777"
                      style={{ padding: '0.7rem 0.9rem', fontSize: '0.92rem', borderRadius: '11px' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem', color: 'var(--text-muted)' }}>
                      Nombre del destinatario
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ej. María"
                      style={{ padding: '0.7rem 0.9rem', fontSize: '0.92rem', borderRadius: '11px' }}
                    />
                  </div>
                </div>
              ) : (
                <div style={{ marginBottom: '0.85rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem', color: 'var(--text-muted)' }}>
                    <Users size={13} /> Contactos (1 por línea: Nombre, +CódigoNúmero)
                  </label>
                  <textarea
                    rows={3}
                    value={contactsText}
                    onChange={(e) => setContactsText(e.target.value)}
                    placeholder="María, +51999888777&#10;Carlos, +51988777666"
                    style={{ padding: '0.68rem 0.85rem', fontSize: '0.86rem', borderRadius: '11px', fontFamily: 'monospace' }}
                  />
                </div>
              )}

              {/* Scheduled time picker when schedule mode is active */}
              {waMode === 'pywhatkit-schedule' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
                  <div>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem', color: 'var(--text-muted)' }}>
                      <Clock size={13} /> Hora (0–23)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={23}
                      value={hour}
                      onChange={(e) => setHour(e.target.value)}
                      style={{ padding: '0.68rem 0.9rem', fontSize: '0.92rem', borderRadius: '11px' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem', color: 'var(--text-muted)' }}>
                      Minuto (0–59)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={59}
                      value={minute}
                      onChange={(e) => setMinute(e.target.value)}
                      style={{ padding: '0.68rem 0.9rem', fontSize: '0.92rem', borderRadius: '11px' }}
                    />
                  </div>
                </div>
              )}

              {/* Loop controls when Bucle Romántico mode is active */}
              {waMode === 'pywhatkit-love-loop' && (
                <div
                  style={{
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--glass-border)',
                    borderRadius: '14px',
                    padding: '0.9rem',
                    marginBottom: '0.85rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.7rem',
                  }}
                >
                  {/* Delivery style: Separate bubbles vs Single block */}
                  <div>
                    <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.35rem' }}>
                      ¿Cómo quieres enviarlo?
                    </div>
                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => {
                          setLoopDelivery('separate');
                          if (loopCount > 20) setLoopCount(10);
                        }}
                        style={{
                          padding: '0.35rem 0.72rem',
                          borderRadius: '999px',
                          border: '1px solid var(--glass-border)',
                          background: loopDelivery === 'separate' ? '#16a34a' : 'var(--bg-surface)',
                          color: loopDelivery === 'separate' ? '#ffffff' : 'var(--text-light)',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        💬 Uno por uno (burbujas separadas)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setLoopDelivery('single');
                          if (loopCount < 25) setLoopCount(100);
                        }}
                        style={{
                          padding: '0.35rem 0.72rem',
                          borderRadius: '999px',
                          border: '1px solid var(--glass-border)',
                          background: loopDelivery === 'single' ? '#16a34a' : 'var(--bg-surface)',
                          color: loopDelivery === 'single' ? '#ffffff' : 'var(--text-light)',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        📜 Todo en 1 mensaje (muro ×100)
                      </button>
                    </div>
                  </div>

                  {/* Content source: Name Acrostic vs Random love phrases vs Repeat custom phrase */}
                  <div>
                    <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.35rem' }}>
                      Contenido de cada mensaje
                    </div>
                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => setLoopContent('acrostic')}
                        style={{
                          padding: '0.32rem 0.72rem',
                          borderRadius: '999px',
                          border: '1px solid var(--glass-border)',
                          background: loopContent === 'acrostic' ? 'var(--primary)' : 'var(--bg-surface)',
                          color: loopContent === 'acrostic' ? '#ffffff' : 'var(--text-light)',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        ✨ Acróstico con su nombre
                      </button>
                      <button
                        type="button"
                        onClick={() => setLoopContent('random')}
                        style={{
                          padding: '0.32rem 0.72rem',
                          borderRadius: '999px',
                          border: '1px solid var(--glass-border)',
                          background: loopContent === 'random' ? 'var(--primary)' : 'var(--bg-surface)',
                          color: loopContent === 'random' ? '#ffffff' : 'var(--text-light)',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        🎲 Frases de amor (30 aleatorias)
                      </button>
                      <button
                        type="button"
                        onClick={() => setLoopContent('repeat')}
                        style={{
                          padding: '0.32rem 0.72rem',
                          borderRadius: '999px',
                          border: '1px solid var(--glass-border)',
                          background: loopContent === 'repeat' ? 'var(--primary)' : 'var(--bg-surface)',
                          color: loopContent === 'repeat' ? '#ffffff' : 'var(--text-light)',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        🔁 Repetir mi propia frase
                      </button>
                    </div>
                  </div>

                  {/* Count selector (shown for random & repeat modes) */}
                  {loopContent !== 'acrostic' && (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                      <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-light)' }}>
                        Cantidad (<code>for i in range</code>): <strong>{loopCount}</strong>
                      </label>
                      <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                        {(loopDelivery === 'separate' ? [5, 10, 15, 20] : [10, 25, 50, 100]).map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => setLoopCount(n)}
                            style={{
                              padding: '0.24rem 0.62rem',
                              borderRadius: '999px',
                              border: '1px solid var(--glass-border)',
                              background: Number(loopCount) === n ? 'var(--primary)' : 'var(--bg-surface)',
                              color: Number(loopCount) === n ? '#ffffff' : 'var(--text-light)',
                              fontSize: '0.74rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            ×{n}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', fontSize: '0.79rem', color: 'var(--text-muted)' }}>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer', color: 'var(--text-light)', fontWeight: 600 }}>
                      <input
                        type="checkbox"
                        checked={loopDrawHeart}
                        onChange={(e) => setLoopDrawHeart(e.target.checked)}
                        style={{ width: 'auto', margin: 0 }}
                      />
                      ❤️ Dibujar corazón de emojis
                    </label>
                    {loopContent !== 'acrostic' && (
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={loopNumbered}
                          onChange={(e) => setLoopNumbered(e.target.checked)}
                          style={{ width: 'auto', margin: 0 }}
                        />
                        Numerar (1. ... {loopCount}.)
                      </label>
                    )}
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={loopHearts}
                        onChange={(e) => setLoopHearts(e.target.checked)}
                        style={{ width: 'auto', margin: 0 }}
                      />
                      Alternar corazones ❤️💖🌹✨
                    </label>
                  </div>
                </div>
              )}

              {/* Quick Autocomplete Message Chips (only for repeat or other WA modes) */}
              {!(waMode === 'pywhatkit-love-loop' && (loopContent === 'random' || loopContent === 'acrostic')) && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.65rem' }}>
                  {(waMode === 'pywhatkit-love-loop' ? WA_LOOP_QUICK_PHRASES : WA_QUICK_MESSAGES).map((q) => (
                    <button
                      key={q.label}
                      type="button"
                      onClick={() => setMessage(q.text)}
                      style={{
                        padding: '0.32rem 0.7rem',
                        borderRadius: '999px',
                        border: '1px solid var(--glass-border)',
                        background: 'var(--bg-elevated)',
                        color: 'var(--text-light)',
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {q.label}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}

          {!isWhatsApp && (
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
          )}

          {!(isWhatsApp && waMode === 'pywhatkit-love-loop' && (loopContent === 'random' || loopContent === 'acrostic')) && (
            <div style={{ marginBottom: '0.85rem' }}>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem', color: 'var(--text-muted)' }}>
                {isWhatsApp ? 'Mensaje (usa {nombre} para personalizar)' : 'Mensaje personalizado'}
              </label>
              <textarea
                rows={2}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Escribe tu mensaje..."
                style={{ padding: '0.7rem 0.9rem', fontSize: '0.92rem', borderRadius: '11px', resize: 'vertical' }}
              />
            </div>
          )}

          {isWhatsApp ? (
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem', color: 'var(--text-muted)' }}>
                Firma opcional (De parte de)
              </label>
              <input
                type="text"
                value={sender}
                onChange={(e) => setSender(e.target.value)}
                placeholder="Ej. Percy (déjalo vacío si no deseas firma)"
                style={{ padding: '0.68rem 0.9rem', fontSize: '0.9rem', borderRadius: '11px' }}
              />
            </div>
          ) : (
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
          )}

          <div style={{ marginBottom: '0.5rem', fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <Play size={14} color={isWhatsApp ? '#16a34a' : 'var(--primary)'} /> Vista previa del resultado
          </div>

          {isWhatsApp ? (
            <WhatsAppPreviewCard
              name={name}
              phone={phone}
              sender={sender}
              message={message}
              waMode={waMode}
              hour={hour}
              minute={minute}
              loopCount={loopCount}
              loopNumbered={loopNumbered}
              loopHearts={loopHearts}
              loopDelivery={loopDelivery}
              loopContent={loopContent}
              loopDrawHeart={loopDrawHeart}
            />
          ) : (
            <PythonPreviewCanvas
              projectId={activeProject.id}
              name={name}
              sender={sender}
              message={message}
              accent={accent}
            />
          )}
        </div>

        {/* Right Column: Copyable Python Code + Run Guide */}
        <div className="py-panel py-code-panel">
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '0.9rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Terminal size={17} color={isWhatsApp ? '#16a34a' : 'var(--primary)'} />
              <strong style={{ fontSize: '0.95rem', color: 'var(--text-light)' }}>
                {isWhatsApp
                  ? (waMode === 'pywhatkit-love-loop'
                    ? (loopContent === 'acrostic' ? 'acrostico_amor.py' : 'bucle_mensajes_amor.py')
                    : 'enviar_whatsapp.py')
                  : `${activeProject.id.replace('py-', '')}.py`}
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
              {isWhatsApp && waMode !== 'pywhatkit-list' && (
                <>
                  <button
                    type="button"
                    onClick={handleCopyPlainMessage}
                    className="btn btn-secondary"
                    style={{ padding: '0.55rem 0.9rem', fontSize: '0.84rem' }}
                    title="Copia el texto con emojis intactos para pegar con Ctrl+V en WhatsApp Desktop"
                  >
                    {copiedMsg ? <Check size={15} /> : <Copy size={15} />}
                    <span>{copiedMsg ? '¡Texto copiado!' : 'Copiar texto'}</span>
                  </button>
                  <a
                    href={directWaHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-whatsapp"
                    style={{ padding: '0.55rem 1rem', fontSize: '0.85rem' }}
                    title="Abre WhatsApp Web directamente con emojis 100 % nítidos"
                  >
                    <Send size={15} />
                    <span>Abrir en WhatsApp</span>
                  </a>
                </>
              )}
            </div>
          </div>

          <pre className="py-code-box" aria-label="Código fuente Python ejecutable">
            <code>{generatedCode}</code>
          </pre>

          <div className="py-run-tips">
            <strong>¿Cómo ejecutarlo en tu PC en 10 segundos?</strong>
            {isWhatsApp ? (
              <span>
                {waMode === 'pywhatkit-love-loop' && loopDelivery === 'separate' ? (
                  <>
                    1. Instala una sola vez: <code>pip install pyautogui pyperclip</code>.{' '}
                    2. Ten ya abierto el chat de tu pareja en <strong>WhatsApp Web o Desktop</strong> (no abrirá otra pestaña).{' '}
                    3. Corre <code>python {loopContent === 'acrostic' ? 'acrostico_amor.py' : 'bucle_mensajes_amor.py'}</code> y cambia a tu ventana de WhatsApp haciendo clic en <em>"Escribe un mensaje"</em>: el script <strong>detecta automáticamente cuando entras a WhatsApp</strong> y envía el 100 % sin perder el primer mensaje ni pegar en VS Code.
                  </>
                ) : activeWaModeObj.pipCmd ? (
                  <>
                    1. Instala una sola vez en tu terminal: <code>{activeWaModeObj.pipCmd}</code>.{' '}
                    2. Mantén abierta tu sesión en <strong>web.whatsapp.com</strong>.{' '}
                    3. Guarda o descarga el archivo y corre <code>python enviar_whatsapp.py</code>.{' '}
                    <strong>Tip Windows:</strong> si WhatsApp Desktop muestra  en emojis al usar <em>Probar ahora</em>, pulsa <strong>Copiar texto</strong> y pégalo con <code>Ctrl+V</code>.
                  </>
                ) : (
                  <>
                    No necesita instalar librerías. Descarga o copia el código y corre <code>python enviar_whatsapp.py</code> en VS Code, IDLE o terminal.
                  </>
                )}
              </span>
            ) : (
              <span>
                <strong>PC (Windows / Mac / Linux):</strong> guarda o descarga el archivo y corre <code>python archivo.py</code> en VS Code, IDLE o Thonny.{' '}
                <strong>Sin instalar nada:</strong> pégalo en <em>trinket.io/turtle</em> o <em>Replit</em>.{' '}
                <strong>Android:</strong> ábrelo con <em>Pydroid 3</em>.
              </span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
