import React, { useState, useEffect } from 'react';
import {
  Heart, Send, Gift, Sparkles, Download, ArrowRight, Music, Calendar, User,
  Link as LinkIcon, Check, Menu, X, Star, Zap, Users, Share2, Search,
  Filter, Gamepad, BookOpen, UserPlus, Image, Music2, Camera, Clock,
  Stamp, Shirt, Ghost, Pill, Layers, RefreshCcw, Smile, PartyPopper,
  TreePine, Flame, Eye, Lock, Minus, ChevronUp, ChevronDown, Disc,
  ChevronLeft, ChevronRight, Sun, Moon, Code2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import TemplateEngine from './utils/TemplateEngine';
// Version: 1.3.0 - Seasonal 3D Gifts + Golden New Year + Python Studio
import { loadTemplateHtml, prefetchTemplateHtml } from './templates/loader';
const PythonCodeStudio = React.lazy(() => import('./components/PythonCodeStudio'));
import { buildCompactShareUrl, encodeLegacyShareUrl, decodeShareUrlParams } from './utils/shareCodec';
import { isNativePlatform, shareHTMLFile } from './utils/platformUtils';
import { getBaseUrl, SHORTENER_API } from './config/appConfig';
import { shortenUrl } from './utils/urlShortener';
import { initializeAdMob, showBannerAd, showRewardedAd, showInterstitial, prepareRewardedAd, hideBannerAd } from './utils/admobUtils';
import UpdateNotification from './components/UpdateNotification';
import { DOWNLOAD_LINKS } from './config/versionConfig';
import './styles/index.css';

const CHRISTMAS_GIFT_PRESETS = {
  amor: {
    label: '❤️ Pareja / Amor',
    message: 'Esta Navidad mi mejor regalo eres tú. Gracias por llenar mis días de luz, risas y abrazos que se sienten como hogar. ¡Feliz Navidad, mi amor!',
    gifts: [
      'Un abrazo eterno que te recuerde cuánto te amo en cada momento.',
      'Mil risas compartidas y aventuras inolvidables juntos este nuevo año.',
      'Mi mano siempre lista para acompañarte en cada sueño que quieras cumplir.',
      'Noches de películas, café caliente y conversaciones hasta tarde contigo.',
      'Gracias por ser mi persona favorita y hacer más bonita mi vida.'
    ]
  },
  familia: {
    label: '🎄 Familia',
    message: 'Que la magia de esta Navidad abrace nuestro hogar con salud, unión y paz. Gracias por el apoyo incondicional de cada día. ¡Feliz Navidad!',
    gifts: [
      'Salud abundante y energía bonita para cada día del año que viene.',
      'Que nuestra mesa nunca deje de llenarse de risas y buenos recuerdos.',
      'Paz en el corazón y fuerzas renovadas para cada nuevo proyecto.',
      'Un abrazo enorme lleno de gratitud por estar siempre ahí.',
      'Que esta Nochebuena ilumine cada rincón de nuestro hogar.'
    ]
  },
  amistad: {
    label: '🥂 Amistad',
    message: '¡Feliz Navidad! Gracias por tu amistad sincera, las buenas charlas y los momentos geniales de este año. Que el próximo venga cargado de éxitos.',
    gifts: [
      'Que nunca falten motivos para celebrar ni buenas noticias en tu camino.',
      'Mucho éxito en tus metas, trabajo y proyectos personales.',
      'Más salidas, cafés y risas inolvidables el próximo año.',
      'Calma, buena salud y gente valiosa siempre cerca de ti.',
      'Gracias por ser una amistad real en la que siempre se puede confiar.'
    ]
  }
};

const NEW_YEAR_PRESETS = {
  exito: {
    label: '✨ Éxito y Metas',
    message: 'Que este nuevo año te abra puertas increíbles, multiplique tus logros y te regale salud y momentos inolvidables junto a quienes más quieres.',
    wishes: ['Nuevos logros y éxito', 'Salud, amor y calma', 'Viajes y aventuras']
  },
  amor: {
    label: '❤️ Amor',
    message: 'Brindo por otro año a tu lado, lleno de sueños compartidos, risas sinceras y recuerdos hermosos que apenas comienzan. ¡Feliz Año Nuevo!',
    wishes: ['Más momentos juntos', 'Sueños cumplidos', 'Amor y paz siempre']
  },
  familia: {
    label: '🏡 Familia',
    message: 'Que el año que comienza bendiga nuestro hogar con salud, prosperidad, unión y muchas razones para seguir celebrando juntos.',
    wishes: ['Salud para todos', 'Unión y alegría', 'Prosperidad en casa']
  }
};

const CATEGORIES = [
  { id: 'todos', name: 'Todos', icon: <Layers size={18} /> },
  { id: 'amor', name: 'Amor', icon: <Heart size={18} /> },
  { id: 'juegos', name: 'Juegos', icon: <Gamepad size={18} /> },
  { id: 'eventos', name: 'Eventos', icon: <Calendar size={18} /> },
  { id: 'divertido', name: 'Divertido', icon: <Smile size={18} /> }
];

const TEMPLATES = [
  {
    id: 'christmas-gifts',
    category: 'eventos',
    name: 'Árbol de Navidad con Regalos 🎄',
    description: 'Árbol iluminado con nieve y 5 cajas de regalo que se abren revelando tus mensajes.',
    icon: <TreePine />,
    color: '#e12d6c',
    hasImage: false,
    hasAudio: true,
    optionalAudio: true,
    hasExtra: true,
    extraLabel: '5 mensajes para los regalos (separados por | — opcional, si lo dejas vacío usa mensajes navideños)',
    preview: '/previews-webp/31-arbol-regalos-navidad.webp'
  },
  {
    id: 'new-year-gala',
    category: 'eventos',
    name: 'Año Nuevo Dorado 🥂',
    description: 'Fuegos artificiales interactivos a 60 FPS, año dinámico en oro y tarjeta de deseos.',
    icon: <PartyPopper />,
    color: '#f3c44d',
    hasImage: false,
    hasAudio: true,
    optionalAudio: true,
    hasExtra: true,
    extraLabel: '3 deseos destacados de Año Nuevo (separados por | — opcional)',
    preview: '/previews-webp/32-ano-nuevo-dorado.webp'
  },
  {
    id: 'love',
    category: 'amor',
    name: 'Galaxia de Amor',
    description: 'Corazones flotantes y estrellas animadas.',
    icon: <Heart />,
    color: '#ff4d94',
    hasImage: false,
    hasAudio: true,
    hasExtra: false,
    preview: '/previews-webp/1-galaxia-de-amor.webp'
  },
  {
    id: 'book-love',
    category: 'amor',
    name: 'Libro del Amor',
    description: 'Carta digital con efecto libro 3D.',
    icon: <BookOpen />,
    color: '#ff4d94',
    hasImage: true,
    hasAudio: true,
    hasItems: true,
    pageOffset: 5,
    previews: ['/previews-webp/2-libro-de-amor.webp', '/previews-webp/2-1-libro-de-amor.webp']
  },
  {
    id: 'marvel-book',
    category: 'divertido',
    name: 'Libro Marvel ❤️',
    description: 'Versión especial de superhéroes.',
    icon: <Zap />,
    color: '#ed1d24',
    hasImage: true,
    hasAudio: true,
    hasItems: true,
    pageOffset: 5,
    previews: ['/previews-webp/3-libro-marvel.webp', '/previews-webp/3-1-libro-marvel.webp']
  },
  {
    id: 'galaxy-gen',
    category: 'amor',
    name: 'Generador de Galaxia ⭐',
    description: 'Escribe nombres y frases estelares.',
    icon: <Star />,
    color: '#7000ff',
    hasImage: false,
    hasAudio: true,
    hasExtra: true,
    extraLabel: 'Palabras flotantes (separadas por comas)',
    hideRecipientName: false,
    preview: '/previews-webp/4-generador-galaxia.webp'
  },
  {
    id: 'musical-sphere',
    category: 'amor',
    name: 'Esfera Musical 🎶',
    description: 'Esfera 3D que vibra con tu música.',
    icon: <Music />,
    color: '#00f2ff',
    hasImage: true,
    hasAudio: true,
    hasExtra: true,
    extraLabel: '✨ Frase en la esfera (si no subes foto)',
    preview: '/previews-webp/5-esfera-musical.webp'
  },
  {
    id: 'proposal',
    category: 'amor',
    name: 'Propuesta 💖',
    description: 'Dile que sea tu novi@ sin un NO.',
    icon: <Sparkles />,
    color: '#ff00ff',
    hasImage: true,
    hasAudio: true,
    hasExtra: true,
    extraLabel: 'Frase bajo la propuesta',
    preview: '/previews-webp/6-propuesta.webp'
  },
  {
    id: 'forgive-cats',
    category: 'divertido',
    name: 'Me Perdonas 😳',
    description: 'Gatitos lindos para pedir perdón.',
    icon: <Smile />,
    color: '#ffa500',
    hasImage: true,
    hasAudio: true,
    hasExtra: true,
    extraLabel: 'Frase final',
    preview: '/previews-webp/7-me-perdonas.webp'
  },
  {
    id: 'puzzle-love',
    category: 'juegos',
    name: 'Puzzle del Amor 💫',
    description: 'Arma un rompecabezas con tu foto (Obligatoria).',
    icon: <Gamepad />,
    color: '#ff4d94',
    hasImage: true,
    hasAudio: true,
    hasExtra: true,
    extraLabel: 'Mensaje al ganar',
    preview: '/previews-webp/8-puzzle-de-amor.webp'
  },
  {
    id: 'ruleta-love',
    category: 'juegos',
    name: 'Ruleta del Amor 💖',
    description: 'Pregunta lo que quieras, ¡el destino dirá que SÍ!',
    icon: <RefreshCcw />,
    color: '#ff007f',
    hasImage: true,
    hasAudio: true,
    hasExtra: true,
    extraLabel: 'Título de Victoria',
    preview: '/previews-webp/9-roldeta-del-amor.webp'
  },
  {
    id: 'forgive-penguins',
    category: 'divertido',
    name: 'Perdón Mi Amor 🐧',
    description: 'Divertidos pingüinos para disculparse (Doble Foto - Botón esquivo).',
    icon: <Smile />,
    color: '#0080ff',
    hasImage: true,
    hasAudio: true,
    hasDualImage: true,
    hasExtra: true,
    extraLabel: 'Título de perdón',
    previews: ['/previews-webp/10-perdon-mi-amor.webp', '/previews-webp/10-1-perdon-mi-amor.webp']
  },
  {
    id: 'be-friends',
    category: 'divertido',
    name: '¿Amig@s? 👥',
    description: 'Pide volver a ser amig@s de forma tierna (Doble Foto - Botón esquivo).',
    icon: <Users />,
    color: '#ff4d94',
    hasImage: true,
    hasDualImage: true,
    hasAudio: true,
    hasExtra: true,
    extraLabel: 'Mensaje de éxito',
    preview: '/previews-webp/11-amigos.webp'
  },
  {
    id: 'flowers-ramo',
    category: 'amor',
    name: 'Ramo de Flores 🌸',
    description: 'Regálale un hermoso ramo digital.',
    icon: <Gift />,
    color: '#ff80bf',
    hasImage: true,
    hasAudio: true,
    hasExtra: true,
    extraLabel: 'Nota del ramo',
    previews: ['/previews-webp/12-ramo-de-flores.webp', '/previews-webp/12-1-ramo-de-flores.webp']
  },
  {
    id: 'enojona',
    category: 'divertido',
    name: 'Mi Enojona 😡',
    description: 'Gifs y música para tu enojona.',
    icon: <Flame />,
    color: '#ff4000',
    hasImage: true,
    hasAudio: true,
    hasExtra: true,
    extraLabel: 'Nota final (PD)',
    previews: ['/previews-webp/13-me-enojona.webp', '/previews-webp/13-1-me-enojona.webp']
  },
  {
    id: 'date-counter',
    category: 'eventos',
    name: 'Contador Especial 📅',
    description: 'Reloj neón para fechas clave.',
    icon: <Clock />,
    color: '#00ffcc',
    hasImage: true,
    hasAudio: true,
    hasDate: true,
    hideRecipientName: false,
    hideMessage: true,
    hasExtra: true,
    extraLabel: 'Título del evento',
    preview: '/previews-webp/14-contador-especial.webp'
  },
  {
    id: 'love-cert',
    category: 'amor',
    name: 'Certificado Amor',
    description: 'Crea tu certificado con huella.',
    icon: <Stamp />,
    color: '#ffd700',
    hasImage: true,
    hasAudio: true,
    hasExtra: true,
    extraLabel: 'Cargo especial',
    previews: ['/previews-webp/15-certificado-amor.webp', '/previews-webp/15-1-certificado-amor.webp']
  },
  {
    id: 'initials',
    category: 'amor',
    name: 'Iniciales Pareja 👥',
    description: 'Tus letras en personajes animados.',
    icon: <Shirt />,
    color: '#ff4d94',
    hasImage: true,
    hasAudio: true,
    hasExtra: true,
    hasExtra2: true,
    extraLabel: 'Inicial Ella',
    extra2Label: 'Inicial Él',
    preview: '/previews-webp/16-iniciales-pareja.webp'
  },
  {
    id: 'enchanted-letter',
    category: 'amor',
    name: 'Carta Encantada 🎃',
    description: 'Especial Halloween para tu amor.',
    icon: <Ghost />,
    color: '#ff8000',
    hasImage: true,
    hasAudio: true,
    hasExtra: true,
    extraLabel: 'Post Data (PD)',
    previews: ['/previews-webp/17-carta-encantada.webp', '/previews-webp/17-1-carta-encantada.webp']
  },
  {
    id: 'vitamins',
    category: 'divertido',
    name: 'Vitaminas Amor 💊',
    description: 'Dile que te falta su vitamina A, B...',
    icon: <Pill />,
    color: '#ff0000',
    hasImage: false,
    hasAudio: true,
    hasVitamins: true,
    hasExtra: true,
    extraLabel: 'Mensaje final',
    preview: '/previews-webp/18-vitaminas-amor.webp'
  },
  {
    id: 'scratch',
    category: 'juegos',
    name: 'Mensaje Raspa',
    description: 'Carta creativa de raspa y raspa.',
    icon: <Gamepad />,
    color: '#c0c0c0',
    hasImage: true,
    hasAudio: true,
    hasExtra: true,
    extraLabel: 'Premio oculto',
    preview: '/previews-webp/19-mensaje-raspa.webp'
  },
  {
    id: 'soccer-card',
    category: 'divertido',
    name: 'Tarjeta Futbolista ⚽',
    description: 'Tarjeta estilo FIFA para amigos.',
    icon: <Zap />,
    color: '#FFD700',
    hasImage: true,
    hasAudio: true,
    hasSoccerStats: true,
    hasExtra: false,
    hideRecipientName: true,
    hideSender: true,
    hideMessage: true,
    previews: ['/previews-webp/20-tarjeta-futbolista.webp', '/previews-webp/20-1-tarjeta-futbolista.webp']
  },
  {
    id: 'birthday',
    category: 'eventos',
    name: 'Feliz Cumpleaños 🎂',
    description: 'Dedicatoria con lámpara creativa.',
    icon: <Gift />,
    color: '#ffeb3b',
    hasImage: true,
    hasAudio: true,
    hasExtra: true,
    extraLabel: 'Mensaje en tarjeta',
    previews: ['/previews-webp/21-feliz-cumpleanos.webp', '/previews-webp/21-1-feliz-cumpleanos.webp']
  },
  {
    id: 'dedicate-song',
    category: 'amor',
    name: 'Te la Dedico 🎶',
    description: 'Reproductor con letra y fondo.',
    icon: <Music2 />,
    color: '#ff4d94',
    hasImage: true,
    hasAudio: true,
    hasExtra: true,
    extraLabel: 'Dedicado a...',
    preview: '/previews-webp/22-te-la-dedico.webp'
  },
  {
    id: 'be-my-gf',
    category: 'amor',
    name: '¿Quieres ser novi@? 💞',
    description: 'El NO se mueve sin parar.',
    icon: <Heart />,
    color: '#e91e63',
    hasImage: false,
    hasAudio: true,
    hasExtra: true,
    extraLabel: 'Mensaje persuasivo',
    previews: ['/previews-webp/23-quieres-ser-novio.webp', '/previews-webp/23-1-quieres-ser-novia.webp']
  },
  {
    id: 'te-amo',
    category: 'amor',
    name: 'Te Amo 💞',
    description: 'Corazón mágico que se forma.',
    icon: <Heart />,
    color: '#f44336',
    hasImage: false,
    hasAudio: true,
    hasExtra: true,
    extraLabel: 'Subtítulo',
    preview: '/previews-webp/24-te-amo.webp'
  },
  {
    id: 'heart-photo',
    category: 'amor',
    name: 'Crear Corazón 💫',
    description: 'Corazón con mosaico de fotos (Mínimo 5).',
    icon: <Camera />,
    color: '#ff4081',
    hasImage: false,
    hasAudio: true,
    hasItems: true,
    itemsCount: 25,
    hasExtra: true,
    extraLabel: 'Título del collage',
    preview: '/previews-webp/25-crear-corazon.webp'
  },
  {
    id: 'our-year',
    category: 'amor',
    name: 'Nuestro Año 💫',
    description: '12 fotos por cada mes juntos (Mosaico Anual).',
    icon: <Calendar />,
    color: '#ff9a3d',
    hasImage: false,
    hasAudio: true,
    hasItems: true,
    itemsCount: 12,
    hasExtra: true,
    extraLabel: `Año (ej: ${new Date().getFullYear()})`,
    preview: '/previews-webp/26-nuestro-ano.webp'
  },
  {
    id: 'christmas',
    category: 'eventos',
    name: 'Arbol Navidad 🎁',
    description: 'Árbol navideño con tus mejores fotos (16 fotos).',
    icon: <TreePine />,
    color: '#2e7d32',
    hasImage: false,
    hasAudio: true,
    hasItems: true,
    itemsCount: 16,
    hasExtra: false,
    preview: '/previews-webp/27-arbol-navidad.webp'
  },
  {
    id: 'new-year',
    category: 'eventos',
    name: 'Feliz Año 💥',
    description: 'Festeja el inicio de un nuevo año.',
    icon: <PartyPopper />,
    color: '#fdd835',
    hasImage: false,
    hasAudio: true,
    hasExtra: true,
    extraLabel: 'Propósito de año nuevo',
    previews: ['/previews-webp/28-feliz-ano.webp', '/previews-webp/28-1-feliz-ano.webp']
  },
  {
    id: 'love-cube',
    category: 'amor',
    name: 'Cubo del Amor 💖',
    description: 'Envia este bonito cubo del amor, con las fotos de tu pareja y tu canción favorita (6 fotos).',
    icon: <Disc />,
    color: '#ff4d94',
    hasName: true,
    hasSender: true,
    hasMessage: true,
    hasImage: false,
    hasAudio: true,
    hasItems: true,
    itemsCount: 6,
    hasExtra: true,
    extraLabel: 'Dedicatoria (ej: Te amo mi amor)',
    preview: '/previews-webp/29-cubo-del-amor.webp'
  },
  {
    id: 'hidden-msg',
    category: 'amor',
    name: 'Mensaje Oculto 🤭',
    description: 'Pasa el dedo para revelar la foto y tu mensaje neon oculto.',
    icon: <Lock />,
    color: '#3f51b5',
    hasSender: true,
    hasMessage: true,
    hasImage: true,
    hasAudio: true,
    hasExtra: true,
    extraLabel: 'Mensaje Neon (ej: Te Amo Mi Vida)',
    preview: '/previews-webp/30-mensaje-oculto.webp'
  }
];

const FEATURES = [
  {
    icon: <Sparkles size={20} />,
    title: 'Experiencias 100% interactivas',
    description: 'Animaciones 3D, partículas y música que abren directo en cualquier celular o navegador.'
  },
  {
    icon: <Zap size={20} />,
    title: 'Listo en menos de un minuto',
    description: 'Edita nombres, fotos y dedicatoria al instante, sin crear cuentas ni instalar programas.'
  },
  {
    icon: <Users size={20} />,
    title: 'Privado y listo para compartir',
    description: 'Tu tarjeta viaja en un enlace compacto o archivo HTML independiente para WhatsApp o correo.'
  }
];

const STEPS = [
  {
    number: '1',
    title: 'Elige tu plantilla',
    description: 'Selecciona entre nuestras plantillas diseñadas para cada ocasión: amor, cumpleaños, propuestas y más.'
  },
  {
    number: '2',
    title: 'Personaliza',
    description: 'Añade el nombre del destinatario, tu nombre y un mensaje especial. Hazlo único y memorable.'
  },
  {
    number: '3',
    title: 'Comparte',
    description: 'Copia el link o descarga el HTML. Envíalo por WhatsApp, email o cualquier red social. ¡Listo!'
  }
];



const LegalModal = ({ type, onClose }) => {
  const content = {
    privacy: {
      title: 'Política de Privacidad',
      body: `En InteractivoMagic, valoramos tu privacidad. 

1. Información: No recolectamos datos personales identificables. Los nombres y mensajes que ingresas se guardan localmente en la URL generada.
2. Anuncios: Utilizamos Google AdMob para mostrar publicidad. AdMob puede recopilar datos técnicos (ID de publicidad, modelo de dispositivo) para personalizar anuncios.
3. Archivos: Si subes un audio, este se procesa localmente para generar la experiencia, no se almacena en nuestros servidores.
4. Consentimiento: Al usar la app, aceptas esta política.`
    },
    terms: {
      title: 'Términos de Servicio',
      body: `1. Uso: La app es para uso personal y creativo. Queda prohibido generar contenido ofensivo o ilegal.
2. Responsabilidad: El usuario es el único responsable del contenido compartido a través de los links generados.
3. Disponibilidad: No garantizamos el funcionamiento ininterrumpido del servicio debido a factores técnicos externos.
4. Cambios: Nos reservamos el derecho de actualizar estos términos en cualquier momento para mejorar el servicio.`
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="modal-overlay"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="glass modal-content"
        onClick={e => e.stopPropagation()}
        style={{ padding: '2rem', maxWidth: '500px', width: '90%' }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h2 style={{ margin: 0 }}>{content[type].title}</h2>
          <button className="btn-icon" onClick={onClose}><X /></button>
        </div>
        <p style={{ lineHeight: '1.6', color: 'var(--text-muted)' }}>{content[type].body}</p>
        <button className="btn btn-primary" onClick={onClose} style={{ marginTop: '2rem', width: '100%' }}>Entendido</button>
      </motion.div>
    </motion.div>
  );
};

const PreviewLightbox = ({ template, initialIndex, onClose, onSelect }) => {
  const images = template.previews || [template.preview];
  const [currentIndex, setCurrentIndex] = useState(initialIndex || 0);

  const handleNext = (e) => {
    e.stopPropagation();
    setCurrentIndex((prev) => (prev + 1) % images.length);
  };

  const handlePrev = (e) => {
    e.stopPropagation();
    setCurrentIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="modal-overlay"
      onClick={onClose}
      style={{ zIndex: 10000 }}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="glass"
        onClick={e => e.stopPropagation()}
        style={{
          padding: '1.5rem',
          maxWidth: '800px',
          width: '95%',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '1.5rem',
          position: 'relative',
          borderRadius: '24px',
          border: '1px solid rgba(255,255,255,0.1)'
        }}
      >
        <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0, color: 'var(--text-light)' }}>{template.name} - Vista Previa</h3>
          <button className="btn-icon" onClick={onClose} style={{ background: 'rgba(255,255,255,0.1)' }}><X /></button>
        </div>

        <div style={{ position: 'relative', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.2)', borderRadius: '16px', overflow: 'hidden' }}>
          {images.length > 1 && (
            <button
              onClick={handlePrev}
              style={{
                position: 'absolute',
                left: '10px',
                zIndex: 10,
                background: 'rgba(0,0,0,0.5)',
                border: 'none',
                color: 'white',
                borderRadius: '50%',
                width: '40px',
                height: '40px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                backdropFilter: 'blur(5px)'
              }}
            >
              <ChevronLeft />
            </button>
          )}

          <img
            src={images[currentIndex]}
            alt={template.name}
            style={{
              maxWidth: '100%',
              maxHeight: '60vh',
              objectFit: 'contain',
              borderRadius: '12px',
              boxShadow: '0 8px 32px rgba(0,0,0,0.4)'
            }}
          />

          {images.length > 1 && (
            <button
              onClick={handleNext}
              style={{
                position: 'absolute',
                right: '10px',
                zIndex: 10,
                background: 'rgba(0,0,0,0.5)',
                border: 'none',
                color: 'white',
                borderRadius: '50%',
                width: '40px',
                height: '40px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                backdropFilter: 'blur(5px)'
              }}
            >
              <ChevronRight />
            </button>
          )}
        </div>

        {images.length > 1 && (
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            {images.map((_, i) => (
              <div
                key={i}
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: i === currentIndex ? 'var(--primary)' : 'rgba(255,255,255,0.2)',
                  transition: 'all 0.3s'
                }}
              />
            ))}
          </div>
        )}

        <div style={{ width: '100%', display: 'flex', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={onClose} style={{ flex: 1 }}>Cerrar</button>
          <button className="btn btn-primary" onClick={() => { onSelect(template); onClose(); }} style={{ flex: 2 }}>
            Comenzar con esta plantilla
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};


function App() {
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [viewData, setViewData] = useState(null);
  const [isLoadingView, setIsLoadingView] = useState(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    return Boolean(params.get('z') || params.get('msg') || (params.get('v') && SHORTENER_API));
  });
  const [viewError, setViewError] = useState(() => {
    if (typeof window === 'undefined') return null;
    const params = new URLSearchParams(window.location.search);
    if (params.get('v') && !SHORTENER_API && !params.get('z') && !params.get('msg')) return 'expired';
    return null;
  });
  const [copied, setCopied] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [generatedUrl, setGeneratedUrl] = useState('');
  const [shortenerNotice, setShortenerNotice] = useState(null);
  const [legalModal, setLegalModal] = useState(null); // 'privacy', 'terms'
  const [menuOpen, setMenuOpen] = useState(false);
  const [isMobileApp] = useState(() => isNativePlatform());
  const [errors, setErrors] = useState({});
  const [activeLightbox, setActiveLightbox] = useState(null); // { template, initialIndex }

  // Dark / Light Mode support
  const [isDark, setIsDark] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('magic_theme_mode');
      if (saved) return saved === 'dark';
      return !window.matchMedia('(prefers-color-scheme: light)').matches;
    }
    return true;
  });

  useEffect(() => {
    const root = document.documentElement;
    const body = document.body;
    if (isDark) {
      root.classList.remove('light-theme');
      body.classList.remove('light-theme');
      root.classList.add('dark-theme');
      body.classList.add('dark-theme');
      localStorage.setItem('magic_theme_mode', 'dark');
    } else {
      root.classList.remove('dark-theme');
      body.classList.remove('dark-theme');
      root.classList.add('light-theme');
      body.classList.add('light-theme');
      localStorage.setItem('magic_theme_mode', 'light');
    }
  }, [isDark]);

  const toggleTheme = () => setIsDark(prev => !prev);

  // Hide static editorial guide while rendering full-screen shared cards or loading/error states
  useEffect(() => {
    const inViewer = Boolean(viewData || isLoadingView || viewError);
    document.body.classList.toggle('magic-viewer-mode', inViewer);
    return () => document.body.classList.remove('magic-viewer-mode');
  }, [viewData, isLoadingView, viewError]);

  // Live CMS Theme Synchronization Listener (strict origin whitelist)
  useEffect(() => {
    const allowedOrigins = new Set([
      window.location.origin,
      'https://admin.atpdev.dev',
      'https://magic.atpdev.dev',
      'http://localhost:3000',
      'http://localhost:3001',
      'http://localhost:3008',
    ]);
    const handleThemeMessage = (e) => {
      if (!e.data || !allowedOrigins.has(e.origin)) return;
      if (e.data.type === 'UPDATE_MAGIC_THEME' || e.data.type === 'UPDATE_THEME_PREVIEW') {
        const payload = e.data.payload || {};
        const rawColor = payload.accent_color || payload.primary || payload.primary_color;
        if (typeof rawColor === 'string' && /^(#[0-9a-f]{3,8}|(rgb|hsl)a?\([0-9.,%\s]+\))$/i.test(rawColor.trim())) {
          document.documentElement.style.setProperty('--primary', rawColor.trim());
        }
        if (payload.theme_mode || payload.mode) {
          const mode = payload.theme_mode || payload.mode;
          if (mode === 'dark' || mode === 'light') {
            setIsDark(mode === 'dark');
          }
        }
        if (payload.global_background_image !== undefined) {
          const bg = String(payload.global_background_image || '').trim();
          if (bg && /^https?:\/\/[^"'()\s<>]+$/i.test(bg)) {
            document.body.style.backgroundImage = `url("${bg}")`;
            document.body.style.backgroundSize = 'cover';
            document.body.style.backgroundAttachment = 'fixed';
          } else {
            document.body.style.backgroundImage = '';
          }
        }
      }
    };
    window.addEventListener('message', handleThemeMessage);
    return () => window.removeEventListener('message', handleThemeMessage);
  }, []);

  // Load flag-icons stylesheet on demand only when soccer-card template is opened
  useEffect(() => {
    if (selectedTemplate?.id !== 'soccer-card') return;
    if (document.getElementById('magic-flag-icons-css')) return;
    const link = document.createElement('link');
    link.id = 'magic-flag-icons-css';
    link.rel = 'stylesheet';
    link.href = 'https://cdn.jsdelivr.net/gh/lipis/flag-icons@7.2.3/css/flag-icons.min.css';
    document.head.appendChild(link);
  }, [selectedTemplate?.id]);

  const [isGenerating, setIsGenerating] = useState(false);
  const [studioMode, setStudioMode] = useState('cards'); // 'cards' | 'python'
  const [searchTermFlag, setSearchTermFlag] = useState('Argentina');
  const [flagPickerOpen, setFlagPickerOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    sender: '',
    message: '',
    extraText: '',
    extraText2: '',
    startDate: new Date().toISOString().split('T')[0],
    hasImage: true,
    imageOption: 'url', // 'url', 'upload'
    imageSrc: '',
    imageFile: null,
    hasImage2: false,
    imageOption2: 'url',
    imageSrc2: '',
    imageFile2: null,
    items: [],
    driveFolderUrl: '',
    // Campos para Vitaminas Amor
    vitamina_a_text: '',
    vitamina_a_msg: '',
    vitamina_a_emoji: '',
    vitamina_a_img: '',
    vitamina_a_opt: 'url',
    vitamina_b_text: '',
    vitamina_b_msg: '',
    vitamina_b_emoji: '',
    vitamina_b_img: '',
    vitamina_b_opt: 'url',
    vitamina_c_text: '',
    vitamina_c_msg: '',
    vitamina_c_emoji: '',
    vitamina_c_img: '',
    vitamina_c_opt: 'url',
    vitamina_d_text: '',
    vitamina_d_msg: '',
    vitamina_d_emoji: '',
    vitamina_d_img: '',
    vitamina_d_opt: 'url',
    // Campos para Tarjeta Futbolista
    soccer_rating: '82',
    soccer_pos: 'ST',
    soccer_name: 'Messi',
    soccer_info: 'Inter de Miami',
    soccer_flag: 'ar',
    soccer_pac: '64',
    soccer_sho: '85',
    soccer_pas: '78',
    soccer_dri: '77',
    soccer_def: '41',
    soccer_phy: '75',
    hasAudio: true, // Audio activado por defecto ✨
    audioOption: 'youtube',
    youtubeUrl: '',
    audioFile: null
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState('todos');
  const [expandedSections, setExpandedSections] = useState({ text: true, image: true });
  const [extraSlots, setExtraSlots] = useState(0);
  const [isCompressingBatch, setIsCompressingBatch] = useState(false);
  const [isFetchingDrive, setIsFetchingDrive] = useState(false);
  const [driveSynced, setDriveSynced] = useState(false);
  const [vitaminsExpanded, setVitaminsExpanded] = useState(false);
  const BASE_DYNAMIC_LIMIT = 5;

  const fetchDrivePhotos = async () => {
    if (!formData.driveFolderUrl) return;
    setIsFetchingDrive(true);
    try {
      const folderIdMatch = formData.driveFolderUrl.match(/folders\/([a-zA-Z0-9_-]+)/) || formData.driveFolderUrl.match(/id=([a-zA-Z0-9_-]+)/);
      if (!folderIdMatch) {
        setErrors(prev => ({ ...prev, drive: 'URL de Drive no válida' }));
        setIsFetchingDrive(false);
        return;
      }
      const folderId = folderIdMatch[1];
      const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent("https://drive.google.com/drive/folders/" + folderId)}`;
      const response = await fetch(proxyUrl);
      const html = await response.text();

      const idRegex = /"([a-zA-Z0-9_-]{32,40})"/g;
      let match;
      const ids = new Set();
      while ((match = idRegex.exec(html)) !== null) {
        const id = match[1];
        // Skip common IDs like folder itself and some UI elements
        if (id !== folderId && !id.startsWith('drive_') && !id.startsWith('folder_')) {
          ids.add(id);
        }
      }

      const extractedIds = Array.from(ids);
      if (extractedIds.length > 0) {
        // DRIVE METADATA FILTERING:
        // Filter by typical Drive ID length (image IDs are usually 33 characters)
        const sortedIds = extractedIds.filter(id => id.length >= 33);

        // Metadata usually appears at the very beginning of the HTML response.
        // If we have many IDs, skip the first ones which are often site assets (icons, etc.)
        const skip = sortedIds.length > (selectedTemplate?.itemsCount || 5) + 5 ? 4 : 0;
        const limit = selectedTemplate?.itemsCount || 25;

        const newItems = sortedIds.slice(skip, skip + limit).map(id => ({
          id: Date.now() + Math.random(),
          type: 'image',
          content: `https://lh3.googleusercontent.com/u/0/d/${id}`
        }));
        setFormData(prev => ({ ...prev, items: newItems }));
        setDriveSynced(true);
        setErrors(prev => {
          const rest = { ...prev };
          delete rest.drive;
          return rest;
        });
      } else {
        setErrors(prev => ({ ...prev, drive: 'No se encontraron fotos públicas. Revisa que el enlace sea correcto y la carpeta sea pública.' }));
      }
    } catch {
      setErrors(prev => ({ ...prev, drive: 'Error al conectar con Drive' }));
    }
    setIsFetchingDrive(false);
  };

  const selectTemplate = (tpl) => {
    if (!tpl) {
      setSelectedTemplate(null);
      return;
    }
    prefetchTemplateHtml(tpl.id);
    setSelectedTemplate(tpl);
    setExtraSlots(0);
    setErrors({});
    setShowResult(false);
    setShortenerNotice(null);
    setFormData(prev => ({
      ...prev,
      hasImage: tpl.hasImage || false,
      hasAudio: tpl.optionalAudio ? false : (tpl.hasAudio || false),
      hasItems: tpl.hasItems || false,
      ...(tpl.id === 'christmas-gifts' ? {
        message: CHRISTMAS_GIFT_PRESETS.amor.message,
        extraText: CHRISTMAS_GIFT_PRESETS.amor.gifts.join('|||')
      } : {}),
      ...(tpl.id === 'new-year-gala' ? {
        message: NEW_YEAR_PRESETS.exito.message,
        extraText: NEW_YEAR_PRESETS.exito.wishes.join('|||')
      } : {}),
      audioOption: prev.audioOption,
      youtubeUrl: prev.youtubeUrl,
      audioFile: prev.audioFile,
      audioSrc: prev.audioSrc,
      items: [],
      ...(tpl.id === 'vitamins' ? {
        vitamina_a_text: 'Abrazos',
        vitamina_a_msg: 'Los más cálidos 🤗',
        vitamina_a_emoji: '🤗',
        vitamina_b_text: 'Besos',
        vitamina_b_msg: 'Dulces y tiernos 😘',
        vitamina_b_emoji: '😘',
        vitamina_c_text: 'Caricias',
        vitamina_c_msg: 'Suaves toda la noche 💕',
        vitamina_c_emoji: '💕',
        vitamina_d_text: 'Delicioso',
        vitamina_d_msg: 'Las veces que tu quieras 😏💘',
        vitamina_d_emoji: '🔥😈'
      } : tpl.id === 'our-year' ? {
        extraText: new Date().getFullYear().toString()
      } : {})
    }));
    if (isMobileApp) {
      prepareRewardedAd();
    }
  };

  // Initialize AdMob when running as native mobile app (sin intersticial al abrir — cumplimiento AdMob)
  useEffect(() => {
    if (isMobileApp) {
      initializeAdMob().then(() => {
        prepareRewardedAd();
      });
    }
  }, [isMobileApp]);

  // Evitar que el banner AdMob cubra vistas previas, modales, pantallas de resultado o menú móvil
  useEffect(() => {
    if (!isMobileApp) return;
    const shouldHideBanner = Boolean(viewData || showResult || activeLightbox || menuOpen);
    if (shouldHideBanner) {
      hideBannerAd();
    } else {
      showBannerAd();
    }
  }, [isMobileApp, viewData, showResult, activeLightbox, menuOpen]);

  // Handle incoming shared links (?z=, ?msg=, or ?v=)
  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(window.location.search);
    const zData = params.get('z');
    const msgData = params.get('msg');
    const vId = params.get('v');

    const applyDecodedPayload = async (decodedInput) => {
      try {
        const decoded = typeof decodedInput === 'string' ? JSON.parse(decodedInput) : decodedInput;
        if (!decoded || typeof decoded !== 'object') return;

        const tpl = TEMPLATES.find(t => t.id === decoded.t || t.id === decoded.template);
        if (!tpl) {
          if (active) setViewError('expired');
          return;
        }

        const html = await loadTemplateHtml(tpl.id);
        if (!active) return;

        const hasAudioResolved =
          decoded.a !== undefined ? decoded.a === 1 : Boolean(decoded.audio || decoded.hasAudio);
        const ytResolved = decoded.yt || decoded.youtubeId || null;
        const reconstructedAudioOption = ytResolved
          ? 'youtube'
          : (decoded.src === 'uploaded' ? 'upload' : 'default');
        const hasImageResolved = decoded.hi === 0 ? false : true;

        setViewData({
          ...decoded,
          t: decoded.t || tpl.id,
          name: decoded.n ?? decoded.name ?? '',
          sender: decoded.s ?? decoded.sender ?? '',
          message: decoded.m ?? decoded.message ?? '',
          n: decoded.n ?? decoded.name ?? '',
          s: decoded.s ?? decoded.sender ?? '',
          m: decoded.m ?? decoded.message ?? '',
          hasAudio: hasAudioResolved,
          hasImage: hasImageResolved,
          audioOption: reconstructedAudioOption,
          audioSrc: decoded.asrc || decoded.audioSrc || '',
          imageSrc: hasImageResolved ? (decoded.img || decoded.imageSrc || '') : '',
          imageSrc2: hasImageResolved ? (decoded.img2 || decoded.imageSrc2 || '') : '',
          extraText: decoded.et ?? decoded.extraText ?? '',
          extraText2: decoded.et2 ?? decoded.extraText2 ?? '',
          startDate: decoded.sd ?? decoded.startDate ?? '',
          driveFolderUrl: decoded.df ?? decoded.driveFolderUrl ?? '',
          items: Array.isArray(decoded.items) ? decoded.items : (Array.isArray(decoded.it) ? decoded.it : []),
          yt: ytResolved,
          pageOffset: decoded.pageOffset || tpl.pageOffset,
          html
        });
      } catch (err) {
        console.error('Error decoding message:', err);
        if (active) setViewError('expired');
      }
    };

    (async () => {
      try {
        if (zData || msgData) {
          const decoded = await decodeShareUrlParams(zData, msgData);
          if (decoded) await applyDecodedPayload(decoded);
        } else if (vId && SHORTENER_API) {
          const res = await fetch(`${SHORTENER_API}/api/v1/get/${vId}`);
          const result = await res.json();
          if (result.url) {
            if (typeof result.url === 'string' && result.url.startsWith('http')) {
              try {
                const parsedUrl = new URL(result.url);
                const nestedZ = parsedUrl.searchParams.get('z');
                const nestedMsg = parsedUrl.searchParams.get('msg');
                if (nestedZ || nestedMsg) {
                  const nestedDecoded = await decodeShareUrlParams(nestedZ, nestedMsg);
                  if (nestedDecoded) await applyDecodedPayload(nestedDecoded);
                } else {
                  await applyDecodedPayload(result.url);
                }
              } catch {
                await applyDecodedPayload(result.url);
              }
            } else {
              await applyDecodedPayload(result.url);
            }
          } else if (active) {
            setViewError('expired');
          }
        }
      } catch (err) {
        console.error('Error loading shared template:', err);
        if (active) setViewError(vId ? 'network' : 'expired');
      } finally {
        if (active) setIsLoadingView(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const compressImage = (file, batchCount = formData.items.length || 1) => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onerror = () => resolve('');
      reader.onload = (event) => {
        const img = new window.Image();
        img.onerror = () => resolve('');
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          const max_size = batchCount > 20 ? 420 : (batchCount > 10 ? 540 : 760);

          if (width > height) {
            if (width > max_size) {
              height = Math.round(height * (max_size / width));
              width = max_size;
            }
          } else {
            if (height > max_size) {
              width = Math.round(width * (max_size / height));
              height = max_size;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, width, height);

          const quality = batchCount > 20 ? 0.68 : (batchCount > 10 ? 0.76 : 0.84);
          const webp = canvas.toDataURL('image/webp', quality);
          resolve(webp && webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', quality));
        };
        img.src = event.target.result;
      };
      reader.readAsDataURL(file);
    });
  };

  const renderStandaloneHtml = async () => {
    const templateHtml = await loadTemplateHtml(selectedTemplate.id);
    return TemplateEngine.render(templateHtml, {
      ...formData,
      t: selectedTemplate.id,
      pageOffset: selectedTemplate.pageOffset,
      hasImage: formData.hasImage !== false,
      imageSrc: formData.hasImage !== false ? formData.imageSrc : '',
      imageSrc2: formData.hasImage !== false ? formData.imageSrc2 : '',
    });
  };

  const handleDownload = async () => {
    const renderedHtml = await renderStandaloneHtml();
    TemplateEngine.generate(getShareUrl(), formData, renderedHtml);
  };

  const extractSocialId = (url, type) => {
    if (!url) return null;
    if (type === 'youtube') {
      const regExp = /^.*(youtu\.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=|shorts\/)([^#&?]*).*/;
      const match = url.match(regExp);
      return match && match[2].length === 11 ? match[2] : null;
    }
    if (type === 'tiktok') {
      const regExp = /\/video\/(\d+)/;
      const match = url.match(regExp);
      return match ? match[1] : null;
    }
    return url;
  };

  const buildSharePayload = (includeUploadedAudio = false) => {
    const dataObj = {
      n: formData.name,
      s: formData.sender,
      m: formData.message,
      t: selectedTemplate.id,
      a: formData.hasAudio ? 1 : 0,
    };

    if (formData.hasAudio) {
      if (formData.audioOption === 'upload') dataObj.src = 'uploaded';
      else if (formData.audioOption === 'default') dataObj.src = 'default';
      if (formData.audioOption === 'youtube') {
        const yt = extractSocialId(formData.youtubeUrl, 'youtube');
        if (yt) dataObj.yt = yt;
      }
      if (includeUploadedAudio && formData.audioOption === 'upload' && formData.audioSrc) {
        dataObj.asrc = formData.audioSrc;
      }
    }

    if (formData.hasImage === false) {
      dataObj.hi = 0;
    } else {
      if (formData.imageSrc) dataObj.img = formData.imageSrc;
      if (formData.imageSrc2) dataObj.img2 = formData.imageSrc2;
    }

    if (formData.extraText) dataObj.et = formData.extraText;
    if (formData.extraText2) dataObj.et2 = formData.extraText2;
    if (formData.startDate) dataObj.sd = formData.startDate;
    if (formData.driveFolderUrl) dataObj.df = formData.driveFolderUrl;
    if (formData.items && formData.items.length > 0) dataObj.it = formData.items;

    // Compact Vitamin Data (A-D)
    if (formData.vitamina_a_text) dataObj.va_t = formData.vitamina_a_text;
    if (formData.vitamina_a_msg) dataObj.va_m = formData.vitamina_a_msg;
    if (formData.vitamina_a_emoji) dataObj.va_e = formData.vitamina_a_emoji;
    if (formData.vitamina_a_img) dataObj.va_i = formData.vitamina_a_img;

    if (formData.vitamina_b_text) dataObj.vb_t = formData.vitamina_b_text;
    if (formData.vitamina_b_msg) dataObj.vb_m = formData.vitamina_b_msg;
    if (formData.vitamina_b_emoji) dataObj.vb_e = formData.vitamina_b_emoji;
    if (formData.vitamina_b_img) dataObj.vb_i = formData.vitamina_b_img;

    if (formData.vitamina_c_text) dataObj.vc_t = formData.vitamina_c_text;
    if (formData.vitamina_c_msg) dataObj.vc_m = formData.vitamina_c_msg;
    if (formData.vitamina_c_emoji) dataObj.vc_e = formData.vitamina_c_emoji;
    if (formData.vitamina_c_img) dataObj.vc_i = formData.vitamina_c_img;

    if (formData.vitamina_d_text) dataObj.vd_t = formData.vitamina_d_text;
    if (formData.vitamina_d_msg) dataObj.vd_m = formData.vitamina_d_msg;
    if (formData.vitamina_d_emoji) dataObj.vd_e = formData.vitamina_d_emoji;
    if (formData.vitamina_d_img) dataObj.vd_i = formData.vitamina_d_img;

    if (selectedTemplate.id === 'soccer-card') {
      dataObj.sr = formData.soccer_rating;
      dataObj.sp = formData.soccer_pos;
      dataObj.sn = formData.soccer_name;
      dataObj.si = formData.soccer_info;
      dataObj.sa = formData.soccer_pac;
      dataObj.ss = formData.soccer_sho;
      dataObj.sl = formData.soccer_pas;
      dataObj.sdr = formData.soccer_dri;
      dataObj.se = formData.soccer_def;
      dataObj.sy = formData.soccer_phy;
      dataObj.sf = formData.soccer_flag;
    }

    return dataObj;
  };

  const getShareUrl = () => {
    return encodeLegacyShareUrl(getBaseUrl(), buildSharePayload(false));
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(generatedUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleGenerate = async () => {
    const newErrors = {};
    if (!selectedTemplate.hideRecipientName && (!formData.name || !formData.name.trim())) {
      newErrors.name = '¿Cómo se llama la persona especial?';
    }
    if (!formData.sender.trim()) newErrors.sender = 'Dinos quién envía el mensaje';
    if (!selectedTemplate.hideMessage && !formData.message.trim()) {
      newErrors.message = '¡Escribe unas palabras mágicas!';
    }

    if ((selectedTemplate.id === 'galaxy-gen' || selectedTemplate.id === 'date-counter') && (!formData.extraText || !formData.extraText.trim())) {
      newErrors.extraText = 'Por favor, ingresa un título para tu mensaje.';
    }

    if (selectedTemplate.id === 'initials') {
      if (!formData.extraText || !formData.extraText.trim()) {
        newErrors.extraText = 'Por favor, ingresa la inicial de Ella.';
      }
      if (!formData.extraText2 || !formData.extraText2.trim()) {
        newErrors.extraText2 = 'Por favor, ingresa la inicial de Él.';
      }
    }

    if ((selectedTemplate.id === 'musical-sphere' || selectedTemplate.id === 'dedicate-song')) {
      if (!formData.hasAudio) {
        newErrors.audio = 'Esta plantilla requiere música. Por favor, activa "Música Mágica".';
      } else if (!formData.youtubeUrl.trim() && !formData.audioFile && formData.audioOption !== 'default') {
        if (formData.audioOption === 'youtube') {
          newErrors.youtube = 'Esta plantilla requiere música. Por favor, ingresa un link de YouTube.';
        } else {
          newErrors.audio = 'Esta plantilla requiere música. Por favor, sube un archivo de audio.';
        }
      }
    }

    if (formData.hasAudio) {
      if (formData.audioOption === 'upload' && !formData.audioFile) {
        newErrors.audio = 'Por favor, sube un archivo de audio.';
      }
      if (formData.audioOption === 'youtube' && !formData.youtubeUrl.trim()) {
        newErrors.youtube = 'Por favor, ingresa un link de YouTube.';
      }
    }

    if (selectedTemplate.id === 'puzzle-love' && !formData.imageSrc) {
      newErrors.image = '¡Espera! Para armar el rompecabezas necesitamos una foto obligatoria.';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      const firstError = Object.keys(newErrors)[0];
      const element = document.getElementsByName(firstError)[0] || document.getElementById('audio-section');
      element?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    setErrors({});
    setIsGenerating(true);
    setShortenerNotice(null);

    // Preload template chunk in parallel while building share URL
    prefetchTemplateHtml(selectedTemplate.id);

    try {
      if (isMobileApp) {
        try {
          await showRewardedAd();
        } catch (e) {
          console.error("Ad error, proceeding anyway:", e);
        }
      }

      const payload = buildSharePayload(false);
      const longUrl = await buildCompactShareUrl(getBaseUrl(), payload);

      let finalShareUrl = longUrl;
      try {
        if (!SHORTENER_API) {
          finalShareUrl = await shortenUrl(longUrl);
        } else {
          const response = await fetch(`${SHORTENER_API}/api/v1/shorten`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url: longUrl })
          });

          if (response.ok) {
            const result = await response.json();
            if (result.id) {
              const base = getBaseUrl();
              finalShareUrl = `${base}${window.location.pathname}?v=${result.id}`;
            } else {
              finalShareUrl = result.short_url || result.url || longUrl;
            }
          } else {
            const shortUrl = await shortenUrl(longUrl);
            finalShareUrl = shortUrl || longUrl;
            if (!shortUrl || shortUrl === longUrl) {
              setShortenerNotice("El acortador personalizado está en mantenimiento. Se generó un enlace directo compacto como respaldo.");
            }
          }
        }
      } catch {
        const shortUrl = await shortenUrl(longUrl);
        finalShareUrl = shortUrl || longUrl;
      }

      if (formData.hasAudio && formData.audioOption === 'upload' && formData.audioSrc) {
        setShortenerNotice("Los archivos MP3 subidos desde tu dispositivo se incluyen únicamente al pulsar Bajar / Compartir (archivo HTML). El enlace web conserva el texto y fotos.");
      } else if (finalShareUrl.length > 8000) {
        setShortenerNotice("Subiste varias fotos comprimidas: el enlace supera 8 KB y algunas apps de chat podrían recortarlo. Te recomendamos usar links web de tus fotos o descargar/compartir el archivo HTML.");
      }

      setGeneratedUrl(finalShareUrl);
      setShowResult(true);
    } catch (err) {
      console.error("Critical Generation Error:", err);
      setGeneratedUrl(getShareUrl());
      setShowResult(true);
    } finally {
      setIsGenerating(false);
    }
  };

  const scrollToTemplates = () => {
    document.getElementById('templates-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  // Loading screen while fetching from short link
  if (isLoadingView) {
    return (
      <div style={{
        width: '100vw', height: '100vh', background: '#000',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        gap: '1.5rem', color: 'white', fontFamily: 'sans-serif'
      }}>
        <div style={{ fontSize: '3rem', animation: 'pulse 1.5s infinite' }}>🪄</div>
        <div style={{ fontSize: '1.2rem', opacity: 0.8 }}>Cargando tu sorpresa mágica...</div>
        <div style={{
          width: '200px', height: '4px', background: 'rgba(255,255,255,0.1)', borderRadius: '4px', overflow: 'hidden'
        }}>
          <div style={{
            width: '60%', height: '100%',
            background: 'linear-gradient(90deg, #ff00ff, #ff4d94)',
            animation: 'slideLoader 1.5s ease-in-out infinite',
            borderRadius: '4px'
          }} />
        </div>
        <style>{`
          @keyframes pulse { 0%,100%{transform:scale(1)} 50%{transform:scale(1.15)} }
          @keyframes slideLoader { 0%{transform:translateX(-100%)} 100%{transform:translateX(250px)} }
        `}</style>
      </div>
    );
  }

  // Error screen when ID expired or network failed
  if (viewError) {
    const isExpired = viewError === 'expired';
    return (
      <div style={{
        width: '100vw', height: '100vh', background: 'linear-gradient(135deg, #0d0d0d 0%, #1a0030 100%)',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        gap: '1.5rem', color: 'white', fontFamily: 'sans-serif', textAlign: 'center', padding: '2rem'
      }}>
        <div style={{ fontSize: '4rem' }}>{isExpired ? '⏳' : '📡'}</div>
        <h1 style={{ fontSize: '1.6rem', margin: 0 }}>
          {isExpired ? 'Esta sorpresa expiró' : 'Error de conexión'}
        </h1>
        <p style={{ opacity: 0.7, maxWidth: '320px', lineHeight: 1.6 }}>
          {isExpired
            ? 'El link mágico que recibiste ya no está disponible (los links duran 30 días). Pídele a quien te lo envió que genere uno nuevo. 💌'
            : 'No pudimos conectar con el servidor. Verifica tu conexión a internet e intenta de nuevo.'}
        </p>
        <button
          onClick={() => { setViewError(null); window.history.replaceState({}, '', window.location.pathname); }}
          style={{
            marginTop: '1rem', padding: '0.8rem 2rem', borderRadius: '2rem',
            background: 'linear-gradient(135deg, #ff00ff, #ff4d94)',
            border: 'none', color: 'white', fontSize: '1rem', cursor: 'pointer', fontWeight: '700'
          }}
        >
          Ir al inicio
        </button>
      </div>
    );
  }

  // If in View Mode, show the template inside an iframe
  if (viewData) {
    const imageAllowed = viewData.hasImage !== false;
    const finalHtml = TemplateEngine.render(viewData.html, {
      ...viewData,
      pageOffset: selectedTemplate?.pageOffset || viewData.pageOffset,
      hasAudio: viewData.audio || viewData.hasAudio,
      audio: viewData.audio || viewData.hasAudio,
      hasImage: imageAllowed,
      audioOption: viewData.audioOption,
      audioSrc: viewData.audioSrc || viewData.asrc || (viewData.src !== 'default' && viewData.src !== 'uploaded' ? viewData.src : ''),
      youtubeUrl: viewData.youtubeUrl || (viewData.yt ? `https://youtube.com/watch?v=${viewData.yt}` : ''),
      yt: viewData.yt,
      imageSrc: imageAllowed ? (viewData.imageSrc || viewData.img || '') : '',
      img: imageAllowed ? (viewData.imageSrc || viewData.img || '') : '',
      imageSrc2: imageAllowed ? (viewData.imageSrc2 || viewData.img2 || '') : '',
      img2: imageAllowed ? (viewData.imageSrc2 || viewData.img2 || '') : ''
    });

    return (
      <div style={{ width: '100vw', height: '100vh', overflow: 'hidden', background: '#000', position: 'relative' }}>
        <button
          onClick={() => {
            setViewData(null);
            if (window.location.search) {
              window.history.replaceState({}, '', window.location.pathname);
            }
          }}
          className="glass"
          style={{
            position: 'fixed',
            top: '20px',
            right: '20px',
            zIndex: 1000,
            background: 'rgba(0,0,0,0.6)',
            color: 'white',
            border: '2px solid rgba(255,255,255,0.3)',
            borderRadius: '50%',
            width: '45px',
            height: '45px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'all 0.3s ease',
            boxShadow: '0 4px 15px rgba(0,0,0,0.3)'
          }}
          title="Cerrar Vista Previa"
        >
          <X size={24} />
        </button>
        <iframe
          title="Mensaje Interactivo"
          srcDoc={finalHtml}
          sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms allow-presentation"
          allow="autoplay; fullscreen; encrypted-media; accelerometer; gyroscope; picture-in-picture"
          referrerPolicy="strict-origin-when-cross-origin"
          style={{
            width: '100%',
            height: '100%',
            border: 'none',
            background: '#000'
          }}
        />
      </div>
    );
  }

  return (
    <div className={`App ${isMobileApp ? 'is-native-app' : ''}`}>
      <UpdateNotification />
      <div className="gradient-bg" />

      {/* Header Navigation */}
      <header className="site-header">
        <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 1.75rem' }}>
          <div
            className="logo"
            onClick={() => {
              setSelectedTemplate(null);
              setShowResult(false);
              setViewData(null);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', cursor: 'pointer' }}
          >
            <span style={{
              width: '34px',
              height: '34px',
              borderRadius: '10px',
              background: 'var(--primary)',
              color: '#ffffff',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 12px -4px rgba(200, 30, 92, 0.45)'
            }}>
              <Sparkles size={18} />
            </span>
            <span style={{ fontSize: '1.3rem', fontWeight: '800', letterSpacing: '-0.03em', color: 'var(--text-light)' }}>
              Interactivo<span style={{ color: 'var(--primary)' }}>Magic</span>
            </span>
          </div>

          {/* Desktop Navigation */}
          <nav className="desktop-nav" style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
            <a href="#inicio" onClick={(e) => { e.preventDefault(); setStudioMode('cards'); setSelectedTemplate(null); setShowResult(false); setViewData(null); window.scrollTo({ top: 0, behavior: 'smooth' }); }} style={{ color: 'var(--text-light)', textDecoration: 'none', fontWeight: '500', transition: 'color 0.3s' }}>Inicio</a>
            <a href="#plantillas" onClick={(e) => { e.preventDefault(); setStudioMode('cards'); setSelectedTemplate(null); setShowResult(false); setViewData(null); setTimeout(scrollToTemplates, 50); }} style={{ color: 'var(--text-light)', textDecoration: 'none', fontWeight: '500', transition: 'color 0.3s' }}>Plantillas</a>
            <a href="#python-studio" onClick={(e) => { e.preventDefault(); setStudioMode('python'); setSelectedTemplate(null); setShowResult(false); setViewData(null); setTimeout(() => document.getElementById('studio-switcher')?.scrollIntoView({ behavior: 'smooth' }), 60); }} style={{ color: studioMode === 'python' ? 'var(--primary)' : 'var(--text-light)', textDecoration: 'none', fontWeight: studioMode === 'python' ? '700' : '500', transition: 'color 0.3s' }}>Código Python</a>
            <a href="#como-funciona" onClick={(e) => { e.preventDefault(); setSelectedTemplate(null); setShowResult(false); setViewData(null); setTimeout(() => document.getElementById('como-funciona')?.scrollIntoView({ behavior: 'smooth' }), 50); }} style={{ color: 'var(--text-light)', textDecoration: 'none', fontWeight: '500', transition: 'color 0.3s' }}>Cómo funciona</a>
            
            {/* Theme Toggle Button */}
            <button
              onClick={toggleTheme}
              className="theme-toggle-btn"
              title={isDark ? "Cambiar a Modo Claro" : "Cambiar a Modo Oscuro"}
              aria-label="Alternar tema claro y oscuro"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '42px',
                height: '42px',
                borderRadius: '50%',
                background: 'var(--glass-bg)',
                border: '1px solid var(--glass-border)',
                color: 'var(--text-light)',
                cursor: 'pointer',
                transition: 'all 0.3s',
                boxShadow: 'var(--glass-shadow)'
              }}
            >
              {isDark ? <Sun size={18} color="#f59e0b" /> : <Moon size={18} color="#14111d" />}
            </button>

            <button className="btn btn-primary" onClick={() => { setSelectedTemplate(null); setShowResult(false); setViewData(null); setTimeout(scrollToTemplates, 50); }} style={{ padding: '0.7rem 1.5rem', fontSize: '0.95rem' }}>
              Comenzar
            </button>
          </nav>

          {/* Mobile Menu Button */}
          <button className="mobile-menu-btn" onClick={() => setMenuOpen(!menuOpen)} style={{ display: 'none', background: 'none', border: 'none', color: 'var(--text-light)', cursor: 'pointer' }}>
            {menuOpen ? <X size={28} /> : <Menu size={28} />}
          </button>
        </div>

        {/* Mobile Navigation */}
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="mobile-nav glass"
              style={{ overflow: 'hidden' }}
            >
              <nav style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <a href="#inicio" onClick={() => { setMenuOpen(false); setStudioMode('cards'); setSelectedTemplate(null); setShowResult(false); setViewData(null); window.scrollTo({ top: 0, behavior: 'smooth' }); }} style={{ color: 'var(--text-light)', textDecoration: 'none', padding: '0.75rem', borderRadius: '12px', background: 'var(--glass-bg)' }}>Inicio</a>
                <a href="#plantillas" onClick={(e) => { e.preventDefault(); setMenuOpen(false); setStudioMode('cards'); setSelectedTemplate(null); setShowResult(false); setViewData(null); setTimeout(scrollToTemplates, 50); }} style={{ color: 'var(--text-light)', textDecoration: 'none', padding: '0.75rem', borderRadius: '12px', background: 'var(--glass-bg)' }}>Plantillas 3D</a>
                <a href="#python-studio" onClick={(e) => { e.preventDefault(); setMenuOpen(false); setStudioMode('python'); setSelectedTemplate(null); setShowResult(false); setViewData(null); setTimeout(() => document.getElementById('studio-switcher')?.scrollIntoView({ behavior: 'smooth' }), 60); }} style={{ color: 'var(--text-light)', textDecoration: 'none', padding: '0.75rem', borderRadius: '12px', background: 'var(--glass-bg)' }}>Código Python (.py)</a>
                <a href="#como-funciona" onClick={(e) => { e.preventDefault(); setMenuOpen(false); setSelectedTemplate(null); setShowResult(false); setViewData(null); setTimeout(() => document.getElementById('como-funciona')?.scrollIntoView({ behavior: 'smooth' }), 50); }} style={{ color: 'var(--text-light)', textDecoration: 'none', padding: '0.75rem', borderRadius: '12px', background: 'var(--glass-bg)' }}>Cómo funciona</a>
                
                {/* Mobile Theme Toggle */}
                <button
                  onClick={() => { toggleTheme(); }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.75rem 1rem',
                    borderRadius: '12px',
                    background: 'var(--glass-bg)',
                    border: '1px solid var(--glass-border)',
                    color: 'var(--text-light)',
                    cursor: 'pointer',
                    fontWeight: '600',
                    fontSize: '0.95rem'
                  }}
                >
                  <span>{isDark ? '☀️ Cambiar a Modo Claro' : '🌙 Cambiar a Modo Oscuro'}</span>
                  {isDark ? <Sun size={19} color="#f59e0b" /> : <Moon size={19} color="#ec4899" />}
                </button>

                <button className="btn btn-primary" onClick={() => { setMenuOpen(false); setSelectedTemplate(null); setShowResult(false); setViewData(null); setTimeout(scrollToTemplates, 50); }} style={{ width: '100%' }}>
                  Comenzar
                </button>
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Hero Section (Web only) */}
      {!selectedTemplate && !isMobileApp && (
        <section className="hero-section container" style={{ textAlign: 'center', paddingTop: '4.5rem', paddingBottom: '3.5rem' }}>

          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
          >
            <h1 style={{
              fontSize: 'clamp(2.4rem, 6.2vw, 4.2rem)',
              marginBottom: '1.25rem',
              lineHeight: '1.08',
              letterSpacing: '-0.035em',
              color: 'var(--text-light)',
              fontWeight: '900',
              maxWidth: '18ch',
              marginLeft: 'auto',
              marginRight: 'auto'
            }}>
              Crea tarjetas interactivas 3D que se recuerdan
            </h1>
            <p style={{ fontSize: 'clamp(1rem, 2.2vw, 1.2rem)', color: 'var(--text-muted)', maxWidth: '58ch', margin: '0 auto 2.2rem', lineHeight: 1.6 }}>
              32 experiencias animadas (Navidad con regalos, Año Nuevo dorado, galaxias y libros 3D) más estudio de código Python listo para copiar y ejecutar.
            </p>
            <div style={{
              display: 'flex',
              gap: '0.9rem',
              flexWrap: 'wrap',
              justifyContent: 'center',
              alignItems: 'center'
            }}>
              <button className="btn btn-primary" onClick={() => { setStudioMode('cards'); setTimeout(scrollToTemplates, 40); }} style={{ fontSize: '1.05rem', padding: '1rem 2rem' }}>
                <Sparkles size={20} /> Explorar 32 plantillas
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => { setStudioMode('python'); setTimeout(() => document.getElementById('studio-switcher')?.scrollIntoView({ behavior: 'smooth' }), 60); }}
                style={{ fontSize: '0.98rem', padding: '0.95rem 1.5rem' }}
              >
                <Code2 size={18} /> Código Python (.py)
              </button>
              <a
                href={DOWNLOAD_LINKS.apkDirect}
                className="btn btn-secondary"
                style={{
                  fontSize: '0.98rem',
                  padding: '0.95rem 1.5rem',
                  textDecoration: 'none'
                }}
              >
                <Download size={18} /> App Android
              </a>
              {DOWNLOAD_LINKS.playStore && DOWNLOAD_LINKS.playStore !== '#' && (
                <a
                  href={DOWNLOAD_LINKS.playStore}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary"
                  style={{
                    fontSize: '0.98rem',
                    padding: '0.95rem 1.5rem',
                    textDecoration: 'none'
                  }}
                >
                  <Download size={18} /> Google Play
                </a>
              )}
            </div>
          </motion.div>

          {/* Interactive 4-Card Live Studio Showcase */}
          <div className="hero-showcase-strip" aria-label="Plantillas destacadas">
            {['christmas-gifts', 'new-year-gala', 'love', 'book-love']
              .map((id) => TEMPLATES.find((t) => t.id === id))
              .filter(Boolean)
              .map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  className="hero-showcase-item"
                  onClick={() => selectTemplate(tpl)}
                  title={`Personalizar ${tpl.name}`}
                >
                  <img
                    src={tpl.previews ? tpl.previews[0] : tpl.preview}
                    alt={tpl.name}
                    width={400}
                    height={300}
                    loading="eager"
                    decoding="async"
                    fetchPriority="high"
                  />
                  <div className="hero-showcase-caption">{tpl.name}</div>
                </button>
              ))}
          </div>
        </section>
      )}

      {/* Architectural Feature Strip (Web only) */}
      {!selectedTemplate && !isMobileApp && (
        <section className="container" style={{ marginBottom: '4.5rem' }}>
          <div className="magic-feature-strip">
            {FEATURES.map((feat, idx) => (
              <div key={idx} className="magic-feature-cell">
                <div className="magic-feature-icon">
                  {feat.icon}
                </div>
                <div>
                  <h3>{feat.title}</h3>
                  <p>{feat.description}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Studio Mode Switcher: 3D Cards vs Runnable Python Scripts */}
      {!selectedTemplate && !isMobileApp && (
        <div id="studio-switcher" className="container" style={{ display: 'flex', justifyContent: 'center', marginBottom: '2rem' }}>
          <div className="studio-mode-switcher" role="tablist" aria-label="Modo de creación">
            <button
              type="button"
              role="tab"
              aria-selected={studioMode === 'cards'}
              onClick={() => setStudioMode('cards')}
              className={`studio-mode-tab ${studioMode === 'cards' ? 'active' : ''}`}
            >
              <Sparkles size={16} />
              <span>Tarjetas 3D ({TEMPLATES.length})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={studioMode === 'python'}
              onClick={() => setStudioMode('python')}
              className={`studio-mode-tab ${studioMode === 'python' ? 'active' : ''}`}
            >
              <Code2 size={16} />
              <span>Código Python (.py)</span>
            </button>
          </div>
        </div>
      )}

      {/* Python Code Studio (Lazy-loaded on demand) */}
      {!selectedTemplate && studioMode === 'python' ? (
        <React.Suspense
          fallback={
            <div className="container" style={{ padding: '3rem 0', textAlign: 'center', color: 'var(--text-muted)' }}>
              Cargando Estudio Python...
            </div>
          }
        >
          <PythonCodeStudio />
        </React.Suspense>
      ) : !selectedTemplate ? (
        <section id="templates-section" style={{ marginTop: isMobileApp ? '2rem' : '1.5rem' }}>
          {!isMobileApp && (
            <div className="container" style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
              <h2 style={{
                fontSize: 'clamp(1.9rem, 4.2vw, 2.75rem)',
                marginBottom: '0.65rem',
                color: 'var(--text-light)',
                fontWeight: '800',
                letterSpacing: '-0.03em'
              }}>
                Explora las {TEMPLATES.length} plantillas interactivas
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '1.05rem', maxWidth: '48ch', margin: '0 auto', lineHeight: 1.55 }}>
                Elige tu favorita, personaliza nombres, fotos o música y compártela en un minuto.
              </p>
            </div>
          )}

          {/* Search and Category Filters */}
          <div className="container" style={{ marginBottom: '2.25rem' }}>
            <div className="magic-filter-bar">
              {/* Search Bar */}
              <div style={{ position: 'relative', flex: '1 1 280px', maxWidth: '440px' }}>
                <Search size={18} className="search-icon" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="text"
                  placeholder="Buscar plantilla... (ej. Galaxia, Libro, Cumpleaños)"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="search-input"
                  style={{
                    padding: '0.72rem 1rem 0.72rem 42px',
                    borderRadius: '11px',
                    fontSize: '0.92rem',
                    width: '100%'
                  }}
                />
              </div>

              {/* Categories */}
              <div style={{ display: 'flex', gap: '0.45rem', overflowX: 'auto', scrollbarWidth: 'none', alignItems: 'center' }}>
                {CATEGORIES.map(cat => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveCategory(cat.id)}
                    className={`category-chip ${activeCategory === cat.id ? 'active' : ''}`}
                  >
                    {cat.icon}
                    <span>{cat.name}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="magic-tpl-grid">
            {(() => {
              const filtered = TEMPLATES.filter(t => {
                const matchesSearch = t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                  t.description.toLowerCase().includes(searchTerm.toLowerCase());
                const matchesCategory = activeCategory === 'todos' || t.category === activeCategory;
                return matchesSearch && matchesCategory;
              });

              if (filtered.length === 0) {
                return (
                  <div className="glass" style={{ gridColumn: '1 / -1', padding: '3rem 1.5rem', textAlign: 'center' }}>
                    <p style={{ color: 'var(--text-light)', fontWeight: 700, fontSize: '1.1rem', marginBottom: '0.5rem' }}>
                      No encontramos plantillas para &ldquo;{searchTerm}&rdquo;
                    </p>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', marginBottom: '1.25rem' }}>
                      Prueba con otra palabra o limpia los filtros para ver las 30 plantillas.
                    </p>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => { setSearchTerm(''); setActiveCategory('todos'); }}
                    >
                      Ver todas las plantillas
                    </button>
                  </div>
                );
              }

              const catLabels = { amor: 'Amor', juegos: 'Juegos', eventos: 'Eventos', divertido: 'Divertido' };

              return filtered.map((tpl) => {
                const previews = tpl.previews || (tpl.preview ? [tpl.preview] : []);
                const coverSrc = previews[0];

                return (
                  <article
                    key={tpl.id}
                    className="magic-tpl-card template-card"
                    onClick={() => selectTemplate(tpl)}
                  >
                    {coverSrc && (
                      <div className="magic-tpl-cover">
                        <img
                          src={coverSrc}
                          alt={`Vista previa de ${tpl.name}`}
                          width={480}
                          height={300}
                          loading="lazy"
                          decoding="async"
                        />
                        <div className="magic-tpl-cover-scrim" />
                        <span className="magic-tpl-cat">{catLabels[tpl.category] || 'Especial'}</span>
                        <button
                          type="button"
                          className="magic-tpl-zoom"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveLightbox({ template: tpl, initialIndex: 0 });
                          }}
                          title="Ampliar vista previa"
                        >
                          <Eye size={13} />
                          <span>{previews.length > 1 ? `${previews.length} vistas` : 'Vista previa'}</span>
                        </button>
                      </div>
                    )}

                    <div className="magic-tpl-body">
                      <div className="magic-tpl-title-row">
                        <span
                          className="magic-tpl-icon"
                          style={{
                            backgroundColor: 'var(--primary-soft)',
                            color: 'var(--primary)'
                          }}
                        >
                          {tpl.icon}
                        </span>
                        <h3 className="magic-tpl-title">{tpl.name}</h3>
                      </div>
                      <p className="magic-tpl-desc">{tpl.description}</p>
                      <div className="magic-tpl-cta">
                        <span>Personalizar plantilla</span>
                        <ArrowRight size={16} />
                      </div>
                    </div>
                  </article>
                );
              });
            })()}
          </div>

          {isMobileApp && (
            <div style={{ textAlign: 'center', marginTop: '3rem', opacity: 0.6 }}>
              <button
                onClick={() => window.open('/politica-privacidad.html', '_blank')}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '0.85rem', textDecoration: 'underline', cursor: 'pointer' }}
              >
                Política de Privacidad
              </button>
            </div>
          )}
        </section>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr)',
          width: '100%',
          maxWidth: '1400px',
          margin: '0 auto',
          gap: '2rem',
          alignItems: 'start'
        }} className="form-layout-grid">
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="glass"
            style={{ padding: isMobileApp ? '1.5rem 1.2rem' : '2.5rem', width: '100%' }}
          >
            {!showResult ? (
              <>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem' }}>
                  <button
                    onClick={() => setSelectedTemplate(null)}
                    style={{ background: 'none', border: 'none', color: 'var(--text-light)', cursor: 'pointer', fontSize: '1rem' }}
                  >
                    ← Volver
                  </button>
                  <h2>Personalizar: {selectedTemplate.name}</h2>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  {!selectedTemplate.hideRecipientName && (
                    <div>
                      <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem' }}>Nombre del Destinatario</label>
                      <input
                        name="name"
                        placeholder="Ej: Mi Amor"
                        value={formData.name}
                        onFocus={() => isMobileApp && hideBannerAd()}
                        onBlur={() => isMobileApp && showBannerAd()}
                        onChange={(e) => {
                          setFormData(prev => ({ ...prev, name: e.target.value }));
                          if (errors.name) setErrors(prevErr => ({ ...prevErr, name: null }));
                        }}
                        style={{
                          borderColor: errors.name ? 'var(--primary)' : 'rgba(255,255,255,0.12)',
                          boxShadow: errors.name ? '0 0 15px rgba(255, 77, 148, 0.3)' : 'none'
                        }}
                      />
                      {errors.name && <p style={{ color: 'var(--primary)', fontSize: '0.85rem', marginTop: '0.5rem', fontWeight: '500' }}>{errors.name}</p>}
                    </div>
                  )}
                  {!selectedTemplate.hideSender && (
                    <div>
                      <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem' }}>Tu Nombre</label>
                      <input
                        name="sender"
                        placeholder="Tu nombre"
                        value={formData.sender}
                        onFocus={() => isMobileApp && hideBannerAd()}
                        onBlur={() => isMobileApp && showBannerAd()}
                        onChange={(e) => {
                          setFormData(prev => ({ ...prev, sender: e.target.value }));
                          if (errors.sender) setErrors(prevErr => ({ ...prevErr, sender: null }));
                        }}
                        style={{
                          borderColor: errors.sender ? 'var(--primary)' : 'rgba(255,255,255,0.12)',
                          boxShadow: errors.sender ? '0 0 15px rgba(255, 77, 148, 0.3)' : 'none'
                        }}
                      />
                      {errors.sender && <p style={{ color: 'var(--primary)', fontSize: '0.85rem', marginTop: '0.5rem', fontWeight: '500' }}>{errors.sender}</p>}
                    </div>
                  )}
                  {!selectedTemplate.hideMessage && (
                    <div>
                      <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem' }}>Mensaje Especial</label>
                      <textarea
                        name="message"
                        rows="4"
                        placeholder="Escribe algo lindo...."
                        value={formData.message}
                        onFocus={() => isMobileApp && hideBannerAd()}
                        onBlur={() => isMobileApp && showBannerAd()}
                        onChange={(e) => {
                          setFormData(prev => ({ ...prev, message: e.target.value }));
                          if (errors.message) setErrors(prevErr => ({ ...prevErr, message: null }));
                        }}
                        style={{
                          borderColor: errors.message ? 'var(--primary)' : 'rgba(255,255,255,0.12)',
                          boxShadow: errors.message ? '0 0 15px rgba(255, 77, 148, 0.3)' : 'none',
                          resize: 'none'
                        }}
                      />
                      {errors.message && <p style={{ color: 'var(--primary)', fontSize: '0.85rem', marginTop: '0.5rem', fontWeight: '500' }}>{errors.message}</p>}
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                    {selectedTemplate.hasExtra && (
                      <div style={{ flex: selectedTemplate.hasExtra2 ? '1 1 140px' : '1 1 100%' }}>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem' }}>
                          {selectedTemplate.extraLabel || 'Texto Secundario'}
                        </label>
                        {selectedTemplate.id === 'initials' ? (
                          <input
                            name="extraText"
                            placeholder="A"
                            maxLength={1}
                            value={formData.extraText}
                            onChange={(e) => {
                              setFormData({ ...formData, extraText: e.target.value });
                              if (errors.extraText) setErrors({ ...errors, extraText: null });
                            }}
                            onFocus={() => isMobileApp && hideBannerAd()}
                            onBlur={() => isMobileApp && showBannerAd()}
                            style={{
                              textAlign: 'center',
                              fontSize: '1.2rem',
                              fontWeight: 'bold',
                              borderColor: errors.extraText ? 'var(--primary)' : 'rgba(255,255,255,0.12)',
                              boxShadow: errors.extraText ? '0 0 15px rgba(255, 77, 148, 0.3)' : 'none'
                            }}
                          />
                        ) : selectedTemplate.id === 'christmas-gifts' ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                            <div style={{
                              padding: '0.85rem 1rem',
                              borderRadius: '14px',
                              background: 'var(--bg-elevated)',
                              border: '1px solid var(--glass-border)'
                            }}>
                              <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-light)', marginBottom: '0.55rem' }}>
                                ✨ ¿No sabes qué escribir? Autocompleta carta y 5 regalos en 1 clic:
                              </div>
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                                {Object.entries(CHRISTMAS_GIFT_PRESETS).map(([k, preset]) => (
                                  <button
                                    key={k}
                                    type="button"
                                    className="category-chip"
                                    style={{ padding: '0.45rem 0.85rem', fontSize: '0.8rem' }}
                                    onClick={() => {
                                      setFormData(prev => ({
                                        ...prev,
                                        message: preset.message,
                                        extraText: preset.gifts.join('|||')
                                      }));
                                      setErrors(prevErr => ({ ...prevErr, message: null, extraText: null }));
                                    }}
                                  >
                                    {preset.label}
                                  </button>
                                ))}
                              </div>
                            </div>
                            {(() => {
                              const currentGifts = (formData.extraText || '').split('|||');
                              const labels = ['🎁 Regalo 1 (Rojo)', '🎁 Regalo 2 (Dorado)', '🎁 Regalo 3 (Verde)', '🎁 Regalo 4 (Azul)', '🎁 Regalo 5 (Violeta)'];
                              return labels.map((lbl, idx) => (
                                <div key={lbl}>
                                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem', color: 'var(--text-muted)' }}>
                                    {lbl}
                                  </label>
                                  <input
                                    type="text"
                                    name={`gift_${idx + 1}`}
                                    value={currentGifts[idx] || ''}
                                    placeholder={CHRISTMAS_GIFT_PRESETS.amor.gifts[idx]}
                                    onChange={(e) => {
                                      const next = Array.from({ length: 5 }, (_, j) => (j === idx ? e.target.value : (currentGifts[j] || '')));
                                      setFormData(prev => ({ ...prev, extraText: next.join('|||') }));
                                    }}
                                    style={{ padding: '0.72rem 0.95rem', fontSize: '0.9rem', borderRadius: '11px' }}
                                  />
                                </div>
                              ));
                            })()}
                          </div>
                        ) : selectedTemplate.id === 'new-year-gala' ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                            <div style={{
                              padding: '0.85rem 1rem',
                              borderRadius: '14px',
                              background: 'var(--bg-elevated)',
                              border: '1px solid var(--glass-border)'
                            }}>
                              <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-light)', marginBottom: '0.55rem' }}>
                                ✨ Autocompletar carta y 3 deseos de Año Nuevo en 1 clic:
                              </div>
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                                {Object.entries(NEW_YEAR_PRESETS).map(([k, preset]) => (
                                  <button
                                    key={k}
                                    type="button"
                                    className="category-chip"
                                    style={{ padding: '0.45rem 0.85rem', fontSize: '0.8rem' }}
                                    onClick={() => {
                                      setFormData(prev => ({
                                        ...prev,
                                        message: preset.message,
                                        extraText: preset.wishes.join('|||')
                                      }));
                                      setErrors(prevErr => ({ ...prevErr, message: null, extraText: null }));
                                    }}
                                  >
                                    {preset.label}
                                  </button>
                                ))}
                              </div>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.65rem' }}>
                              {(() => {
                                const currentWishes = (formData.extraText || '').split('|||');
                                const labels = ['🌟 Deseo 1', '💛 Deseo 2', '✈️ Deseo 3'];
                                return labels.map((lbl, idx) => (
                                  <div key={lbl}>
                                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem', color: 'var(--text-muted)' }}>
                                      {lbl}
                                    </label>
                                    <input
                                      type="text"
                                      name={`wish_${idx + 1}`}
                                      value={currentWishes[idx] || ''}
                                      placeholder={NEW_YEAR_PRESETS.exito.wishes[idx]}
                                      onChange={(e) => {
                                        const next = Array.from({ length: 3 }, (_, j) => (j === idx ? e.target.value : (currentWishes[j] || '')));
                                        setFormData(prev => ({ ...prev, extraText: next.join('|||') }));
                                      }}
                                      style={{ padding: '0.7rem 0.85rem', fontSize: '0.88rem', borderRadius: '11px' }}
                                    />
                                  </div>
                                ));
                              })()}
                            </div>
                          </div>
                        ) : selectedTemplate.id === 'our-year' ? (
                          <select
                            name="extraText"
                            value={formData.extraText || new Date().getFullYear().toString()}
                            onChange={(e) => {
                              setFormData(prev => ({ ...prev, extraText: e.target.value }));
                              if (errors.extraText) setErrors(prevErr => ({ ...prevErr, extraText: null }));
                            }}
                            style={{
                              width: '100%',
                              padding: '0.8rem',
                              borderRadius: '12px',
                              background: 'var(--glass-bg)',
                              color: 'var(--text-light)',
                              border: errors.extraText ? '1px solid var(--primary)' : '1px solid var(--glass-border)',
                              fontSize: '1rem'
                            }}
                          >
                            {Array.from({ length: 11 }, (_, i) => 2020 + i).map(year => (
                              <option key={year} value={year} style={{ background: isDark ? '#1a1a1a' : '#ffffff', color: isDark ? '#ffffff' : '#0f172a' }}>{year}</option>
                            ))}
                          </select>
                        ) : (
                          <textarea
                            name="extraText"
                            rows="3"
                            placeholder={selectedTemplate.id === 'galaxy-gen' ? 'Ej: Amor, Paz, Felicidad, Ternura, Mi Vida, Linda...' : 'Ej: Escribe aquí la frase o nota especial...'}
                            value={formData.extraText}
                            onChange={(e) => {
                              setFormData({ ...formData, extraText: e.target.value });
                              if (errors.extraText) setErrors({ ...errors, extraText: null });
                            }}
                            onFocus={() => isMobileApp && hideBannerAd()}
                            onBlur={() => isMobileApp && showBannerAd()}
                            style={{
                              fontSize: '0.9rem',
                              borderColor: errors.extraText ? 'var(--primary)' : 'rgba(255,255,255,0.12)',
                              boxShadow: errors.extraText ? '0 0 15px rgba(255, 77, 148, 0.3)' : 'none',
                              resize: 'none'
                            }}
                          />
                        )}
                        {errors.extraText && <p style={{ color: 'var(--primary)', fontSize: '0.85rem', marginTop: '0.5rem', fontWeight: '500' }}>{errors.extraText}</p>}
                      </div>
                    )}

                    {selectedTemplate.hasExtra2 && (
                      <div style={{ flex: '1 1 140px' }}>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem' }}>
                          {selectedTemplate.extra2Label || 'Texto 2'}
                        </label>
                        {selectedTemplate.id === 'initials' ? (
                          <input
                            name="extraText2"
                            placeholder="B"
                            maxLength={1}
                            value={formData.extraText2}
                            onChange={(e) => setFormData({ ...formData, extraText2: e.target.value })}
                            onFocus={() => isMobileApp && hideBannerAd()}
                            onBlur={() => isMobileApp && showBannerAd()}
                            style={{ textAlign: 'center', fontSize: '1.2rem', fontWeight: 'bold' }}
                          />
                        ) : (
                          <input
                            name="extraText2"
                            value={formData.extraText2}
                            onChange={(e) => setFormData({ ...formData, extraText2: e.target.value })}
                            onFocus={() => isMobileApp && hideBannerAd()}
                            onBlur={() => isMobileApp && showBannerAd()}
                          />
                        )}
                      </div>
                    )}
                  </div>

                  {selectedTemplate.hasDate && (
                    <div style={{ marginBottom: '1.5rem' }}>
                      <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem' }}>Fecha del Evento</label>
                      <input
                        type="date"
                        name="startDate"
                        value={formData.startDate}
                        onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                        onFocus={() => isMobileApp && hideBannerAd()}
                        onBlur={() => isMobileApp && showBannerAd()}
                        style={{
                          fontSize: '1rem',
                          padding: '0.9rem',
                          colorScheme: 'dark',
                          width: '100%',
                          background: 'rgba(255,255,255,0.05)',
                          border: '1px solid rgba(255,255,255,0.1)',
                          borderRadius: '12px',
                          color: 'white'
                        }}
                      />
                    </div>
                  )}

                  {/* Image Section */}
                  {selectedTemplate.hasImage && (
                    <div style={{
                      padding: isMobileApp ? '1rem' : '1.5rem',
                      background: 'rgba(255, 255, 255, 0.03)',
                      borderRadius: '20px',
                      border: errors.image ? '1px solid var(--primary)' : '1px solid rgba(255, 255, 255, 0.1)',
                      marginBottom: '1rem'
                    }}>
                      {errors.image && (
                        <div style={{ color: 'var(--primary)', fontSize: '0.85rem', marginBottom: '1rem', fontWeight: '500' }}>
                          ⚠️ {errors.image}
                        </div>
                      )}
                      <div
                        onClick={() => setFormData({ ...formData, hasImage: !formData.hasImage })}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          marginBottom: formData.hasImage ? '1.2rem' : '0',
                          padding: '1rem',
                          background: formData.hasImage ? 'rgba(77, 148, 255, 0.15)' : 'rgba(255, 255, 255, 0.05)',
                          borderRadius: '15px',
                          cursor: 'pointer',
                          border: formData.hasImage ? '2px solid #00aaff' : '1px solid rgba(255, 255, 255, 0.1)',
                          transition: 'all 0.3s ease'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
                          <div style={{
                            width: '45px',
                            height: '45px',
                            borderRadius: '12px',
                            background: formData.hasImage ? '#00aaff' : 'rgba(0, 170, 255, 0.2)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}>
                            <Image size={24} color="white" />
                          </div>
                          <div>
                            <p style={{ fontWeight: '800', fontSize: '1.1rem', margin: 0, color: 'var(--text-light)' }}>Foto de Portada</p>
                          </div>
                        </div>
                        <div style={{
                          width: '24px',
                          height: '24px',
                          borderRadius: '50%',
                          border: '2px solid var(--text-light)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          background: formData.hasImage ? 'var(--text-light)' : 'transparent'
                        }}>
                          {formData.hasImage && <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#00aaff' }} />}
                        </div>
                      </div>

                      {formData.hasImage && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                        >
                          <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(min(120px, 100%), 1fr))',
                            gap: '0.8rem',
                            marginBottom: '1.2rem'
                          }}>
                            {[
                              { id: 'url', label: 'Link Web', help: 'Pinterest/Google' },
                              { id: 'upload', label: 'Sube foto', help: 'Desde galería' }
                            ].map(opt => (
                              <button
                                key={opt.id}
                                onClick={() => setFormData(prev => ({ ...prev, imageOption: opt.id }))}
                                style={{
                                  padding: '1rem',
                                  borderRadius: '12px',
                                  border: formData.imageOption === opt.id ? '2px solid #00aaff' : '1px solid rgba(255,255,255,0.1)',
                                  background: formData.imageOption === opt.id ? 'rgba(0, 170, 255, 0.1)' : 'transparent',
                                  cursor: 'pointer',
                                  transition: 'all 0.3s',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  minHeight: '65px'
                                }}
                              >
                                <p style={{ fontWeight: '700', fontSize: '1rem', margin: '0 0 2px 0', color: formData.imageOption === opt.id ? 'var(--text-light)' : 'var(--text-muted)' }}>{opt.label}</p>
                                <p style={{ fontSize: '0.75rem', margin: 0, color: 'var(--text-muted)' }}>{opt.help}</p>
                              </button>
                            ))}
                          </div>
                          <div style={{
                            padding: '0.8rem',
                            background: 'rgba(0, 170, 255, 0.08)',
                            borderRadius: '10px',
                            marginBottom: '1rem',
                            border: '1px solid rgba(0, 170, 255, 0.15)'
                          }}>
                            <p style={{ fontSize: '0.75rem', margin: 0, color: 'var(--text-muted)', lineHeight: '1.4' }}>
                              💡 <strong>Sube foto:</strong> Se comprime para compartir por link. <strong>Link Web:</strong> Usar para mejores resultados.
                            </p>
                          </div>

                          {formData.imageOption === 'url' ? (
                            <>
                              <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>Link de la Imagen</label>
                              <input
                                placeholder="https://ejemplo.com/foto.jpg"
                                value={formData.imageSrc}
                                onFocus={() => isMobileApp && hideBannerAd()}
                                onBlur={() => isMobileApp && showBannerAd()}
                                onChange={(e) => {
                                  setFormData(prev => ({ ...prev, imageSrc: e.target.value, hasImage: true }));
                                  if (errors.image) setErrors(prevErr => ({ ...prevErr, image: null }));
                                }}
                                style={{ fontSize: '0.9rem', padding: '0.9rem' }}
                              />
                            </>
                          ) : (
                            <div style={{
                              padding: '1rem',
                              border: '1px dashed rgba(255,255,255,0.2)',
                              borderRadius: '12px',
                              textAlign: 'center'
                            }}>
                              <p style={{ fontSize: '0.85rem', marginBottom: '1rem', color: 'var(--text-muted)' }}>Selecciona una foto (Máx 2MB sugerido)</p>
                              <input
                                type="file"
                                accept="image/*"
                                id="image-upload"
                                style={{ display: 'none' }}
                                onChange={async (e) => {
                                  const file = e.target.files[0];
                                  if (file) {
                                    const compressed = await compressImage(file);
                                    setFormData({ ...formData, imageFile: file, imageSrc: compressed, hasImage: true });
                                    if (errors.image) setErrors({ ...errors, image: null });
                                  }
                                }}
                              />
                              <label htmlFor="image-upload" className="btn glass" style={{ padding: '0.6rem 1.2rem', fontSize: '0.9rem', width: '100%', justifyContent: 'center' }}>
                                {formData.imageFile ? `📸 ${formData.imageFile.name}` : 'Seleccionar Foto'}
                              </label>
                            </div>
                          )}
                        </motion.div>
                      )}
                    </div>
                  )}

                  {/* Second Image Section (Dual Image) */}
                  {selectedTemplate.hasDualImage && (
                    <div style={{
                      padding: '1.5rem',
                      background: 'rgba(255, 255, 255, 0.03)',
                      borderRadius: '20px',
                      border: errors.image2 ? '1px solid var(--primary)' : '1px solid rgba(255, 255, 255, 0.1)',
                      marginBottom: '1rem'
                    }}>
                      {errors.image2 && (
                        <div style={{ color: 'var(--primary)', fontSize: '0.85rem', marginBottom: '1rem', fontWeight: '500' }}>
                          ⚠️ {errors.image2}
                        </div>
                      )}
                      <div
                        onClick={() => setFormData({ ...formData, hasImage2: !formData.hasImage2 })}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          marginBottom: formData.hasImage2 ? '1.2rem' : '0',
                          padding: '1rem',
                          background: formData.hasImage2 ? 'rgba(77, 148, 255, 0.15)' : 'rgba(255, 255, 255, 0.05)',
                          borderRadius: '15px',
                          cursor: 'pointer',
                          border: formData.hasImage2 ? '2px solid #00aaff' : '1px solid rgba(255, 255, 255, 0.1)',
                          transition: 'all 0.3s ease'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
                          <div style={{
                            width: '45px',
                            height: '45px',
                            borderRadius: '12px',
                            background: formData.hasImage2 ? '#00aaff' : 'rgba(0, 170, 255, 0.2)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}>
                            <Image size={24} color="white" />
                          </div>
                          <div>
                            <p style={{ fontWeight: '800', fontSize: '1.1rem', margin: 0, color: 'var(--text-light)' }}>Foto de Resultado</p>
                          </div>
                        </div>
                        <div style={{
                          width: '24px',
                          height: '24px',
                          borderRadius: '50%',
                          border: '2px solid var(--text-light)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          background: formData.hasImage2 ? 'var(--text-light)' : 'transparent'
                        }}>
                          {formData.hasImage2 && <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#00aaff' }} />}
                        </div>
                      </div>

                      {formData.hasImage2 && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                        >
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.8rem', marginBottom: '1.2rem' }}>
                            {[
                              { id: 'url', label: 'Link Web', help: 'Pinterest/Google' },
                              { id: 'upload', label: 'Sube foto', help: 'Desde galería' }
                            ].map(opt => (
                              <button
                                key={opt.id}
                                onClick={() => setFormData(prev => ({ ...prev, imageOption2: opt.id }))}
                                style={{
                                  padding: '0.8rem',
                                  borderRadius: '12px',
                                  border: formData.imageOption2 === opt.id ? '2px solid #00aaff' : '1px solid rgba(255,255,255,0.1)',
                                  background: formData.imageOption2 === opt.id ? 'rgba(0, 170, 255, 0.1)' : 'transparent',
                                  cursor: 'pointer',
                                  transition: 'all 0.3s'
                                }}
                              >
                                <p style={{ fontWeight: '700', fontSize: '0.9rem', margin: '0 0 2px 0', color: formData.imageOption2 === opt.id ? 'var(--text-light)' : 'var(--text-muted)' }}>{opt.label}</p>
                                <p style={{ fontSize: '0.65rem', margin: 0, color: 'var(--text-muted)' }}>{opt.help}</p>
                              </button>
                            ))}
                          </div>

                          {formData.imageOption2 === 'url' ? (
                            <>
                              <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>Link de la Imagen</label>
                              <input
                                placeholder="https://ejemplo.com/foto.jpg"
                                value={formData.imageSrc2}
                                onFocus={() => isMobileApp && hideBannerAd()}
                                onBlur={() => isMobileApp && showBannerAd()}
                                onChange={(e) => {
                                  setFormData(prev => ({ ...prev, imageSrc2: e.target.value, hasImage2: true }));
                                  if (errors.image2) setErrors(prevErr => ({ ...prevErr, image2: null }));
                                }}
                                style={{ fontSize: '0.9rem', padding: '0.9rem' }}
                              />
                            </>
                          ) : (
                            <div style={{
                              padding: '1rem',
                              border: '1px dashed rgba(255,255,255,0.2)',
                              borderRadius: '12px',
                              textAlign: 'center'
                            }}>
                              <p style={{ fontSize: '0.85rem', marginBottom: '1rem', color: 'var(--text-muted)' }}>Selecciona una foto de resultado (Máx 2MB sugerido)</p>
                              <input
                                type="file"
                                accept="image/*"
                                id="image-upload-2"
                                style={{ display: 'none' }}
                                onChange={async (e) => {
                                  const file = e.target.files[0];
                                  if (file) {
                                    const compressed = await compressImage(file);
                                    setFormData(prev => ({ ...prev, imageFile2: file, imageSrc2: compressed, hasImage2: true }));
                                    if (errors.image2) setErrors(prevErr => ({ ...prevErr, image2: null }));
                                  }
                                }}
                              />
                              <label htmlFor="image-upload-2" className="btn glass" style={{ padding: '0.6rem 1.2rem', fontSize: '0.9rem', width: '100%', justifyContent: 'center' }}>
                                {formData.imageFile2 ? `📸 ${formData.imageFile2.name}` : 'Seleccionar Foto'}
                              </label>
                            </div>
                          )}
                        </motion.div>
                      )}
                    </div>
                  )}

                  {/* Dynamic Items Section */}
                  {selectedTemplate.hasItems && !selectedTemplate.hasDualImage && (
                    <div className="dynamic-content-container">
                      {/* Batch Mosaic Mode (heart-photo, our-year) */}
                      {(selectedTemplate.id === 'heart-photo' || selectedTemplate.id === 'our-year' || selectedTemplate.id === 'christmas' || selectedTemplate.id === 'love-cube') ? (
                        <div style={{
                          padding: '1.5rem',
                          background: 'rgba(255, 255, 255, 0.04)',
                          borderRadius: '24px',
                          border: '1px solid rgba(255, 255, 255, 0.1)',
                          marginBottom: '2rem'
                        }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', marginBottom: '1.5rem' }}>
                            <div style={{ width: 40, height: 40, background: '#ff4d94', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <Camera color="white" size={24} />
                            </div>
                            <div>
                              <h3 style={{ margin: 0, fontSize: '1.1rem' }}>
                                {selectedTemplate.id === 'our-year' ? 'Resumen Anual (12 Meses)' :
                                  selectedTemplate.id === 'christmas' ? 'Árbol Mágico (16 Fotos)' :
                                    selectedTemplate.id === 'love-cube' ? 'Cubo 3D (6 Fotos)' :
                                      'Mosaico de Fotos (Min. 5)'}
                              </h3>
                              <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                {selectedTemplate.id === 'our-year' ? 'Selecciona una foto para cada mes del año' :
                                  selectedTemplate.id === 'christmas' ? 'Selecciona 16 fotos para formar tu árbol' :
                                    selectedTemplate.id === 'love-cube' ? 'Selecciona 6 fotos para las caras del cubo' :
                                      'Sube tus fotos favoritas (Mínimo 5 para mejores resultados)'}
                              </p>
                            </div>
                          </div>


                          <div style={{ marginBottom: '1.5rem' }}>
                            <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Link de Carpeta Drive (Púbica)</label>
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                              <input
                                placeholder="https://drive.google.com/drive/folders/..."
                                value={formData.driveFolderUrl}
                                onChange={(e) => {
                                  setFormData(prev => ({ ...prev, driveFolderUrl: e.target.value }));
                                  if (driveSynced) setDriveSynced(false);
                                }}
                                onFocus={() => isMobileApp && hideBannerAd()}
                                onBlur={() => isMobileApp && showBannerAd()}
                                style={{ fontSize: '0.9rem', padding: '0.9rem', flex: 1 }}
                              />
                              <button
                                onClick={fetchDrivePhotos}
                                disabled={isFetchingDrive || !formData.driveFolderUrl}
                                className="btn glass"
                                style={{ padding: '0 1.2rem', background: 'rgba(57, 255, 20, 0.15)', border: '1px solid rgba(57, 255, 20, 0.3)' }}
                              >
                                {isFetchingDrive ? '⌛' : '✨ Sync'}
                              </button>
                            </div>
                            {errors.drive && <p style={{ fontSize: '0.7rem', color: '#ff4d94', marginTop: '5px' }}>{errors.drive}</p>}
                            <p style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: '5px' }}>
                              💡 Esto extraerá las primeras {selectedTemplate.itemsCount} fotos de tu carpeta de Drive automáticamente.
                            </p>
                          </div>

                          <div style={{
                            border: '2px dashed rgba(255, 255, 255, 0.1)',
                            borderRadius: '20px',
                            padding: '1.5rem',
                            textAlign: 'center',
                            background: 'rgba(255, 255, 255, 0.02)'
                          }}>
                            <input
                              type="file"
                              multiple
                              accept="image/*"
                              id="batch-upload"
                              style={{ display: 'none' }}
                              onChange={async (e) => {
                                const files = Array.from(e.target.files);
                                if (files.length > 0) {
                                  console.log(`[BATCH UPLOAD 📸] Starting upload of ${files.length} files`);
                                  setIsCompressingBatch(true);
                                  const newItems = [];
                                  // Process max allowed
                                  const filesToProcess = files.slice(0, selectedTemplate.itemsCount);
                                  for (const file of filesToProcess) {
                                    const compressed = await compressImage(file, filesToProcess.length);
                                    if (compressed) {
                                      newItems.push({ id: Date.now() + Math.random(), type: 'image', content: compressed });
                                    }
                                  }
                                  setFormData(prev => ({ ...prev, items: newItems }));
                                  setIsCompressingBatch(false);
                                  e.target.value = '';
                                }
                              }}
                            />
                            <label htmlFor="batch-upload" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', opacity: isCompressingBatch ? 0.7 : 1 }}>
                              {isCompressingBatch ? '⌛ Procesando...' : `📸 Seleccionar Fotos [${formData.items.length || '0'}/${selectedTemplate.itemsCount}]`}
                            </label>
                            <p style={{ fontSize: '0.7rem', marginTop: '0.8rem', color: 'var(--text-muted)', lineHeight: '1.3' }}>
                              {selectedTemplate.id === 'our-year'
                                ? 'Selecciona 12 fotos (una para cada mes). Se repetirán si subes menos.'
                                : selectedTemplate.id === 'christmas'
                                  ? 'Selecciona 16 fotos para tu árbol (incluye tallo). Se repetirán si subes menos.'
                                  : selectedTemplate.id === 'love-cube'
                                    ? 'Selecciona 6 fotos para cubrir todas las caras del cubo.'
                                    : 'Selecciona de 5 a 25 fotos de tu galería. Se repetirán automáticamente para llenar el corazón.'
                              }
                            </p>
                          </div>

                          {formData.items.length > 0 && (
                            <div style={{
                              display: 'grid',
                              gridTemplateColumns: 'repeat(5, 1fr)',
                              gap: '6px',
                              marginTop: '1.5rem',
                              maxHeight: '180px',
                              overflowY: 'auto',
                              padding: '10px',
                              background: 'rgba(0,0,0,0.2)',
                              borderRadius: '12px'
                            }}>
                              {formData.items.map((it, idx) => (
                                <div key={idx} style={{ aspectRatio: '1/1', background: '#222', borderRadius: '6px', overflow: 'hidden', position: 'relative', border: '1px solid rgba(255,255,255,0.05)' }}>
                                  <img src={it.content} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                  <div style={{ position: 'absolute', top: 2, left: 2, background: 'rgba(0,0,0,0.6)', color: 'white', fontSize: '9px', width: '16px', height: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '4px', fontWeight: 'bold' }}>
                                    {idx + 1}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ) : (
                        <>
                          <div className="dynamic-section-group text-accent">
                            <div className={`action-row-card ${expandedSections.text ? 'expanded' : ''}`} onClick={() => {
                              setExpandedSections(prev => ({ ...prev, text: !prev.text }));
                            }}>
                              <div className="flex items-center gap-4">
                                <div className="action-row-icon text-accent">
                                  <BookOpen size={20} />
                                </div>
                                <div className="action-row-body">
                                  <span className="action-row-text">+ Agregar Párrafo</span>
                                  <small className="action-row-hint">Añade un texto o dedicatoria</small>
                                </div>
                              </div>
                              <div className="card-radio-decoration">
                                {expandedSections.text && <div className="inner-dot"></div>}
                              </div>
                            </div>

                            <AnimatePresence>
                              {expandedSections.text && (
                                <motion.div
                                  initial={{ opacity: 0, height: 0 }}
                                  animate={{ opacity: 1, height: 'auto' }}
                                  exit={{ opacity: 0, height: 0 }}
                                  className="section-items-expandable"
                                >
                                  <div className="section-actions-bar">
                                    {formData.items.length < BASE_DYNAMIC_LIMIT + extraSlots ? (
                                      <button className="btn-add-inline text-accent" onClick={(e) => {
                                        e.stopPropagation();
                                        const newItem = { id: Date.now(), type: 'text', content: '' };
                                        setFormData(prev => ({ ...prev, items: [...prev.items, newItem] }));
                                      }}>
                                        + Nuevo Párrafo
                                      </button>
                                    ) : (
                                      <button
                                        className="btn-add-inline text-accent"
                                        style={{ borderStyle: 'dashed', background: 'rgba(255,255,255,0.03)' }}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          showRewardedAd(() => {
                                            setExtraSlots(prev => prev + 1);
                                          });
                                        }}
                                      >
                                        📺 Desbloquear +1
                                      </button>
                                    )}
                                  </div>

                                  <div className="dynamic-items-display-list">
                                    {formData.items.filter(it => it.type === 'text').map((item, idx) => {
                                      const realIndex = formData.items.findIndex(it => it.id === item.id);
                                      return (
                                        <motion.div
                                          key={item.id}
                                          initial={{ opacity: 0, y: 10 }}
                                          animate={{ opacity: 1, y: 0 }}
                                          className="dynamic-item-entry"
                                        >
                                          <div className="item-entry-header">
                                            <span className="item-entry-label">Párrafo {idx + 1}</span>
                                            <button
                                              className="item-entry-remove"
                                              onClick={() => {
                                                const newItems = [...formData.items];
                                                newItems.splice(realIndex, 1);
                                                setFormData({ ...formData, items: newItems });
                                              }}
                                            >
                                              <Minus size={14} /> Quitar
                                            </button>
                                          </div>
                                          <textarea
                                            className="item-text-input"
                                            placeholder="Escribe el mensaje..."
                                            value={item.content}
                                            rows={3}
                                            onFocus={() => isMobileApp && hideBannerAd()}
                                            onBlur={() => isMobileApp && showBannerAd()}
                                            onChange={(e) => {
                                              const newItems = [...formData.items];
                                              newItems[realIndex].content = e.target.value;
                                              setFormData({ ...formData, items: newItems });
                                            }}
                                          />
                                        </motion.div>
                                      );
                                    })}
                                    {formData.items.filter(it => it.type === 'text').length === 0 && (
                                      <div className="empty-section-tip">Aún no hay párrafos. Haz clic en "Nuevo Párrafo".</div>
                                    )}
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>

                          {/* Section 2: Photos */}
                          <div className="dynamic-section-group image-accent" style={{ marginTop: '1rem' }}>
                            <div className={`action-row-card ${expandedSections.image ? 'expanded' : ''}`} onClick={() => {
                              setExpandedSections(prev => ({ ...prev, image: !prev.image }));
                            }}>
                              <div className="flex items-center gap-4">
                                <div className="action-row-icon image-accent">
                                  <Camera size={20} />
                                </div>
                                <div className="action-row-body">
                                  <span className="action-row-text">+ Agregar Fotografía</span>
                                  <small className="action-row-hint">Sube una imagen especial</small>
                                </div>
                              </div>
                              <div className="card-radio-decoration">
                                {expandedSections.image && <div className="inner-dot"></div>}
                              </div>
                            </div>

                            <AnimatePresence>
                              {expandedSections.image && (
                                <motion.div
                                  initial={{ opacity: 0, height: 0 }}
                                  animate={{ opacity: 1, height: 'auto' }}
                                  exit={{ opacity: 0, height: 0 }}
                                  className="section-items-expandable"
                                >
                                  <div className="section-actions-bar">
                                    {formData.items.length < BASE_DYNAMIC_LIMIT + extraSlots ? (
                                      <button className="btn-add-inline image-accent" onClick={(e) => {
                                        e.stopPropagation();
                                        const newItem = { id: Date.now(), type: 'image', content: '', option: 'url' };
                                        setFormData({ ...formData, items: [...formData.items, newItem] });
                                      }}>
                                        + Nueva Foto
                                      </button>
                                    ) : (
                                      <button
                                        className="btn-add-inline image-accent"
                                        style={{ borderStyle: 'dashed', background: 'rgba(255,255,255,0.03)' }}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          showRewardedAd(() => {
                                            setExtraSlots(prev => prev + 1);
                                          });
                                        }}
                                      >
                                        📺 Desbloquear +1
                                      </button>
                                    )}
                                  </div>

                                  <div className="dynamic-items-display-list">
                                    {formData.items.filter(it => it.type === 'image').map((item, idx) => {
                                      const realIndex = formData.items.findIndex(it => it.id === item.id);
                                      return (
                                        <motion.div
                                          key={item.id}
                                          initial={{ opacity: 0, y: 10 }}
                                          animate={{ opacity: 1, y: 0 }}
                                          style={{
                                            padding: '1.5rem',
                                            background: 'rgba(255, 255, 255, 0.03)',
                                            borderRadius: '20px',
                                            border: '1px solid rgba(255, 255, 255, 0.1)',
                                            marginBottom: '1.5rem',
                                            position: 'relative'
                                          }}
                                        >
                                          <div style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                            marginBottom: '1.2rem',
                                            padding: '0.8rem 1rem',
                                            background: 'rgba(77, 148, 255, 0.1)',
                                            borderRadius: '15px'
                                          }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
                                              <div style={{
                                                width: '35px',
                                                height: '35px',
                                                borderRadius: '10px',
                                                background: '#00aaff',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center'
                                              }}>
                                                <Camera size={18} color="white" />
                                              </div>
                                              <span style={{ fontWeight: '800', fontSize: '1rem', color: 'var(--text-light)' }}>Foto {idx + 1}</span>
                                            </div>
                                            <button
                                              onClick={() => {
                                                const newItems = [...formData.items];
                                                newItems.splice(realIndex, 1);
                                                setFormData({ ...formData, items: newItems });
                                              }}
                                              style={{
                                                background: 'rgba(255, 0, 0, 0.1)',
                                                border: 'none',
                                                color: '#ff4d4d',
                                                padding: '4px 10px',
                                                borderRadius: '8px',
                                                fontSize: '0.75rem',
                                                fontWeight: '700',
                                                cursor: 'pointer'
                                              }}
                                            >
                                              <Minus size={12} /> Quitar
                                            </button>
                                          </div>

                                          <div style={{
                                            display: 'grid',
                                            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                                            gap: '0.8rem',
                                            marginBottom: '1rem'
                                          }}>
                                            {[
                                              { id: 'url', label: 'Link Web', help: 'Pinterest/Google' },
                                              { id: 'upload', label: 'Sube foto', help: 'Desde galería' }
                                            ].map(opt => (
                                              <button
                                                key={opt.id}
                                                onClick={() => {
                                                  const newItems = [...formData.items];
                                                  newItems[realIndex].option = opt.id;
                                                  setFormData({ ...formData, items: newItems });
                                                }}
                                                style={{
                                                  padding: '0.8rem',
                                                  borderRadius: '12px',
                                                  border: item.option === opt.id || (!item.option && opt.id === 'url') ? '2px solid #00aaff' : '1px solid rgba(255,255,255,0.1)',
                                                  background: item.option === opt.id || (!item.option && opt.id === 'url') ? 'rgba(0, 170, 255, 0.1)' : 'transparent',
                                                  cursor: 'pointer',
                                                  transition: 'all 0.3s',
                                                  display: 'flex',
                                                  flexDirection: 'column',
                                                  alignItems: 'center',
                                                  justifyContent: 'center',
                                                  minHeight: '60px'
                                                }}
                                              >
                                                <p style={{ fontWeight: '700', fontSize: '0.9rem', margin: '0 0 2px 0', color: item.option === opt.id || (!item.option && opt.id === 'url') ? 'var(--text-light)' : 'var(--text-muted)' }}>{opt.label}</p>
                                                <p style={{ fontSize: '0.7rem', margin: 0, color: 'var(--text-muted)' }}>{opt.help}</p>
                                              </button>
                                            ))}
                                          </div>

                                          {(!item.option || item.option === 'url') ? (
                                            <input
                                              placeholder="Pega link de la foto aquí..."
                                              value={item.content}
                                              onFocus={() => isMobileApp && hideBannerAd()}
                                              onBlur={() => isMobileApp && showBannerAd()}
                                              onChange={(e) => {
                                                const newItems = [...formData.items];
                                                newItems[realIndex].content = e.target.value;
                                                setFormData({ ...formData, items: newItems });
                                              }}
                                              style={{ fontSize: '0.85rem', padding: '0.8rem' }}
                                            />
                                          ) : (
                                            <div style={{
                                              padding: '1rem',
                                              border: '1px dashed rgba(255,255,255,0.2)',
                                              borderRadius: '12px',
                                              textAlign: 'center'
                                            }}>
                                              {item.content ? (
                                                <div style={{ position: 'relative', width: '80px', height: '80px', margin: '0 auto' }}>
                                                  <img src={item.content} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '8px' }} />
                                                  <button
                                                    onClick={() => {
                                                      const input = document.createElement('input');
                                                      input.type = 'file';
                                                      input.accept = 'image/*';
                                                      input.onchange = async (e) => {
                                                        const file = e.target.files[0];
                                                        if (file) {
                                                          setIsGenerating(true);
                                                          const compressed = await compressImage(file);
                                                          const newItems = [...formData.items];
                                                          newItems[realIndex].content = compressed;
                                                          setFormData({ ...formData, items: newItems });
                                                          setIsGenerating(false);
                                                        }
                                                      };
                                                      input.click();
                                                    }}
                                                    style={{ position: 'absolute', bottom: -5, right: -5, background: '#00aaff', border: 'none', borderRadius: '50%', width: '24px', height: '24px', color: 'white' }}
                                                  >✎</button>
                                                </div>
                                              ) : (
                                                <button
                                                  onClick={() => {
                                                    const input = document.createElement('input');
                                                    input.type = 'file';
                                                    input.accept = 'image/*';
                                                    input.onchange = async (e) => {
                                                      const file = e.target.files[0];
                                                      if (file) {
                                                        setIsGenerating(true);
                                                        const compressed = await compressImage(file);
                                                        const newItems = [...formData.items];
                                                        newItems[realIndex].content = compressed;
                                                        setFormData({ ...formData, items: newItems });
                                                        setIsGenerating(false);
                                                      }
                                                    };
                                                    input.click();
                                                  }}
                                                  className="btn glass"
                                                  style={{ padding: '0.6rem 1.2rem', fontSize: '0.85rem', width: '100%', justifyContent: 'center' }}
                                                >
                                                  <Camera size={18} /> Seleccionar Foto
                                                </button>
                                              )}
                                            </div>
                                          )}
                                        </motion.div>
                                      );
                                    })}
                                    {formData.items.filter(it => it.type === 'image').length === 0 && (
                                      <div className="empty-section-tip">Aún no hay fotos. Haz clic en "Nueva Foto".</div>
                                    )}
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  {/* Audio Selection Section */}
                  <div id="audio-section" style={{
                    padding: '1.5rem',
                    background: 'rgba(255, 255, 255, 0.03)',
                    borderRadius: '20px',
                    border: '1px solid rgba(255, 255, 255, 0.1)'
                  }}>
                    {(errors.audio || errors.youtube) && (
                      <div style={{
                        color: '#ff4d94',
                        fontSize: '0.9rem',
                        marginBottom: '1rem',
                        fontWeight: '800',
                        padding: '0.8rem',
                        background: 'rgba(255, 77, 148, 0.1)',
                        borderRadius: '10px',
                        border: '1px solid rgba(255, 77, 148, 0.3)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem'
                      }}>
                        <Music size={16} /> {errors.audio || errors.youtube}
                      </div>
                    )}

                    <div
                      onClick={() => setFormData(prev => ({ ...prev, hasAudio: !prev.hasAudio }))}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginBottom: '1.2rem',
                        padding: '1rem',
                        background: formData.hasAudio ? 'rgba(255, 77, 148, 0.15)' : 'rgba(255, 255, 255, 0.05)',
                        borderRadius: '15px',
                        cursor: 'pointer',
                        border: formData.hasAudio ? '2px solid var(--primary)' : '1px solid rgba(255, 255, 255, 0.1)',
                        transition: 'all 0.3s ease'
                      }}
                      className="audio-toggle-card"
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
                        <div style={{
                          width: '45px',
                          height: '45px',
                          borderRadius: '12px',
                          background: formData.hasAudio ? 'var(--primary)' : 'rgba(255, 0, 255, 0.2)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          transition: 'all 0.3s'
                        }}>
                          <Music size={24} color="white" />
                        </div>
                        <div>
                          <p style={{ fontWeight: '800', fontSize: '1.1rem', margin: 0, color: 'var(--text-light)' }}>Música Mágica</p>
                          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0 }}>{formData.hasAudio ? 'Música activada ✨' : 'Click para añadir música'}</p>
                        </div>
                      </div>
                      <div style={{
                        width: '24px',
                        height: '24px',
                        borderRadius: '50%',
                        border: '2px solid var(--text-light)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: formData.hasAudio ? 'var(--text-light)' : 'transparent'
                      }}>
                        {formData.hasAudio && <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: 'var(--primary)' }} />}
                      </div>
                    </div>

                    {formData.hasAudio && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        style={{ overflow: 'hidden' }}
                      >
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.8rem', marginBottom: '1.2rem' }}>
                          {[
                            { id: 'youtube', label: 'YouTube', help: 'Video' },
                            { id: 'upload', label: 'Subir audio', help: 'Solo HTML' }
                          ].map(opt => (
                            <button
                              key={opt.id}
                              onClick={() => setFormData(prev => ({ ...prev, audioOption: opt.id }))}
                              style={{
                                padding: '0.8rem',
                                borderRadius: '12px',
                                border: formData.audioOption === opt.id ? '2px solid var(--primary)' : '1px solid rgba(255,255,255,0.1)',
                                background: formData.audioOption === opt.id ? 'rgba(255, 77, 148, 0.1)' : 'transparent',
                                cursor: 'pointer',
                                transition: 'all 0.3s'
                              }}
                            >
                              <p style={{ fontWeight: '700', fontSize: '0.9rem', margin: '0 0 2px 0', color: formData.audioOption === opt.id ? 'var(--text-light)' : 'var(--text-muted)' }}>{opt.label}</p>
                              <p style={{ fontSize: '0.65rem', margin: 0, color: 'var(--text-muted)' }}>{opt.help}</p>
                            </button>
                          ))}
                        </div>

                        {formData.audioOption === 'upload' && (
                          <div style={{
                            padding: '1rem',
                            border: '1px dashed rgba(255,255,255,0.2)',
                            borderRadius: '12px',
                            textAlign: 'center'
                          }}>
                            <p style={{ fontSize: '0.85rem', marginBottom: '1rem', color: 'var(--text-muted)' }}>Sube tu archivo .mp3 o .m4a (Máx 5MB)</p>
                            <input
                              type="file"
                              accept="audio/mp3,audio/mpeg,audio/x-m4a,audio/m4a"
                              id="audio-upload"
                              style={{ display: 'none' }}
                              onChange={(e) => {
                                const file = e.target.files[0];
                                if (file) {
                                  const reader = new FileReader();
                                  reader.onload = (event) => {
                                    setFormData(prev => ({ ...prev, audioFile: file, audioSrc: event.target.result }));
                                    if (errors.audio) setErrors(prevErr => ({ ...prevErr, audio: null }));
                                  };
                                  reader.readAsDataURL(file);
                                }
                              }}
                            />
                            <label htmlFor="audio-upload" className="btn glass" style={{ padding: '0.6rem 1.2rem', fontSize: '0.9rem', width: '100%', justifyContent: 'center' }}>
                              {formData.audioFile ? `🎶 ${formData.audioFile.name}` : 'Seleccionar Archivo'}
                            </label>
                          </div>
                        )}

                        {formData.audioOption === 'youtube' && (
                          <input
                            name="youtube"
                            placeholder="Link de YouTube (ej. https://youtube.com/...)"
                            value={formData.youtubeUrl}
                            onFocus={() => isMobileApp && hideBannerAd()}
                            onBlur={() => isMobileApp && showBannerAd()}
                            onChange={(e) => setFormData(prev => ({ ...prev, youtubeUrl: e.target.value }))}
                            style={{ fontSize: '0.9rem', padding: '0.9rem' }}
                          />
                        )}

                      </motion.div>
                    )}
                  </div>

                  {/* Tarjeta Futbolista ⚽ Section */}
                  {selectedTemplate?.id === 'soccer-card' && (
                    <div style={{
                      padding: '1.5rem',
                      background: 'rgba(255, 215, 0, 0.05)',
                      borderRadius: '20px',
                      border: '2px solid rgba(255, 215, 0, 0.2)',
                      marginTop: '1.5rem',
                      marginBottom: '1rem'
                    }}>
                      <h3 style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        fontSize: '1.2rem',
                        color: '#FFD700',
                        marginBottom: '1rem'
                      }}>
                        ⚽ Datos del Jugador
                      </h3>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                        <div>
                          <label style={{ color: 'var(--text-muted)', fontSize: '0.8rem', display: 'block', marginBottom: '0.4rem' }}>Rating (0-99)</label>
                          <input
                            className="input"
                            type="number"
                            placeholder="82"
                            value={formData.soccer_rating}
                            onChange={(e) => setFormData({ ...formData, soccer_rating: e.target.value })}
                          />
                        </div>
                        <div>
                          <label style={{ color: 'var(--text-muted)', fontSize: '0.8rem', display: 'block', marginBottom: '0.4rem' }}>Posición</label>
                          <input
                            className="input"
                            placeholder="ST"
                            value={formData.soccer_pos}
                            onChange={(e) => setFormData(prev => ({ ...prev, soccer_pos: e.target.value }))}
                          />
                        </div>
                      </div>

                      <div style={{ marginBottom: '1rem' }}>
                        <label style={{ color: 'var(--text-muted)', fontSize: '0.8rem', display: 'block', marginBottom: '0.4rem' }}>Nombre del Jugador</label>
                        <input
                          className="input"
                          placeholder="Messi"
                          value={formData.soccer_name}
                          onChange={(e) => setFormData({ ...formData, soccer_name: e.target.value })}
                        />
                      </div>

                      <div style={{ marginBottom: '1.2rem' }}>
                        <label style={{ color: 'var(--text-muted)', fontSize: '0.8rem', display: 'block', marginBottom: '0.6rem' }}>Bandera del País</label>
                        <div style={{ position: 'relative' }}>
                          <input
                            type="text"
                            className="input"
                            placeholder="🔍 Buscar país..."
                            value={searchTermFlag || ''}
                            onChange={(e) => setSearchTermFlag(e.target.value)}
                            onFocus={() => {
                              setFlagPickerOpen(true);
                              isMobileApp && hideBannerAd();
                            }}
                            onBlur={() => {
                              setTimeout(() => setFlagPickerOpen(false), 200)
                              isMobileApp && showBannerAd();
                            }}
                          />
                          <div style={{ position: 'absolute', top: '10px', right: '15px', height: '32px', display: 'flex', alignItems: 'center' }}>
                            <span className={`fi fi-${formData.soccer_flag}`} style={{ width: '28px', height: '20px', borderRadius: '3px', boxShadow: '0 2px 4px rgba(0,0,0,0.3)' }}></span>
                          </div>

                          {flagPickerOpen && (
                            <div style={{
                              position: 'absolute', top: '100%', left: 0, width: '100%', maxHeight: '200px',
                              overflowY: 'auto', background: isDark ? '#1a1a1a' : '#ffffff', border: '1px solid var(--glass-border)',
                              borderRadius: '12px', zIndex: 1000, marginTop: '5px', boxShadow: '0 10px 25px rgba(0,0,0,0.25)'
                            }}>
                              {[
                                { n: 'Argentina', c: 'ar' }, { n: 'México', c: 'mx' }, { n: 'España', c: 'es' },
                                { n: 'Colombia', c: 'co' }, { n: 'Chile', c: 'cl' }, { n: 'Perú', c: 'pe' },
                                { n: 'Ecuador', c: 'ec' }, { n: 'Uruguay', c: 'uy' }, { n: 'Brasil', c: 'br' },
                                { n: 'Estados Unidos', c: 'us' }, { n: 'Francia', c: 'fr' }, { n: 'Portugal', c: 'pt' },
                                { n: 'Alemania', c: 'de' }, { n: 'Italia', c: 'it' }, { n: 'Inglaterra', c: 'gb-eng' },
                                { n: 'Venezuela', c: 've' }, { n: 'Bolivia', c: 'bo' }, { n: 'Paraguay', c: 'py' },
                                { n: 'Costa Rica', c: 'cr' }, { n: 'Panamá', c: 'pa' }, { n: 'Guatemala', c: 'gt' },
                                { n: 'Honduras', c: 'hn' }, { n: 'El Salvador', c: 'sv' }, { n: 'Nicaragua', c: 'ni' },
                                { n: 'Rep. Dominicana', c: 'do' }, { n: 'Puerto Rico', c: 'pr' }, { n: 'Canadá', c: 'ca' },
                                { n: 'Marruecos', c: 'ma' }, { n: 'Japón', c: 'jp' }, { n: 'Corea del Sur', c: 'kr' }
                              ].filter(c => c.n.toLowerCase().includes((searchTermFlag || '').toLowerCase()))
                                .map(country => (
                                  <div
                                    key={country.n}
                                    onMouseDown={() => {
                                      setFormData({ ...formData, soccer_flag: country.c });
                                      setSearchTermFlag(country.n);
                                      setFlagPickerOpen(false);
                                    }}
                                    style={{ padding: '10px 15px', display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', borderBottom: '1px solid var(--glass-border)', background: formData.soccer_flag === country.c ? 'rgba(255,215,0,0.12)' : 'transparent' }}
                                  >
                                    <span className={`fi fi-${country.c}`} style={{ width: '24px', height: '18px', borderRadius: '2px' }}></span>
                                    <span style={{ color: 'var(--text-light)' }}>{country.n}</span>
                                  </div>
                                ))}
                            </div>
                          )}
                        </div>
                      </div>

                      <div style={{ marginBottom: '1rem' }}>
                        <label style={{ color: 'var(--text-muted)', fontSize: '0.8rem', display: 'block', marginBottom: '0.4rem' }}>Club / Info adicional</label>
                        <input
                          className="input"
                          placeholder="Inter de Miami"
                          value={formData.soccer_info}
                          onFocus={() => isMobileApp && hideBannerAd()}
                          onBlur={() => isMobileApp && showBannerAd()}
                          onChange={(e) => setFormData({ ...formData, soccer_info: e.target.value })}
                        />
                      </div>

                      <h4 style={{ color: 'var(--text-light)', fontSize: '1rem', marginBottom: '1rem', borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.5rem' }}>Estadísticas</h4>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.2rem' }}>
                        {['pac', 'sho', 'pas', 'dri', 'def', 'phy'].map(id => (
                          <div key={id}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.3rem' }}>
                              <label style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{id.toUpperCase()}</label>
                              <span style={{ color: isDark ? '#FFD700' : '#b45309', fontWeight: 'bold', fontSize: '0.8rem' }}>{formData[`soccer_${id}`]}</span>
                            </div>
                            <input
                              type="range"
                              min="0"
                              max="99"
                              value={formData[`soccer_${id}`]}
                              onChange={(e) => setFormData({ ...formData, [`soccer_${id}`]: e.target.value })}
                              style={{ width: '100%', accentColor: '#FFD700' }}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Vitaminas Amor Section */}
                  {selectedTemplate?.id === 'vitamins' && (
                    <div style={{
                      padding: '1.5rem',
                      background: 'rgba(255, 107, 157, 0.1)',
                      borderRadius: '20px',
                      border: '2px solid rgba(255, 107, 157, 0.3)',
                      marginTop: '1.5rem',
                      position: 'relative'
                    }}>
                      <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '1rem',
                        marginBottom: vitaminsExpanded ? '1.5rem' : '0'
                      }}>
                        <div>
                          <h3 style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                            fontSize: '1.2rem',
                            color: '#ff6b9d',
                            margin: 0
                          }}>
                            💊 Vitaminas del Amor
                          </h3>
                        </div>

                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <button
                            onClick={() => {
                              setFormData({
                                ...formData,
                                vitamina_a_text: 'Abrazos',
                                vitamina_a_msg: 'Los más cálidos 🤗',
                                vitamina_a_emoji: '🤗',
                                vitamina_b_text: 'Besos',
                                vitamina_b_msg: 'Dulces y tiernos 😘',
                                vitamina_b_emoji: '😘',
                                vitamina_c_text: 'Caricias',
                                vitamina_c_msg: 'Suaves toda la noche 💕',
                                vitamina_c_emoji: '💕',
                                vitamina_d_text: 'Delicioso',
                                vitamina_d_msg: 'Las veces que tu quieras 😏💘',
                                vitamina_d_emoji: '🔥😈'
                              });
                              setVitaminsExpanded(true);
                            }}
                            className="glass"
                            style={{
                              padding: '0.5rem 1rem',
                              fontSize: '0.8rem',
                              borderRadius: '10px',
                              background: 'var(--glass-bg)',
                              color: 'var(--text-light)',
                              border: '1px solid var(--glass-border)',
                              cursor: 'pointer'
                            }}
                          >
                            🪄 Auto-llenar
                          </button>

                          <button
                            onClick={() => setVitaminsExpanded(!vitaminsExpanded)}
                            className="glass"
                            style={{
                              padding: '0.5rem 1rem',
                              fontSize: '0.8rem',
                              borderRadius: '10px',
                              background: vitaminsExpanded ? 'var(--primary)' : 'var(--glass-bg)',
                              color: vitaminsExpanded ? 'white' : 'var(--text-light)',
                              border: '1px solid var(--glass-border)',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.4rem'
                            }}
                          >
                            {vitaminsExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                            {vitaminsExpanded ? 'Ocultar' : 'Personalizar'}
                          </button>
                        </div>
                      </div>

                      <AnimatePresence>
                        {vitaminsExpanded && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.3 }}
                            style={{ overflow: 'hidden' }}
                          >
                            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.5rem', marginTop: '0.5rem' }}>
                              Define el significado y mensaje para cada vitamina (A, B, C, D)
                            </p>

                            {/* Vitamina A */}
                            <div style={{ marginBottom: '1.2rem', padding: '1rem', background: 'rgba(255, 215, 0, 0.1)', borderRadius: '12px', border: '1px solid rgba(255, 215, 0, 0.3)' }}>
                              <h4 style={{ color: '#FFD700', fontSize: '1rem', marginBottom: '0.8rem', fontWeight: '700' }}>🟡 Vitamina A</h4>
                              <input
                                className="input"
                                placeholder="Significado (Ej: Abrazos)"
                                value={formData.vitamina_a_text}
                                onFocus={() => isMobileApp && hideBannerAd()}
                                onBlur={() => isMobileApp && showBannerAd()}
                                onChange={(e) => setFormData({ ...formData, vitamina_a_text: e.target.value })}
                                style={{ marginBottom: '0.8rem' }}
                              />
                              <input
                                className="input"
                                placeholder="Mensaje (Ej: Los más cálidos 🤗)"
                                value={formData.vitamina_a_msg}
                                onFocus={() => isMobileApp && hideBannerAd()}
                                onBlur={() => isMobileApp && showBannerAd()}
                                onChange={(e) => setFormData({ ...formData, vitamina_a_msg: e.target.value })}
                                style={{ marginBottom: '0.8rem' }}
                              />
                              <input
                                className="input"
                                placeholder="Emoji (Ej: 🤗)"
                                value={formData.vitamina_a_emoji}
                                onFocus={() => isMobileApp && hideBannerAd()}
                                onBlur={() => isMobileApp && showBannerAd()}
                                onChange={(e) => setFormData({ ...formData, vitamina_a_emoji: e.target.value })}
                                maxLength={4}
                                style={{ marginBottom: '0.8rem' }}
                              />

                              {/* Photo Options for Vitamina A */}
                              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.6rem', marginBottom: '0.8rem' }}>
                                {[
                                  { id: 'url', label: 'Link Web', help: 'Imagen online' },
                                  { id: 'upload', label: 'Sube foto', help: 'De galería' }
                                ].map(opt => (
                                  <button
                                    key={opt.id}
                                    onClick={() => setFormData({ ...formData, vitamina_a_opt: opt.id })}
                                    style={{
                                      padding: '0.5rem',
                                      borderRadius: '10px',
                                      border: formData.vitamina_a_opt === opt.id ? '2px solid #FFD700' : '1px solid var(--glass-border)',
                                      background: formData.vitamina_a_opt === opt.id ? 'rgba(255, 215, 0, 0.1)' : 'transparent',
                                      cursor: 'pointer',
                                      transition: 'all 0.3s'
                                    }}
                                  >
                                    <p style={{ fontWeight: '700', fontSize: '0.75rem', margin: '0 0 1px 0', color: formData.vitamina_a_opt === opt.id ? 'var(--text-light)' : 'var(--text-muted)' }}>{opt.label}</p>
                                    <p style={{ fontSize: '0.55rem', margin: 0, color: 'var(--text-muted)' }}>{opt.help}</p>
                                  </button>
                                ))}
                              </div>

                              {formData.vitamina_a_opt === 'url' ? (
                                <input
                                  className="input"
                                  placeholder="https://ejemplo.com/foto.jpg"
                                  value={formData.vitamina_a_img}
                                  onFocus={() => isMobileApp && hideBannerAd()}
                                  onBlur={() => isMobileApp && showBannerAd()}
                                  onChange={(e) => setFormData({ ...formData, vitamina_a_img: e.target.value })}
                                  style={{ marginBottom: '0.8rem', fontSize: '0.85rem' }}
                                />
                              ) : (
                                <div style={{ marginBottom: '0.8rem' }}>
                                  {formData.vitamina_a_img && formData.vitamina_a_img.startsWith('data:') ? (
                                    <div style={{ position: 'relative', width: '80px', height: '80px' }}>
                                      <img src={formData.vitamina_a_img} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '10px' }} />
                                      <button
                                        onClick={() => setFormData({ ...formData, vitamina_a_img: '' })}
                                        style={{ position: 'absolute', top: '-5px', right: '-5px', background: 'red', color: 'white', border: 'none', borderRadius: '50%', width: '20px', height: '20px', cursor: 'pointer', fontSize: '12px', display: 'flex', alignItems: 'center', justifySelf: 'center' }}
                                      >✕</button>
                                    </div>
                                  ) : (
                                    <button
                                      onClick={() => {
                                        const input = document.createElement('input');
                                        input.type = 'file';
                                        input.accept = 'image/*';
                                        input.onchange = async (e) => {
                                          const file = e.target.files[0];
                                          if (file) {
                                            setIsGenerating(true);
                                            const compressed = await compressImage(file);
                                            setFormData(prev => ({ ...prev, vitamina_a_img: compressed }));
                                            setIsGenerating(false);
                                          }
                                        };
                                        input.click();
                                      }}
                                      className="btn-upload-small"
                                      style={{ padding: '0.6rem 0.8rem', fontSize: '0.75rem', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', background: 'rgba(255, 215, 0, 0.2)', border: '1px solid rgba(255, 215, 0, 0.4)' }}
                                    >
                                      <Camera size={14} /> Seleccionar Foto A
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>

                            {/* Vitamina B */}
                            <div style={{ marginBottom: '1.2rem', padding: '1rem', background: 'rgba(255, 99, 71, 0.1)', borderRadius: '12px', border: '1px solid rgba(255, 99, 71, 0.3)' }}>
                              <h4 style={{ color: '#FF6347', fontSize: '1rem', marginBottom: '0.8rem', fontWeight: '700' }}>🔴 Vitamina B</h4>
                              <input
                                className="input"
                                placeholder="Significado (Ej: Besos)"
                                value={formData.vitamina_b_text}
                                onFocus={() => isMobileApp && hideBannerAd()}
                                onBlur={() => isMobileApp && showBannerAd()}
                                onChange={(e) => setFormData({ ...formData, vitamina_b_text: e.target.value })}
                                style={{ marginBottom: '0.8rem' }}
                              />
                              <input
                                className="input"
                                placeholder="Mensaje (Ej: Dulces y tiernos 😘)"
                                value={formData.vitamina_b_msg}
                                onFocus={() => isMobileApp && hideBannerAd()}
                                onBlur={() => isMobileApp && showBannerAd()}
                                onChange={(e) => setFormData({ ...formData, vitamina_b_msg: e.target.value })}
                                style={{ marginBottom: '0.8rem' }}
                              />
                              <input
                                className="input"
                                placeholder="Emoji (Ej: 😘)"
                                value={formData.vitamina_b_emoji}
                                onFocus={() => isMobileApp && hideBannerAd()}
                                onBlur={() => isMobileApp && showBannerAd()}
                                onChange={(e) => setFormData({ ...formData, vitamina_b_emoji: e.target.value })}
                                maxLength={4}
                                style={{ marginBottom: '0.8rem' }}
                              />

                              {/* Photo Options for Vitamina B */}
                              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.6rem', marginBottom: '0.8rem' }}>
                                {[
                                  { id: 'url', label: 'Link Web', help: 'Imagen online' },
                                  { id: 'upload', label: 'Sube foto', help: 'De galería' }
                                ].map(opt => (
                                  <button
                                    key={opt.id}
                                    onClick={() => setFormData({ ...formData, vitamina_b_opt: opt.id })}
                                    style={{
                                      padding: '0.5rem',
                                      borderRadius: '10px',
                                      border: formData.vitamina_b_opt === opt.id ? '2px solid #FF6347' : '1px solid var(--glass-border)',
                                      background: formData.vitamina_b_opt === opt.id ? 'rgba(255, 99, 71, 0.1)' : 'transparent',
                                      cursor: 'pointer',
                                      transition: 'all 0.3s'
                                    }}
                                  >
                                    <p style={{ fontWeight: '700', fontSize: '0.75rem', margin: '0 0 1px 0', color: formData.vitamina_b_opt === opt.id ? 'var(--text-light)' : 'var(--text-muted)' }}>{opt.label}</p>
                                    <p style={{ fontSize: '0.55rem', margin: 0, color: 'var(--text-muted)' }}>{opt.help}</p>
                                  </button>
                                ))}
                              </div>

                              {formData.vitamina_b_opt === 'url' ? (
                                <input
                                  className="input"
                                  placeholder="https://ejemplo.com/foto.jpg"
                                  value={formData.vitamina_b_img}
                                  onFocus={() => isMobileApp && hideBannerAd()}
                                  onBlur={() => isMobileApp && showBannerAd()}
                                  onChange={(e) => setFormData({ ...formData, vitamina_b_img: e.target.value })}
                                  style={{ marginBottom: '0.8rem', fontSize: '0.85rem' }}
                                />
                              ) : (
                                <div style={{ marginBottom: '0.8rem' }}>
                                  {formData.vitamina_b_img && formData.vitamina_b_img.startsWith('data:') ? (
                                    <div style={{ position: 'relative', width: '80px', height: '80px' }}>
                                      <img src={formData.vitamina_b_img} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '10px' }} />
                                      <button
                                        onClick={() => setFormData({ ...formData, vitamina_b_img: '' })}
                                        style={{ position: 'absolute', top: '-5px', right: '-5px', background: 'red', color: 'white', border: 'none', borderRadius: '50%', width: '20px', height: '20px', cursor: 'pointer', fontSize: '12px', display: 'flex', alignItems: 'center', justifySelf: 'center' }}
                                      >✕</button>
                                    </div>
                                  ) : (
                                    <button
                                      onClick={() => {
                                        const input = document.createElement('input');
                                        input.type = 'file';
                                        input.accept = 'image/*';
                                        input.onchange = async (e) => {
                                          const file = e.target.files[0];
                                          if (file) {
                                            setIsGenerating(true);
                                            const compressed = await compressImage(file);
                                            setFormData(prev => ({ ...prev, vitamina_b_img: compressed }));
                                            setIsGenerating(false);
                                          }
                                        };
                                        input.click();
                                      }}
                                      className="btn-upload-small"
                                      style={{ padding: '0.6rem 0.8rem', fontSize: '0.75rem', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', background: 'rgba(255, 99, 71, 0.2)', border: '1px solid rgba(255, 99, 71, 0.4)' }}
                                    >
                                      <Camera size={14} /> Seleccionar Foto B
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>

                            {/* Vitamina C */}
                            <div style={{ marginBottom: '1.2rem', padding: '1rem', background: 'rgba(255, 165, 0, 0.1)', borderRadius: '12px', border: '1px solid rgba(255, 165, 0, 0.3)' }}>
                              <h4 style={{ color: '#FFA500', fontSize: '1rem', marginBottom: '0.8rem', fontWeight: '700' }}>🟠 Vitamina C</h4>
                              <input
                                className="input"
                                placeholder="Significado (Ej: Caricias)"
                                value={formData.vitamina_c_text}
                                onFocus={() => isMobileApp && hideBannerAd()}
                                onBlur={() => isMobileApp && showBannerAd()}
                                onChange={(e) => setFormData({ ...formData, vitamina_c_text: e.target.value })}
                                style={{ marginBottom: '0.8rem' }}
                              />
                              <input
                                className="input"
                                placeholder="Mensaje (Ej: Suaves toda la noche 💕)"
                                value={formData.vitamina_c_msg}
                                onFocus={() => isMobileApp && hideBannerAd()}
                                onBlur={() => isMobileApp && showBannerAd()}
                                onChange={(e) => setFormData({ ...formData, vitamina_c_msg: e.target.value })}
                                style={{ marginBottom: '0.8rem' }}
                              />
                              <input
                                className="input"
                                placeholder="Emoji (Ej: 💕)"
                                value={formData.vitamina_c_emoji}
                                onFocus={() => isMobileApp && hideBannerAd()}
                                onBlur={() => isMobileApp && showBannerAd()}
                                onChange={(e) => setFormData({ ...formData, vitamina_c_emoji: e.target.value })}
                                maxLength={4}
                                style={{ marginBottom: '0.8rem' }}
                              />

                              {/* Photo Options for Vitamina C */}
                              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.6rem', marginBottom: '0.8rem' }}>
                                {[
                                  { id: 'url', label: 'Link Web', help: 'Imagen online' },
                                  { id: 'upload', label: 'Sube foto', help: 'De galería' }
                                ].map(opt => (
                                  <button
                                    key={opt.id}
                                    onClick={() => setFormData({ ...formData, vitamina_c_opt: opt.id })}
                                    style={{
                                      padding: '0.5rem',
                                      borderRadius: '10px',
                                      border: formData.vitamina_c_opt === opt.id ? '2px solid #FFA500' : '1px solid var(--glass-border)',
                                      background: formData.vitamina_c_opt === opt.id ? 'rgba(255, 165, 0, 0.1)' : 'transparent',
                                      cursor: 'pointer',
                                      transition: 'all 0.3s'
                                    }}
                                  >
                                    <p style={{ fontWeight: '700', fontSize: '0.75rem', margin: '0 0 1px 0', color: formData.vitamina_c_opt === opt.id ? 'var(--text-light)' : 'var(--text-muted)' }}>{opt.label}</p>
                                    <p style={{ fontSize: '0.55rem', margin: 0, color: 'var(--text-muted)' }}>{opt.help}</p>
                                  </button>
                                ))}
                              </div>

                              {formData.vitamina_c_opt === 'url' ? (
                                <input
                                  className="input"
                                  placeholder="https://ejemplo.com/foto.jpg"
                                  value={formData.vitamina_c_img}
                                  onFocus={() => isMobileApp && hideBannerAd()}
                                  onBlur={() => isMobileApp && showBannerAd()}
                                  onChange={(e) => setFormData({ ...formData, vitamina_c_img: e.target.value })}
                                  style={{ marginBottom: '0.8rem', fontSize: '0.85rem' }}
                                />
                              ) : (
                                <div style={{ marginBottom: '0.8rem' }}>
                                  {formData.vitamina_c_img && formData.vitamina_c_img.startsWith('data:') ? (
                                    <div style={{ position: 'relative', width: '80px', height: '80px' }}>
                                      <img src={formData.vitamina_c_img} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '10px' }} />
                                      <button
                                        onClick={() => setFormData({ ...formData, vitamina_c_img: '' })}
                                        style={{ position: 'absolute', top: '-5px', right: '-5px', background: 'red', color: 'white', border: 'none', borderRadius: '50%', width: '20px', height: '20px', cursor: 'pointer', fontSize: '12px', display: 'flex', alignItems: 'center', justifySelf: 'center' }}
                                      >✕</button>
                                    </div>
                                  ) : (
                                    <button
                                      onClick={() => {
                                        const input = document.createElement('input');
                                        input.type = 'file';
                                        input.accept = 'image/*';
                                        input.onchange = async (e) => {
                                          const file = e.target.files[0];
                                          if (file) {
                                            setIsGenerating(true);
                                            const compressed = await compressImage(file);
                                            setFormData(prev => ({ ...prev, vitamina_c_img: compressed }));
                                            setIsGenerating(false);
                                          }
                                        };
                                        input.click();
                                      }}
                                      className="btn-upload-small"
                                      style={{ padding: '0.6rem 0.8rem', fontSize: '0.75rem', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', background: 'rgba(255, 165, 0, 0.2)', border: '1px solid rgba(255, 165, 0, 0.4)' }}
                                    >
                                      <Camera size={14} /> Seleccionar Foto C
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>

                            {/* Vitamina D */}
                            <div style={{ padding: '1rem', background: 'rgba(0, 191, 255, 0.1)', borderRadius: '12px', border: '1px solid rgba(0, 191, 255, 0.3)' }}>
                              <h4 style={{ color: '#00BFFF', fontSize: '1rem', marginBottom: '0.8rem', fontWeight: '700' }}>🔵 Vitamina D</h4>
                              <input
                                className="input"
                                placeholder="Significado (Ej: Delicioso)"
                                value={formData.vitamina_d_text}
                                onFocus={() => isMobileApp && hideBannerAd()}
                                onBlur={() => isMobileApp && showBannerAd()}
                                onChange={(e) => setFormData({ ...formData, vitamina_d_text: e.target.value })}
                                style={{ marginBottom: '0.8rem' }}
                              />
                              <input
                                className="input"
                                placeholder="Mensaje (Ej: Las veces que quieras 😏💘)"
                                value={formData.vitamina_d_msg}
                                onFocus={() => isMobileApp && hideBannerAd()}
                                onBlur={() => isMobileApp && showBannerAd()}
                                onChange={(e) => setFormData({ ...formData, vitamina_d_msg: e.target.value })}
                                style={{ marginBottom: '0.8rem' }}
                              />
                              <input
                                className="input"
                                placeholder="Emoji (Ej: 😏💘 o 🔥😈)"
                                value={formData.vitamina_d_emoji}
                                onFocus={() => isMobileApp && hideBannerAd()}
                                onBlur={() => isMobileApp && showBannerAd()}
                                onChange={(e) => setFormData({ ...formData, vitamina_d_emoji: e.target.value })}
                                maxLength={4}
                                style={{ marginBottom: '0.8rem' }}
                              />

                              {/* Photo Options for Vitamina D */}
                              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.6rem', marginBottom: '0.8rem' }}>
                                {[
                                  { id: 'url', label: 'Link Web', help: 'Imagen online' },
                                  { id: 'upload', label: 'Sube foto', help: 'De galería' }
                                ].map(opt => (
                                  <button
                                    key={opt.id}
                                    onClick={() => setFormData({ ...formData, vitamina_d_opt: opt.id })}
                                    style={{
                                      padding: '0.5rem',
                                      borderRadius: '10px',
                                      border: formData.vitamina_d_opt === opt.id ? '2px solid #00BFFF' : '1px solid var(--glass-border)',
                                      background: formData.vitamina_d_opt === opt.id ? 'rgba(0, 191, 255, 0.1)' : 'transparent',
                                      cursor: 'pointer',
                                      transition: 'all 0.3s'
                                    }}
                                  >
                                    <p style={{ fontWeight: '700', fontSize: '0.75rem', margin: '0 0 1px 0', color: formData.vitamina_d_opt === opt.id ? 'var(--text-light)' : 'var(--text-muted)' }}>{opt.label}</p>
                                    <p style={{ fontSize: '0.55rem', margin: 0, color: 'var(--text-muted)' }}>{opt.help}</p>
                                  </button>
                                ))}
                              </div>

                              {formData.vitamina_d_opt === 'url' ? (
                                <input
                                  className="input"
                                  placeholder="https://ejemplo.com/foto.jpg"
                                  value={formData.vitamina_d_img}
                                  onFocus={() => isMobileApp && hideBannerAd()}
                                  onBlur={() => isMobileApp && showBannerAd()}
                                  onChange={(e) => setFormData({ ...formData, vitamina_d_img: e.target.value })}
                                  style={{ marginBottom: '0.8rem', fontSize: '0.85rem' }}
                                />
                              ) : (
                                <div style={{ marginBottom: '0.8rem' }}>
                                  {formData.vitamina_d_img && formData.vitamina_d_img.startsWith('data:') ? (
                                    <div style={{ position: 'relative', width: '80px', height: '80px' }}>
                                      <img src={formData.vitamina_d_img} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '10px' }} />
                                      <button
                                        onClick={() => setFormData({ ...formData, vitamina_d_img: '' })}
                                        style={{ position: 'absolute', top: '-5px', right: '-5px', background: 'red', color: 'white', border: 'none', borderRadius: '50%', width: '20px', height: '20px', cursor: 'pointer', fontSize: '12px', display: 'flex', alignItems: 'center', justifySelf: 'center' }}
                                      >✕</button>
                                    </div>
                                  ) : (
                                    <button
                                      onClick={() => {
                                        const input = document.createElement('input');
                                        input.type = 'file';
                                        input.accept = 'image/*';
                                        input.onchange = async (e) => {
                                          const file = e.target.files[0];
                                          if (file) {
                                            setIsGenerating(true);
                                            const compressed = await compressImage(file);
                                            setFormData(prev => ({ ...prev, vitamina_d_img: compressed }));
                                            setIsGenerating(false);
                                          }
                                        };
                                        input.click();
                                      }}
                                      className="btn-upload-small"
                                      style={{ padding: '0.6rem 0.8rem', fontSize: '0.75rem', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', background: 'rgba(0, 191, 255, 0.2)', border: '1px solid rgba(0, 191, 255, 0.4)' }}
                                    >
                                      <Camera size={14} /> Seleccionar Foto D
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  )}

                  <button
                    className="btn btn-primary"
                    onClick={handleGenerate}
                    disabled={isGenerating || isFetchingDrive || (formData.driveFolderUrl && !driveSynced)}
                    style={{
                      width: '100%',
                      padding: '1.2rem',
                      fontSize: '1.1rem',
                      display: 'flex',
                      justifyContent: 'center',
                      gap: '0.8rem',
                      marginBottom: '1rem',
                      boxShadow: '0 8px 25px rgba(255, 0, 255, 0.3)',
                      opacity: (isGenerating || isFetchingDrive || (formData.driveFolderUrl && !driveSynced)) ? 0.7 : 1,
                      cursor: (isGenerating || isFetchingDrive || (formData.driveFolderUrl && !driveSynced)) ? 'not-allowed' : 'pointer'
                    }}
                  >
                    {isGenerating ? (
                      <>
                        <div className="loader-small" /> Preparando Magia...
                      </>
                    ) : isFetchingDrive ? (
                      <>
                        <div className="loader-small" /> Sincronizando Drive...
                      </>
                    ) : (formData.driveFolderUrl && !driveSynced) ? (
                      <>
                        <Sparkles size={22} /> Pulsa "Sync" para Continuar
                      </>
                    ) : (
                      <>
                        <Sparkles size={22} /> Generar Mensaje Mágico
                      </>
                    )}
                  </button>
                </div>
              </>
            ) : (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, type: "spring" }}
                style={{ textAlign: 'center' }}
              >
                <motion.div
                  style={{ fontSize: '5rem', marginBottom: '1.5rem' }}
                  animate={{ rotate: [0, 10, -10, 10, 0], scale: [1, 1.1, 1, 1.1, 1] }}
                  transition={{ duration: 0.6, delay: 0.2 }}
                >
                  ✨🎉✨
                </motion.div>
                <h2 style={{
                  marginBottom: '0.85rem',
                  fontSize: 'clamp(1.6rem, 3.5vw, 2rem)',
                  color: 'var(--text-light)',
                  fontWeight: '800',
                  letterSpacing: '-0.025em'
                }}>
                  ¡Tu mensaje mágico está listo!
                </h2>

                <p style={{ color: 'var(--text-muted)', marginBottom: '2.5rem', fontSize: '1.1rem', lineHeight: '1.6' }}>
                  Abre la vista previa, comparte el link por WhatsApp o descarga el archivo HTML para enviarlo directamente.
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
                  {shortenerNotice && (
                    <div role="alert" style={{
                      background: 'rgba(245, 158, 11, 0.14)',
                      border: '1px solid rgba(245, 158, 11, 0.45)',
                      borderRadius: '14px',
                      padding: '0.85rem 1rem',
                      color: '#b45309',
                      fontSize: '0.85rem',
                      lineHeight: '1.45',
                      textAlign: 'left',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: '0.75rem'
                    }}>
                      <span><strong>Aviso:</strong> {shortenerNotice}</span>
                      <button
                        type="button"
                        onClick={() => setShortenerNotice(null)}
                        aria-label="Cerrar aviso"
                        style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', fontWeight: 700 }}
                      >
                        ✕
                      </button>
                    </div>
                  )}

                  <button
                    onClick={() => setShowResult(false)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--text-muted)',
                      marginBottom: '0.5rem',
                      cursor: 'pointer',
                      fontSize: '0.95rem',
                      textDecoration: 'underline',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.5rem'
                    }}
                  >
                    ← Volver a editar mensaje
                  </button>

                  <button
                    onClick={async () => {
                      const html = await loadTemplateHtml(selectedTemplate.id);
                      const imageAllowed = formData.hasImage !== false;
                      setViewData({
                        ...formData,
                        html,
                        t: selectedTemplate.id,
                        pageOffset: selectedTemplate.pageOffset,
                        imageSrc: imageAllowed ? formData.imageSrc : '',
                        imageSrc2: imageAllowed ? formData.imageSrc2 : '',
                      });
                    }}
                    className="btn btn-primary"
                    style={{
                      justifyContent: 'center',
                      fontSize: '1.1rem',
                      padding: '1.1rem 2rem',
                      boxShadow: '0 8px 25px rgba(255, 77, 148, 0.5)',
                      width: '100%'
                    }}
                  >
                    <Sparkles size={22} /> Ver Vista Previa
                  </button>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
                    <button
                      className="btn btn-secondary"
                      onClick={handleCopyLink}
                      style={{
                        justifyContent: 'center',
                        borderColor: copied ? '#22c55e' : undefined,
                        padding: '0.95rem 1.25rem',
                      }}
                    >
                      {copied ? (
                        <>
                          <Check size={18} color="#22c55e" />
                          <span style={{ color: '#22c55e', fontWeight: '700' }}>¡Copiado!</span>
                        </>
                      ) : (
                        <>
                          <LinkIcon size={18} />
                          <span>Copiar enlace</span>
                        </>
                      )}
                    </button>

                    {isMobileApp ? (
                      <button
                        className="btn btn-secondary"
                        onClick={async () => {
                          const safeN = (formData.name || 'alguien').replace(/[^a-z0-9]/gi, '_').toLowerCase();
                          const safeS = (formData.sender || 'tu').replace(/[^a-z0-9]/gi, '_').toLowerCase();
                          const fileName = `${selectedTemplate.id}_${safeS}_para_${safeN}.html`;
                          const standaloneHtml = await renderStandaloneHtml();
                          await shareHTMLFile({ fileName, htmlContent: standaloneHtml });
                        }}
                        style={{ justifyContent: 'center', padding: '0.95rem 1.25rem' }}
                      >
                        <Share2 size={18} />
                        <span>Compartir HTML</span>
                      </button>
                    ) : (
                      <button
                        className="btn btn-secondary"
                        onClick={handleDownload}
                        style={{ justifyContent: 'center', padding: '0.95rem 1.25rem' }}
                      >
                        <Download size={18} />
                        <span>Descargar HTML</span>
                      </button>
                    )}
                  </div>

                  {!isMobileApp && generatedUrl && (
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(`✨ Te preparé una sorpresa interactiva: ${generatedUrl}`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-whatsapp"
                      style={{ width: '100%', padding: '0.95rem 1.5rem' }}
                    >
                      <Send size={18} />
                      <span>Enviar por WhatsApp</span>
                    </a>
                  )}
                </div>
              </motion.div>
            )}
          </motion.div>
        </div>
      )
      }

      {/* How It Works Section */}
      {
        !selectedTemplate && (
          <section id="como-funciona" style={{ marginTop: '8rem', marginBottom: '6rem' }}>
            <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
              <h2 style={{
                fontSize: 'clamp(1.9rem, 4.2vw, 2.6rem)',
                marginBottom: '0.65rem',
                color: 'var(--text-light)',
                fontWeight: '800',
                letterSpacing: '-0.03em'
              }}>
                ¿Cómo funciona?
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '1.05rem', maxWidth: '48ch', margin: '0 auto' }}>
                Diseña y envía tu tarjeta interactiva en tres pasos, directo desde tu navegador.
              </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem' }}>
              {STEPS.map((step, idx) => (
                <div key={idx} className="magic-step-card">
                  <span className="magic-step-num">0{step.number}</span>
                  <h3 style={{ fontSize: '1.2rem', color: 'var(--text-light)', margin: 0 }}>{step.title}</h3>
                  <p style={{ color: 'var(--text-muted)', lineHeight: '1.6', fontSize: '0.94rem', margin: 0 }}>{step.description}</p>
                </div>
              ))}
            </div>
          </section>
        )
      }

      {/* Final CTA */}
      {
        !selectedTemplate && (
          <section className="container" style={{ marginBottom: '5rem' }}>
            <div className="magic-final-cta">
              <h2 style={{
                fontSize: 'clamp(1.75rem, 3.8vw, 2.4rem)',
                marginBottom: '1rem',
                fontWeight: '800',
                letterSpacing: '-0.03em'
              }}>
                Crea tu primera tarjeta interactiva ahora
              </h2>
              <p style={{ fontSize: '1.05rem', maxWidth: '48ch', margin: '0 auto 2rem', lineHeight: 1.6 }}>
                Elige una de las 30 experiencias animadas y compártela gratis por WhatsApp o archivo HTML.
              </p>
              <button className="btn btn-primary" onClick={scrollToTemplates} style={{ fontSize: '1.05rem', padding: '1rem 2.25rem' }}>
                <Sparkles size={19} /> Explorar plantillas gratis
              </button>
            </div>
          </section>
        )
      }

      {/* Footer */}
      {
        !selectedTemplate && !isMobileApp && (
          <footer style={{ borderTop: '1px solid var(--glass-border)', padding: '3rem 0', marginTop: '3.5rem' }}>
            <div className="container">
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '3rem', marginBottom: '2.5rem' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.9rem' }}>
                    <span style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '8px',
                      background: 'var(--primary)',
                      color: '#ffffff',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      <Sparkles size={15} />
                    </span>
                    <span style={{ fontSize: '1.2rem', fontWeight: '800', letterSpacing: '-0.025em', color: 'var(--text-light)' }}>
                      Interactivo<span style={{ color: 'var(--primary)' }}>Magic</span>
                    </span>
                  </div>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>
                    Transforma mensajes simples en experiencias mágicas e interactivas. Hecho con ❤️ para compartir.
                  </p>
                </div>

                <div>
                  <h4 style={{ marginBottom: '1rem', fontSize: '1.1rem' }}>Producto</h4>
                  <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    <li><a href="#templates-section" style={{ color: 'var(--text-muted)', textDecoration: 'none', transition: 'color 0.3s' }}>Plantillas</a></li>
                    <li><a href="#como-funciona" style={{ color: 'var(--text-muted)', textDecoration: 'none', transition: 'color 0.3s' }}>Cómo funciona</a></li>
                    <li><a href="/guia.html" style={{ color: 'var(--text-muted)', textDecoration: 'none', transition: 'color 0.3s' }}>Guía Práctica</a></li>
                    <li><a href="https://www.atpdev.dev/apps/interactivo-magic" style={{ color: 'var(--text-muted)', textDecoration: 'none', transition: 'color 0.3s' }}>Ficha Técnica</a></li>
                  </ul>
                </div>

                <div>
                  <h4 style={{ marginBottom: '1rem', fontSize: '1.1rem' }}>Legal y Ayuda</h4>
                  <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    <li><a href="/sobre-nosotros.html" style={{ color: 'var(--text-muted)', textDecoration: 'none', transition: 'color 0.3s' }}>Sobre Nosotros</a></li>
                    <li><a href="/politica-privacidad.html" style={{ color: 'var(--text-muted)', textDecoration: 'none', transition: 'color 0.3s' }}>Política de Privacidad</a></li>
                    <li><a href="/cookies.html" style={{ color: 'var(--text-muted)', textDecoration: 'none', transition: 'color 0.3s' }}>Política de Cookies</a></li>
                    <li><a href="/terminos.html" style={{ color: 'var(--text-muted)', textDecoration: 'none', transition: 'color 0.3s' }}>Términos de Uso</a></li>
                    <li><a href="/contacto.html" style={{ color: 'var(--text-muted)', textDecoration: 'none', transition: 'color 0.3s' }}>Contacto</a></li>
                    <li><a href="https://www.atpdev.dev" style={{ color: 'var(--text-muted)', textDecoration: 'none', transition: 'color 0.3s' }}>ATP Dev Portal</a></li>
                  </ul>
                </div>
              </div>

              <div style={{ textAlign: 'center', paddingTop: '2rem', borderTop: '1px solid rgba(255,255,255,0.1)', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                © {new Date().getFullYear()} InteractivoMagic by ATP Dev - Hecho con ❤️ para compartir momentos especiales
              </div>
            </div>
          </footer>
        )
      }

      <AnimatePresence>
        {legalModal && <LegalModal type={legalModal} onClose={() => setLegalModal(null)} />}
        {activeLightbox && (
          <PreviewLightbox
            template={activeLightbox.template}
            initialIndex={activeLightbox.initialIndex}
            onClose={() => setActiveLightbox(null)}
            onSelect={(tpl) => selectTemplate(tpl)}
          />
        )}
      </AnimatePresence>
    </div >
  );
}

export default App;





