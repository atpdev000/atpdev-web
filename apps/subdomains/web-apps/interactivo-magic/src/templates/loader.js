// Lazy dynamic template loaders for Vite code-splitting
const templateCache = new Map();

const TEMPLATE_IMPORTERS = {
  'love': () => import('./love/galaxy.js').then((m) => m.GALAXY_TEMPLATE),
  'galaxy-gen': () => import('./love/galaxy.js').then((m) => m.GALAXY_TEMPLATE),
  'book-love': () => import('./love/book-love.js').then((m) => m.BOOK_LOVE_TEMPLATE),
  'marvel-book': () => import('./fun/marvel-book.js').then((m) => m.MARVEL_BOOK_TEMPLATE),
  'musical-sphere': () => import('./love/musical-sphere.js').then((m) => m.MUSICAL_SPHERE_TEMPLATE),
  'proposal': () => import('./love/proposal-premium.js').then((m) => m.PROPOSAL_PREMIUM_TEMPLATE),
  'forgive-cats': () => import('./fun/forgive-me-cats.js').then((m) => m.FORGIVE_ME_CATS_TEMPLATE),
  'puzzle-love': () => import('./juegos/puzzle-love.js').then((m) => m.PUZZLE_LOVE_TEMPLATE),
  'ruleta-love': () => import('./juegos/ruleta-love.js').then((m) => m.RULETA_LOVE_TEMPLATE),
  'forgive-penguins': () => import('./fun/forgive-me-penguins.js').then((m) => m.FORGIVE_ME_PENGUINS_TEMPLATE),
  'be-friends': () => import('./fun/friends-request.js').then((m) => m.FRIENDS_REQUEST_TEMPLATE),
  'flowers-ramo': () => import('./love/flowers-bouquet.js').then((m) => m.FLOWERS_BOUQUET_TEMPLATE),
  'enojona': () => import('./love/enojona.js').then((m) => m.ENOJONA_TEMPLATE),
  'date-counter': () => import('./eventos/date-counter.js').then((m) => m.DATE_COUNTER_TEMPLATE),
  'love-cert': () => import('./love/love-certificate.js').then((m) => m.LOVE_CERTIFICATE_TEMPLATE),
  'initials': () => import('./love/love-initials.js').then((m) => m.LOVE_INITIALS_TEMPLATE),
  'enchanted-letter': () => import('./halloween/enchanted-letter.js').then((m) => m.ENCHANTED_LETTER_TEMPLATE),
  'vitamins': () => import('./love/love-vitamins.js').then((m) => m.LOVE_VITAMINS_TEMPLATE),
  'scratch': () => import('./juegos/scratch-message.js').then((m) => m.SCRATCH_MESSAGE_TEMPLATE),
  'soccer-card': () => import('./fun/soccer-card.js').then((m) => m.SOCCER_CARD_TEMPLATE),
  'birthday': () => import('./eventos/birthday.js').then((m) => m.BIRTHDAY_TEMPLATE),
  'dedicate-song': () => import('./love/dedicate-song.js').then((m) => m.DEDICATE_SONG_TEMPLATE),
  'be-my-gf': () => import('./love/proposal-premium.js').then((m) => m.PROPOSAL_PREMIUM_TEMPLATE),
  'te-amo': () => import('./love/te-amo-premium.js').then((m) => m.TE_AMO_PREMIUM_TEMPLATE),
  'heart-photo': () => import('./love/photo-heart-collage.js').then((m) => m.PHOTO_HEART_COLLAGE_TEMPLATE),
  'our-year': () => import('./love/our-year-collage.js').then((m) => m.OUR_YEAR_COLLAGE_TEMPLATE),
  'christmas': () => import('./seasonal/christmas-tree-photos.js').then((m) => m.CHRISTMAS_TREE_PHOTOS_TEMPLATE),
  'christmas-gifts': () => import('./seasonal/christmas-gifts-tree.js').then((m) => m.CHRISTMAS_GIFTS_TREE_TEMPLATE),
  'new-year': () => import('./seasonal/new-year-celebration.js').then((m) => m.NEW_YEAR_CELEBRATION_TEMPLATE),
  'new-year-gala': () => import('./seasonal/new-year-gala.js').then((m) => m.NEW_YEAR_GALA_TEMPLATE),
  'love-cube': () => import('./love/love-cube.js').then((m) => m.LOVE_CUBE_TEMPLATE),
  'hidden-msg': () => import('./love/hidden-message.js').then((m) => m.HIDDEN_MESSAGE_TEMPLATE),
};

export const loadTemplateHtml = async (templateId) => {
  if (!templateId) return '';
  if (templateCache.has(templateId)) {
    return templateCache.get(templateId);
  }
  const importer = TEMPLATE_IMPORTERS[templateId];
  if (!importer) return '';

  const html = await importer();
  templateCache.set(templateId, html);
  return html;
};

export const prefetchTemplateHtml = (templateId) => {
  loadTemplateHtml(templateId).catch(() => {});
};
