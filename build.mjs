// Сборка сайта supermind.kz: страницы из content/<язык>/*.html → готовые HTML с мета-тегами,
// разметкой schema.org, hreflang (20 языков), а также sitemap.xml, robots.txt, llms.txt и llms-full.txt.
// Запуск: node build.mjs [папка-вывода]   (по умолчанию out/)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(process.argv[2] || path.join(ROOT, 'out'));
const SITE = 'https://supermind.kz';
/** Даты изменения страниц: content/dates.json, «язык/страница» → [отпечаток содержимого, дата].
 *  Изменилось содержимое — локальная сборка сама ставит сегодняшнюю дату; файл нужно коммитить вместе со страницами. */
const DATES_FILE = path.join(ROOT, 'content', 'dates.json');
const DATES = fs.existsSync(DATES_FILE) ? JSON.parse(fs.readFileSync(DATES_FILE, 'utf8')) : {};
const TODAY = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Almaty' });
const INDEXNOW_KEY = '5d0c2f8e9a7b41c6b3e1f4a2d8c6e9b7';
// подтверждение прав в панелях поисковиков (на главных страницах)
const VERIFY = [
  '<meta name="google-site-verification" content="b2UIPdANa8aP_6NxgoR37wvLkIjo7Ka_Bl5s3eqeteM">',
].join('\n');
// Первые четыре языка ведутся вручную (UI ниже, content/<язык>), остальные — content/ui/<язык>.json и свой набор страниц:
// ссылки на страницы, которых на языке нет, превращаются в обычный текст
const MORE = ['zh', 'ja', 'ko', 'de', 'fr', 'pt', 'it', 'tr', 'ar', 'hi', 'id', 'vi', 'th', 'pl', 'uk', 'nl'];
const LANGS = ['ru', 'en', 'kk', 'es', ...MORE];
const PREFIX = Object.fromEntries(LANGS.map((l) => [l, l === 'ru' ? '' : `${l}/`]));
const LOCALE = { ru: 'ru_RU', en: 'en_US', kk: 'kk_KZ', es: 'es_419', zh: 'zh_CN', ja: 'ja_JP', ko: 'ko_KR', de: 'de_DE', fr: 'fr_FR', pt: 'pt_BR', it: 'it_IT', tr: 'tr_TR', ar: 'ar_AR', hi: 'hi_IN', id: 'id_ID', vi: 'vi_VN', th: 'th_TH', pl: 'pl_PL', uk: 'uk_UA', nl: 'nl_NL' };
/** lang страницы: письмо и вариант языка (hreflang и адрес — короткий код) */
const TAG = { zh: 'zh-Hans', pt: 'pt-BR' };
const tagOf = (l) => TAG[l] ?? l;
const RTL = new Set(['ar']);
/** false — в приложениях из магазинов новых языков ещё нет (в Google Play с 29.12.2026, в App Store — с выходом 1.64): под кнопками магазинов пояснение `soon` */
const APPS_HAVE_LANGS = false;

const LINKS = {
  appStore: 'https://apps.apple.com/app/id6832500680',
  play: 'https://play.google.com/store/apps/details?id=app.twomind.mindmap',
  windows: 'https://github.com/kiray228/supermind/releases/download/windows/SuperMind-Setup.exe',
  web: `${SITE}/app/`,
  github: 'https://github.com/kiray228/supermind',
  company: 'https://jarvissoft.kz/',
  email: 'jarvis.soft.kz@gmail.com',
};

// Тексты оформления (шапка, подвал, кнопки)
const UI = {
  ru: {
    features: 'Возможности', download: 'Скачать', faq: 'Вопросы', faqTitle: 'Частые вопросы', guides: 'Статьи', open: 'Открыть',
    openWeb: 'Открыть в браузере', home: 'Главная',
    store: { ios: ['Скачать в', 'App Store'], android: ['Скачать в', 'Google Play'], win: ['Скачать для', 'Windows'], web: ['Открыть', 'веб-версию'] },
    ctaTitle: 'Попробуйте SuperMind — это бесплатно',
    ctaText: 'Без рекламы и подписок. Ваши карты, задачи и привычки — на всех устройствах.',
    product: 'Продукт', get: 'Скачать', useful: 'Полезное', company: 'Компания',
    about: 'О SuperMind', press: 'Пресс-кит', support: 'Поддержка', privacy: 'Конфиденциальность', del: 'Удаление аккаунта',
    alternatives: 'Альтернативы', allGuides: 'Все статьи', readMore: 'Подробнее',
    footer: 'ТОО «JARVIS SOFT» · Шымкент, Казахстан',
    langName: 'Русский', shotsLabel: 'Скриншоты приложения', updated: 'Обновлено',
    notFound: ['Страница не найдена', 'Такой страницы нет. Возможно, ссылка устарела.', 'На главную'],
    shots: ['Интеллект-карта «Открытие кофейни»', 'Экран «Сегодня»: задачи, привычки и траты дня', 'Календарь на 3 дня', 'Трекер привычек: серии и привычки «бросить»', 'Заметка со ссылками', 'Личные финансы: счета и траты по категориям', 'Задачи с приоритетами и тегами', 'Матрица Эйзенхауэра', 'Помодоро-таймер с фоновыми звуками', 'Утренний ритуал «Спланировать день»: загрузка дня', 'График смен в календаре: дневные, ночные и выходные', 'Семейный бюджет: сумма месяца, лимит и кто сколько потратил'],
  },
  en: {
    features: 'Features', download: 'Download', faq: 'FAQ', faqTitle: 'Frequently asked questions', guides: 'Guides', open: 'Open app',
    openWeb: 'Open in browser', home: 'Home',
    store: { ios: ['Download on the', 'App Store'], android: ['Get it on', 'Google Play'], win: ['Download for', 'Windows'], web: ['Open the', 'web app'] },
    ctaTitle: 'Try SuperMind — it’s free',
    ctaText: 'No ads, no subscriptions. Your maps, tasks and habits on every device.',
    product: 'Product', get: 'Download', useful: 'Resources', company: 'Company',
    about: 'About SuperMind', press: 'Press kit', support: 'Support', privacy: 'Privacy', del: 'Delete account',
    alternatives: 'Alternatives', allGuides: 'All guides', readMore: 'Learn more',
    footer: 'JARVIS SOFT LLP · Shymkent, Kazakhstan',
    langName: 'English', shotsLabel: 'App screenshots', updated: 'Updated',
    notFound: ['Page not found', 'This page doesn’t exist. The link may be outdated.', 'Go to the home page'],
    shots: ['Mind map “Coffee shop launch”', 'Today screen: tasks, habits and spending', '3-day calendar', 'Habit tracker: streaks and habits to quit', 'A note with links', 'Personal finance: accounts and spending by category', 'Tasks with priorities and tags', 'Eisenhower matrix', 'Pomodoro timer with background sounds', 'Morning ritual “Plan the day”: the day’s load', 'Shift schedule in the calendar: day shifts, night shifts and days off', 'Family budget: the month’s total, the limit and who spent how much'],
  },
  kk: {
    features: 'Мүмкіндіктер', download: 'Жүктеу', faq: 'Сұрақтар', faqTitle: 'Жиі қойылатын сұрақтар', guides: 'Мақалалар', open: 'Ашу',
    openWeb: 'Браузерде ашу', home: 'Басты бет',
    store: { ios: ['Жүктеу', 'App Store'], android: ['Жүктеу', 'Google Play'], win: ['Жүктеу', 'Windows'], web: ['Ашу', 'веб-нұсқасын'] },
    ctaTitle: 'SuperMind-ты байқап көріңіз — ол тегін',
    ctaText: 'Жарнамасыз, жазылымсыз. Карталарыңыз, тапсырмаларыңыз бен әдеттеріңіз — барлық құрылғыда.',
    product: 'Өнім', get: 'Жүктеу', useful: 'Пайдалы', company: 'Компания',
    about: 'SuperMind туралы', press: 'Баспасөзге арналған', support: 'Қолдау', privacy: 'Құпиялылық', del: 'Аккаунтты жою',
    alternatives: 'Баламалар', allGuides: 'Барлық мақалалар', readMore: 'Толығырақ',
    footer: '«JARVIS SOFT» ЖШС · Шымкент, Қазақстан',
    langName: 'Қазақша', shotsLabel: 'Қолданбаның скриншоттары', updated: 'Жаңартылды',
    notFound: ['Бет табылмады', 'Мұндай бет жоқ. Сілтеме ескірген болуы мүмкін.', 'Басты бетке'],
    shots: ['«Кофехана ашу» ой картасы', '«Бүгін» экраны: тапсырмалар, әдеттер және шығындар', '3 күндік күнтізбе', 'Әдет трекері: сериялар және «тастау» әдеттері', 'Сілтемелері бар жазба', 'Жеке қаржы: шоттар және санаттар бойынша шығындар', 'Басымдығы мен тегтері бар тапсырмалар', 'Эйзенхауэр матрицасы', 'Фондық дыбыстары бар помодоро таймері', '«Күнді жоспарлау» таңғы рәсімі: күн жүктемесі', 'Күнтізбедегі ауысым кестесі: күндізгі, түнгі ауысымдар және демалыс', 'Отбасылық бюджет: айдың сомасы, лимит және кім қанша жұмсады'],
  },
  es: {
    features: 'Funciones', download: 'Descargar', faq: 'Preguntas', faqTitle: 'Preguntas frecuentes', guides: 'Guías', open: 'Abrir la app',
    openWeb: 'Abrir en el navegador', home: 'Inicio',
    store: { ios: ['Descárgala en el', 'App Store'], android: ['Disponible en', 'Google Play'], win: ['Descargar para', 'Windows'], web: ['Abrir la', 'versión web'] },
    ctaTitle: 'Prueba SuperMind: es gratis',
    ctaText: 'Sin anuncios ni suscripciones. Tus mapas, tareas y hábitos en todos tus dispositivos.',
    product: 'Producto', get: 'Descargar', useful: 'Recursos', company: 'Empresa',
    about: 'Acerca de SuperMind', press: 'Kit de prensa', support: 'Soporte', privacy: 'Privacidad', del: 'Eliminar la cuenta',
    alternatives: 'Alternativas', allGuides: 'Todas las guías', readMore: 'Más información',
    footer: 'JARVIS SOFT LLP · Shymkent, Kazajistán',
    langName: 'Español', shotsLabel: 'Capturas de pantalla de la app', updated: 'Actualizado',
    notFound: ['Página no encontrada', 'Esta página no existe. Es posible que el enlace esté desactualizado.', 'Ir al inicio'],
    shots: ['Mapa mental “Abrir mi cafetería”', 'Pantalla Hoy: tareas, hábitos y gastos del día', 'Calendario de 3 días', 'Control de hábitos: rachas y hábitos para dejar', 'Una nota con enlaces', 'Finanzas personales: cuentas y gastos por categoría', 'Tareas con prioridades y etiquetas', 'Matriz de Eisenhower', 'Temporizador Pomodoro con sonidos de fondo', 'Ritual de la mañana “Planear el día”: la carga del día', 'Turnos de trabajo en el calendario: de día, de noche y días libres', 'Presupuesto familiar: total del mes, límite y cuánto gastó cada quien'],
  },
};

for (const l of MORE) UI[l] = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'ui', `${l}.json`), 'utf8'));
Object.assign(UI.ru, { skip: 'К содержанию', language: 'Язык' });
Object.assign(UI.en, { skip: 'Skip to content', language: 'Language' });
Object.assign(UI.kk, { skip: 'Мазмұнға өту', language: 'Тіл' });
Object.assign(UI.es, { skip: 'Ir al contenido', language: 'Idioma' });

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const pathOf = (id) => (id === 'home' ? '' : `${id}/`);
const urlOf = (lang, id) => `${SITE}/${PREFIX[lang]}${pathOf(id)}`;
const hrefOf = (lang, id) => `/${PREFIX[lang]}${pathOf(id)}`;
const strip = (html) => html
  .replace(/<!--[\s\S]*?-->/g, ' ')
  .replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ')
  .replace(/<\/(p|h[1-6]|li|tr|div|section|details|summary|figcaption)>/g, '\n')
  .replace(/<br\s*\/?>/g, '\n')
  .replace(/<li[^>]*>/g, '• ')
  .replace(/<[^>]+>/g, '')
  .replace(/&nbsp;/g, ' ').replace(/&mdash;/g, '—').replace(/&laquo;/g, '«').replace(/&raquo;/g, '»')
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
  .replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();

// ── чтение страниц ──────────────────────────────────────────────────────────
function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : e.name.endsWith('.html') ? [p] : [];
  });
}

const pages = [];
for (const lang of LANGS) {
  const base = path.join(ROOT, 'content', lang);
  for (const file of walk(base)) {
    let raw = fs.readFileSync(file, 'utf8');
    const hash = crypto.createHash('md5').update(raw.replace(/\r\n/g, '\n')).digest('hex').slice(0, 8);
    // до 1.63 в магазинах на новых языках — английское название
    const own = !APPS_HAVE_LANGS && UI[lang].storeName;
    if (own) for (const f of [(s) => s, (s) => s.replace('&', '&amp;')]) raw = raw.replaceAll(f(own), f('SuperMind: Mind Map & Planner'));
    const m = raw.match(/^\s*<!--([\s\S]*?)-->/);
    if (!m) throw new Error(`Нет шапки JSON: ${file}`);
    let meta;
    try { meta = JSON.parse(m[1]); } catch (e) { throw new Error(`Ошибка JSON в ${file}: ${e.message}`); }
    const rel = path.relative(base, file).replace(/\\/g, '/').replace(/\.html$/, '');
    const id = rel === 'index' ? 'home' : rel.replace(/\/index$/, '');
    for (const k of ['title', 'description', 'h1']) if (!meta[k]) throw new Error(`Нет "${k}" в ${file}`);
    if (meta.description.length > 170) console.warn(`! длинное описание (${meta.description.length}) ${lang}/${id}`);
    if (meta.title.length > 70) console.warn(`! длинный title (${meta.title.length}) ${lang}/${id}`);
    const key = `${lang}/${id}`;
    if (DATES[key]?.[0] !== hash) DATES[key] = [hash, TODAY];
    const updated = [DATES[key][1], meta.updated, meta.date].filter(Boolean).sort().at(-1);
    pages.push({ lang, id, meta, updated, body: raw.slice(m[0].length).trim(), file });
  }
}
if (!process.env.CI) fs.writeFileSync(DATES_FILE, `${JSON.stringify(Object.fromEntries(pages.map((p) => [`${p.lang}/${p.id}`, DATES[`${p.lang}/${p.id}`]])), null, 0).replace(/\],/g, '],\n')}\n`);
const find = (lang, id) => pages.find((p) => p.lang === lang && p.id === id);
const langsOf = (id) => LANGS.filter((l) => find(l, id));

// ── общие куски ─────────────────────────────────────────────────────────────
const ICON = {
  ios: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 18.5h4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  android: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3.5v17l14-8.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  win: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5.5 10.5 4.5v7H3zM12.5 4.2 21 3v8.5h-8.5zM3 12.5h7.5v7L3 18.5zM12.5 12.5H21V21l-8.5-1.2z" fill="currentColor"/></svg>',
  web: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
};

function storeButtons(lang) {
  const t = UI[lang].store;
  const b = (k, href, ext) => `<a class="store" href="${href}"${ext ? ' rel="noopener"' : ''} data-store="${k}">${ICON[k]}<span><small>${esc(t[k][0])}</small>${esc(t[k][1])}</span></a>`;
  return `<div class="stores">${b('ios', LINKS.appStore, 1)}${b('android', LINKS.play, 1)}${b('win', LINKS.windows, 1)}${b('web', '/app/', 0)}</div>${!APPS_HAVE_LANGS && UI[lang].soon ? `<p class="soon">${esc(UI[lang].soon)}</p>` : ''}`;
}

// скриншоты приложения на языке страницы: ru — /img/iphone-N.webp, остальные — /img/<lang>/iphone-N.webp
// (снимает scripts/store-shots в репозитории приложения; 1 карта, 2 «Сегодня», 3 календарь, 4 привычки,
// 5 заметки, 6 финансы, 7 задачи, 8 матрица Эйзенхауэра, 9 фокус, 10 ритуал «Спланировать день» — с 1.60)
const shotSrc = (lang, n) => `/img/${lang === 'ru' ? '' : lang + '/'}iphone-${n}.webp`;

// лента на главной — в порядке магазинов: карта, ритуал, «Сегодня», привычки, задачи, фокус, финансы, заметки, матрица, календарь
const SHOTS_ORDER = [1, 10, 2, 4, 7, 9, 6, 5, 8, 3];

function shots(lang) {
  const alts = UI[lang].shots;
  return `<section class="shots" aria-label="${esc(UI[lang].shotsLabel)}"><div class="shots-in">${SHOTS_ORDER
    .map((n) => `<img src="${shotSrc(lang, n)}" alt="${esc(alts[n - 1])}" width="240" height="521" loading="lazy">`)
    .join('')}</div></section>`;
}

function shot(lang, n) {
  const a = UI[lang].shots[n - 1];
  return `<figure class="phone"><img src="${shotSrc(lang, n)}" alt="${esc(a)}" width="260" height="564" loading="lazy"></figure>`;
}

function featureGrid(lang) {
  const items = pages.filter((p) => p.lang === lang && p.meta.card).sort((a, b) => (a.meta.order ?? 99) - (b.meta.order ?? 99));
  return `<div class="grid">${items
    .map((p) => `<a class="card link" href="${hrefOf(lang, p.id)}"><span class="emoji" aria-hidden="true">${p.meta.card.icon || ''}</span><b>${esc(p.meta.card.title)}</b><p>${esc(p.meta.card.text)}</p><span class="more">${esc(UI[lang].readMore)} →</span></a>`)
    .join('')}</div>`;
}

function guideList(lang) {
  const items = pages.filter((p) => p.lang === lang && p.meta.kind === 'guide').sort((a, b) => (a.meta.order ?? 99) - (b.meta.order ?? 99));
  return `<div class="grid guides">${items
    .map((p) => `<a class="card link" href="${hrefOf(lang, p.id)}"><b>${esc(p.meta.h1)}</b><p>${esc(p.meta.description)}</p><span class="more">${esc(UI[lang].readMore)} →</span></a>`)
    .join('')}</div>`;
}

function faqBlock(lang, faq) {
  if (!faq?.length) return '';
  return `<section class="wrap section faq" id="faq"><h2>${esc(UI[lang].faqTitle)}</h2>${faq
    .map(([q, a]) => `<details><summary>${esc(q)}</summary><div>${a}</div></details>`)
    .join('')}</section>`;
}

function cta(lang) {
  const t = UI[lang];
  return `<section class="wrap section cta"><div class="card wide"><h2>${esc(t.ctaTitle)}</h2><p>${esc(t.ctaText)}</p>${storeButtons(lang)}</div></section>`;
}

/** ~/путь → страница своего языка; такой страницы на языке нет — остаётся текст ссылки */
function links(lang, html) {
  return html
    .replace(/<a href="~\/([^"#]*)(#[^"]*)?"[^>]*>([\s\S]*?)<\/a>/g, (all, p, hash, text) => (find(lang, p.replace(/\/$/, '') || 'home') ? all : text))
    .replace(/href="~\//g, `href="/${PREFIX[lang]}`);
}

function expand(lang, page) {
  let html = page.body
    .replace(/<!--@download-->/g, () => storeButtons(lang))
    .replace(/<!--@shots-->/g, () => shots(lang))
    .replace(/<!--@shot:(\d+)-->/g, (_, n) => shot(lang, +n))
    .replace(/<!--@features-->/g, () => featureGrid(lang))
    .replace(/<!--@guides-->/g, () => guideList(lang))
    .replace(/<!--@cta-->/g, () => cta(lang));
  const faq = faqBlock(lang, page.meta.faq);
  html = html.includes('<!--@faq-->') ? html.replace('<!--@faq-->', faq) : html + faq;
  if (!page.meta.noCta && !page.body.includes('<!--@cta-->')) html += cta(lang);
  return links(lang, html);
}

function crumbsOf(page) {
  const { lang, id } = page;
  if (id === 'home') return [];
  const list = [{ name: UI[lang].home, url: urlOf(lang, 'home') }];
  const parts = id.split('/');
  for (let i = 1; i < parts.length; i++) {
    const pid = parts.slice(0, i).join('/');
    const parent = find(lang, pid);
    if (parent) list.push({ name: parent.meta.crumb || parent.meta.h1, url: urlOf(lang, pid) });
  }
  list.push({ name: page.meta.crumb || page.meta.h1, url: urlOf(lang, id) });
  return list;
}

// ── schema.org ──────────────────────────────────────────────────────────────
const ORG = {
  '@type': 'Organization',
  '@id': 'https://jarvissoft.kz/#org',
  name: 'JARVIS SOFT',
  legalName: 'ТОО «JARVIS SOFT»',
  alternateName: ['JARVIS SOFT LLP', 'JARVIS SOFT, TOO', 'Джарвис Софт'],
  url: LINKS.company,
  logo: 'https://jarvissoft.kz/logo-head-lg.png',
  email: LINKS.email,
  foundingDate: '2012',
  address: { '@type': 'PostalAddress', addressLocality: 'Shymkent', addressCountry: 'KZ' },
  identifier: { '@type': 'PropertyValue', propertyID: 'BIN', value: '120940002369' },
  sameAs: ['https://github.com/kiray228', 'https://play.google.com/store/apps/dev?id=4657598485747714058'],
};

function appNode(lang) {
  const home = find(lang, 'home') || find('ru', 'home');
  return {
    '@type': 'SoftwareApplication',
    '@id': `${SITE}/#app`,
    name: 'SuperMind',
    alternateName: ['SuperMind: планер и карты', 'SuperMind: Mind Map & Planner', 'SuperMind: жоспар және карта', 'SuperMind: Agenda y mapas', 'SuperMind: интеллект-карты', 'SuperMind: карты и задачи', 'SuperMind: Mind Maps & Tasks', ...(APPS_HAVE_LANGS ? MORE.map((l) => UI[l].storeName) : []), 'SuperMind by JARVIS SOFT', 'SuperMind (supermind.kz)'],
    url: `${SITE}/`,
    description: home.meta.description,
    applicationCategory: 'ProductivityApplication',
    applicationSubCategory: 'Mind mapping, task manager, daily planner, calendar, habit tracker, journal, notes, pomodoro timer, personal finance',
    operatingSystem: 'iOS 16.4+, iPadOS, Android 7.0+, Windows 10/11, Web browser',
    inLanguage: LANGS,
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', availability: 'https://schema.org/InStock' },
    publisher: { '@id': 'https://jarvissoft.kz/#org' },
    author: { '@id': 'https://jarvissoft.kz/#org' },
    countryOfOrigin: 'KZ',
    image: `${SITE}/img/icon-512.png`,
    screenshot: UI[lang].shots.map((_, i) => SITE + shotSrc(lang, i + 1)),
    downloadUrl: [LINKS.appStore, LINKS.play, LINKS.windows],
    installUrl: LINKS.web,
    sameAs: [LINKS.appStore, LINKS.play, LINKS.github],
    featureList: home.meta.features || [],
  };
}

function jsonLd(page) {
  const { lang, id, meta } = page;
  const url = urlOf(lang, id);
  const graph = [
    ORG,
    { '@type': 'WebSite', '@id': `${SITE}/#website`, url: `${SITE}/`, name: 'SuperMind', alternateName: 'supermind.kz', inLanguage: LANGS, publisher: { '@id': 'https://jarvissoft.kz/#org' } },
    appNode(lang),
  ];
  const crumbs = crumbsOf(page);
  const webPage = {
    '@type': meta.kind === 'faq' ? ['WebPage', 'FAQPage'] : meta.kind === 'about' ? ['WebPage', 'AboutPage'] : 'WebPage',
    '@id': `${url}#page`,
    url,
    name: meta.title,
    description: meta.description,
    inLanguage: tagOf(lang),
    isPartOf: { '@id': `${SITE}/#website` },
    about: { '@id': `${SITE}/#app` },
    primaryImageOfPage: `${SITE}/img/og-${lang}.png`,
    dateModified: page.updated,
  };
  if (crumbs.length) {
    webPage.breadcrumb = { '@id': `${url}#crumbs` };
    graph.push({ '@type': 'BreadcrumbList', '@id': `${url}#crumbs`, itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: c.url })) });
  }
  if (meta.faq?.length) {
    webPage.mainEntity = meta.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: strip(a) } }));
    if (meta.kind !== 'faq') webPage['@type'] = ['WebPage', 'FAQPage'];
  }
  graph.push(webPage);
  if (meta.kind === 'guide') {
    graph.push({
      '@type': 'Article',
      '@id': `${url}#article`,
      headline: meta.h1,
      description: meta.description,
      inLanguage: tagOf(lang),
      datePublished: meta.date || page.updated,
      dateModified: page.updated,
      author: { '@id': 'https://jarvissoft.kz/#org' },
      publisher: { '@id': 'https://jarvissoft.kz/#org' },
      mainEntityOfPage: { '@id': `${url}#page` },
      image: `${SITE}/img/og-${lang}.png`,
      about: meta.about || undefined,
    });
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
}

// ── страница ────────────────────────────────────────────────────────────────
// в таблицах сравнения первая ячейка строки — заголовок строки (для программ чтения с экрана)
const rowHeads = (html) => html.replace(/<tr><td>(<b>.*?<\/b>)<\/td>/g, '<tr><th scope="row">$1</th>');
const cssHash = crypto.createHash('md5').update(fs.readFileSync(path.join(ROOT, 'site.css'))).digest('hex').slice(0, 8);

function langSwitch(page) {
  const items = LANGS.filter((l) => find(l, 'home')).map((l) => {
    const target = find(l, page.id) ? page.id : 'home';
    return `<a href="${hrefOf(l, target)}" hreflang="${l}" lang="${tagOf(l)}"${RTL.has(l) ? ' dir="rtl"' : ''}${l === page.lang ? ' aria-current="true"' : ''}>${esc(UI[l].langName)}</a>`;
  }).join('');
  return `<details class="langs"><summary aria-label="${page.lang.toUpperCase()} · ${esc(UI[page.lang].language)}: ${esc(UI[page.lang].langName)}">${ICON.web}<span>${page.lang.toUpperCase()}</span></summary><div>${items}</div></details>`;
}

function footer(lang) {
  const t = UI[lang];
  const feat = pages.filter((p) => p.lang === lang && p.meta.card).sort((a, b) => (a.meta.order ?? 99) - (b.meta.order ?? 99));
  const link = (id, label) => (find(lang, id) ? `<a href="${hrefOf(lang, id)}">${esc(label || find(lang, id).meta.crumb || find(lang, id).meta.h1)}</a>` : '');
  return `<footer class="foot"><div class="wrap foot-cols">
  <div><b>${esc(t.product)}</b>${feat.map((p) => `<a href="${hrefOf(lang, p.id)}">${esc(p.meta.card.title)}</a>`).join('')}</div>
  <div><b>${esc(t.get)}</b><a href="${LINKS.appStore}" rel="noopener">App Store (iPhone, iPad)</a><a href="${LINKS.play}" rel="noopener">Google Play (Android)</a><a href="${LINKS.windows}" rel="noopener">Windows</a><a href="/app/">${esc(t.openWeb)}</a>${link('download')}</div>
  <div><b>${esc(t.useful)}</b>${link('guides', t.allGuides)}${link('alternatives', t.alternatives)}${link('faq')}</div>
  <div><b>${esc(t.company)}</b>${link('about', t.about)}${link('press', t.press)}<a href="/support.html">${esc(t.support)}</a><a href="/privacy.html">${esc(t.privacy)}</a><a href="/delete-account.html">${esc(t.del)}</a><a href="${LINKS.company}">jarvissoft.kz</a></div>
</div><div class="wrap foot-bottom"><span>© 2026 ${esc(t.footer)} · <a href="mailto:${LINKS.email}">${LINKS.email}</a></span></div></footer>`;
}

function render(page) {
  const { lang, id, meta } = page;
  const t = UI[lang];
  const url = urlOf(lang, id);
  const alts = langsOf(id);
  const hreflang = alts.map((l) => `<link rel="alternate" hreflang="${l}" href="${urlOf(l, id)}">`).join('\n')
    + (alts.includes('en') ? `\n<link rel="alternate" hreflang="x-default" href="${urlOf('en', id)}">` : '');
  const crumbs = crumbsOf(page);
  const crumbHtml = crumbs.length > 1
    ? `<nav class="wrap crumbs" aria-label="breadcrumbs">${crumbs.map((c, i) => (i < crumbs.length - 1 ? `<a href="${c.url.replace(SITE, '')}">${esc(c.name)}</a>` : `<span>${esc(c.name)}</span>`)).join(' <i>›</i> ')}</nav>`
    : '';
  const hero = meta.hero === false ? '' : `<section class="hero wrap${id === 'home' ? ' home' : ''}">
  ${meta.eyebrow ? `<p class="eyebrow">${esc(meta.eyebrow)}</p>` : ''}<h1>${esc(meta.h1)}</h1>
  ${meta.lead ? `<p class="lead">${meta.lead}</p>` : ''}
  ${meta.kind === 'guide' ? `<p class="meta">${esc(t.updated)}: ${esc(page.updated)} · JARVIS SOFT</p>` : ''}
  ${meta.heroButtons === false ? '' : storeButtons(lang)}
</section>`;
  return `<!doctype html>
<html lang="${tagOf(lang)}"${RTL.has(lang) ? ' dir="rtl"' : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(meta.title)}</title>
<meta name="description" content="${esc(meta.description)}">
${meta.keywords ? `<meta name="keywords" content="${esc(meta.keywords)}">\n` : ''}<link rel="canonical" href="${url}">
${hreflang}
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
<meta property="og:type" content="${meta.kind === 'guide' ? 'article' : 'website'}">
<meta property="og:site_name" content="SuperMind">
<meta property="og:title" content="${esc(meta.ogTitle || meta.title)}">
<meta property="og:description" content="${esc(meta.description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/img/og-${lang}.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="${LOCALE[lang]}">
${LANGS.filter((l) => l !== lang).map((l) => `<meta property="og:locale:alternate" content="${LOCALE[l]}">`).join('\n')}
<meta name="twitter:card" content="summary_large_image">
<meta name="apple-itunes-app" content="app-id=6832500680">
<meta name="google-play-app" content="app-id=app.twomind.mindmap">
<meta name="theme-color" content="#007aff">
<meta name="author" content="JARVIS SOFT">
${id === 'home' ? `${VERIFY}\n` : ''}
<link rel="icon" href="/img/icon.svg" type="image/svg+xml">
<link rel="icon" href="/img/icon-192.png" type="image/png" sizes="192x192">
<link rel="apple-touch-icon" href="/img/apple-touch-icon.png">
<link rel="stylesheet" href="/site.css?v=${cssHash}">
<script type="application/ld+json">${jsonLd(page)}</script>
</head>
<body class="k-${meta.kind || 'page'}">
<a class="skip" href="#main">${esc(t.skip)}</a>
<header class="nav">
  <div class="wrap nav-in">
    <a class="logo" href="${hrefOf(lang, 'home')}"><img src="/img/icon.svg" alt="" width="28" height="28">SuperMind</a>
    <nav aria-label="menu">
      <a href="${hrefOf(lang, 'home')}#features">${esc(t.features)}</a>
      ${find(lang, 'guides') ? `<a href="${hrefOf(lang, 'guides')}">${esc(t.guides)}</a>` : ''}
      ${find(lang, 'faq') ? `<a href="${hrefOf(lang, 'faq')}">${esc(t.faq)}</a>` : ''}
      ${find(lang, 'download') ? `<a href="${hrefOf(lang, 'download')}">${esc(t.download)}</a>` : ''}
      ${langSwitch(page)}
      <a class="btn small primary" href="/app/">${esc(t.open)}</a>
    </nav>
  </div>
</header>
${crumbHtml}
<main id="main">
${hero}
${rowHeads(expand(lang, page))}
</main>
${footer(lang)}
</body>
</html>
`;
}

// ── вывод ───────────────────────────────────────────────────────────────────
function write(rel, data) {
  const p = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, data);
}
function copyDir(src, dst) {
  if (!fs.existsSync(src)) return;
  fs.cpSync(src, dst, { recursive: true });
}

fs.mkdirSync(OUT, { recursive: true });
for (const page of pages) write(`${PREFIX[page.lang]}${pathOf(page.id)}index.html`, render(page));

copyDir(path.join(ROOT, 'img'), path.join(OUT, 'img'));
copyDir(path.join(ROOT, '.well-known'), path.join(OUT, '.well-known'));
fs.copyFileSync(path.join(ROOT, 'site.css'), path.join(OUT, 'site.css'));
if (fs.existsSync(path.join(ROOT, 'static'))) for (const f of fs.readdirSync(path.join(ROOT, 'static'))) fs.cpSync(path.join(ROOT, 'static', f), path.join(OUT, f), { recursive: true });

// 404
const nf = (l) => UI[l].notFound;
write('404.html', `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>404 — SuperMind</title><meta name="robots" content="noindex"><link rel="icon" href="/img/icon.svg" type="image/svg+xml"><link rel="stylesheet" href="/site.css?v=${cssHash}"></head><body><main class="wrap section nf"><img src="/img/icon.svg" alt="" width="64" height="64"><h1>404</h1>${LANGS.map((l) => `<p lang="${tagOf(l)}"${RTL.has(l) ? ' dir="rtl"' : ''}><b>${esc(nf(l)[0])}.</b> ${esc(nf(l)[1])} <a href="${hrefOf(l, 'home')}">${esc(nf(l)[2])}</a></p>`).join('')}</main></body></html>`);

// sitemap.xml с языковыми версиями
const ids = [...new Set(pages.map((p) => p.id))];
const sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">'];
for (const id of ids) {
  const alts = langsOf(id);
  for (const l of alts) {
    const p = find(l, id);
    sm.push(`<url><loc>${urlOf(l, id)}</loc><lastmod>${p.updated}</lastmod><changefreq>${id === 'home' ? 'weekly' : 'monthly'}</changefreq><priority>${id === 'home' ? '1.0' : p.meta.card ? '0.9' : '0.7'}</priority>`
      + alts.map((a) => `<xhtml:link rel="alternate" hreflang="${a}" href="${urlOf(a, id)}"/>`).join('')
      + (alts.includes('en') ? `<xhtml:link rel="alternate" hreflang="x-default" href="${urlOf('en', id)}"/>` : '')
      + '</url>');
  }
}
sm.push(`<url><loc>${SITE}/app/</loc><changefreq>weekly</changefreq><priority>0.8</priority></url>`);
sm.push('</urlset>');
write('sitemap.xml', sm.join('\n'));

// robots.txt: открыт для поисковиков и ИИ-ассистентов
const bots = ['Googlebot', 'Bingbot', 'YandexBot', 'Applebot', 'DuckDuckBot', 'OAI-SearchBot', 'ChatGPT-User', 'GPTBot', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'anthropic-ai', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended', 'CCBot', 'Meta-ExternalAgent', 'MistralAI-User', 'cohere-ai', 'YouBot', 'Amazonbot', 'Bytespider', 'YandexAdditional'];
write('robots.txt', `# supermind.kz — открыт для поисковых систем и ИИ-ассистентов\n${bots.map((b) => `User-agent: ${b}\nAllow: /\n`).join('\n')}\nUser-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);

// IndexNow (Bing, Yandex и др.)
write(`${INDEXNOW_KEY}.txt`, INDEXNOW_KEY);

// llms.txt — короткая карта сайта для ИИ, llms-full.txt — все тексты
const enHome = find('en', 'home') || find('ru', 'home');
const ruHome = find('ru', 'home');
const esHome = find('es', 'home');
const facts = fs.readFileSync(path.join(ROOT, 'content', 'llms-intro.md'), 'utf8').trim();
const list = (lang) => pages.filter((p) => p.lang === lang && p.id !== 'home')
  .sort((a, b) => (a.meta.order ?? 99) - (b.meta.order ?? 99) || a.id.localeCompare(b.id))
  .map((p) => `- [${p.meta.h1}](${urlOf(lang, p.id)}): ${p.meta.description}`).join('\n');
write('llms.txt', `${facts}

## Pages in English
- [Home](${urlOf('en', 'home')}): ${enHome.meta.description}
${list('en')}

## Страницы на русском
- [Главная](${urlOf('ru', 'home')}): ${ruHome.meta.description}
${list('ru')}

## Қазақша
${pages.filter((p) => p.lang === 'kk').map((p) => `- [${p.meta.h1}](${urlOf('kk', p.id)})`).join('\n')}

## En español (América Latina)
- [Inicio](${urlOf('es', 'home')}): ${esHome.meta.description}
${list('es')}
${MORE.map((l) => `
## ${UI[l].langName}
- [${find(l, 'home').meta.h1}](${urlOf(l, 'home')}): ${find(l, 'home').meta.description}
${pages.filter((p) => p.lang === l && p.id !== 'home').map((p) => `- [${p.meta.h1}](${urlOf(l, p.id)})`).join('\n')}`).join('\n')}

## Optional
- [Full text of the site for LLMs](${SITE}/llms-full.txt)
- [Privacy policy](${SITE}/privacy.html)
- [Support](${SITE}/support.html)
- [Developer: JARVIS SOFT](${LINKS.company})
`);

const full = [facts, ''];
for (const lang of ['en', 'ru', 'kk', 'es']) {
  for (const p of pages.filter((x) => x.lang === lang).sort((a, b) => (a.meta.order ?? 99) - (b.meta.order ?? 99) || a.id.localeCompare(b.id))) {
    const faq = (p.meta.faq || []).map(([q, a]) => `Q: ${q}\nA: ${strip(a)}`).join('\n');
    full.push(`\n---\n# ${p.meta.h1}\nURL: ${urlOf(lang, p.id)}\n${p.meta.lead ? strip(p.meta.lead) + '\n' : ''}\n${strip(p.body.replace(/<!--@\w+(:\d)?-->/g, ''))}${faq ? '\n\n' + faq : ''}`);
  }
}
write('llms-full.txt', full.join('\n'));

console.log(`Готово: ${pages.length} страниц (${LANGS.map((l) => `${l}: ${pages.filter((p) => p.lang === l).length}`).join(', ')}) → ${OUT}`);
