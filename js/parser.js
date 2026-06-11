/**
 * RADAR360 — Parser de RSS y Normalizador de Noticias
 */

import { getRelevanceScore } from './feeds.js';

/**
 * Parsea un string XML RSS y retorna array de NewsItems normalizados
 */
function parseRSS(xmlString, feedConfig) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlString, 'application/xml');

  // Detectar error de parseo
  const parseError = doc.querySelector('parsererror');
  if (parseError) {
    console.warn(`[Parser] Error XML en feed ${feedConfig.name}`);
    return [];
  }

  const items = doc.querySelectorAll('item');
  const entries = doc.querySelectorAll('entry'); // Atom feeds
  const nodeList = items.length > 0 ? items : entries;

  const results = [];

  nodeList.forEach((item, index) => {
    if (index >= 15) return; // Máximo 15 items por feed

    const title = extractText(item, ['title']);
    const link = extractLink(item);
    const description = extractText(item, ['description', 'summary', 'content:encoded', 'content']);
    const pubDate = extractDate(item);
    const imageUrl = extractImage(item, xmlString);

    if (!title || !link) return;

    const cleanDesc = stripHtml(description).substring(0, 280);
    const fullText = `${title} ${cleanDesc}`;
    const relevance = getRelevanceScore(fullText);

    results.push({
      id: generateId(feedConfig.id, link),
      title: decodeEntities(title.trim()),
      summary: cleanDesc,
      link,
      pubDate,
      timestamp: parseDate(pubDate),
      source: feedConfig.name,
      sourceId: feedConfig.id,
      category: feedConfig.category,
      image: imageUrl,
      relevance,
      isHighPriority: relevance >= 2,
      icon: feedConfig.icon,
      fetchedAt: Date.now()
    });
  });

  return results.sort((a, b) => b.timestamp - a.timestamp);
}

/** Extrae texto de múltiples posibles selectores */
function extractText(item, selectors) {
  for (const selector of selectors) {
    const el = item.querySelector(selector);
    if (el) {
      return el.textContent || el.innerHTML || '';
    }
  }
  return '';
}

/** Extrae el link del item RSS/Atom */
function extractLink(item) {
  // RSS <link>
  const linkEl = item.querySelector('link');
  if (linkEl) {
    const text = linkEl.textContent.trim();
    if (text.startsWith('http')) return text;
    // Atom: <link href="...">
    const href = linkEl.getAttribute('href');
    if (href && href.startsWith('http')) return href;
  }
  // Fallback: <guid>
  const guid = item.querySelector('guid');
  if (guid) {
    const text = guid.textContent.trim();
    if (text.startsWith('http')) return text;
  }
  return null;
}

/** Extrae la fecha de publicación */
function extractDate(item) {
  const selectors = ['pubDate', 'published', 'updated', 'dc:date'];
  for (const sel of selectors) {
    const el = item.querySelector(sel);
    if (el && el.textContent) return el.textContent.trim();
  }
  return new Date().toISOString();
}

/** Parsea la fecha a timestamp */
function parseDate(dateStr) {
  try {
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? Date.now() : d.getTime();
  } catch {
    return Date.now();
  }
}

/** Extrae imagen del enclosure o media:content */
function extractImage(item, rawXml) {
  // <enclosure url="..." type="image/...">
  const enclosure = item.querySelector('enclosure');
  if (enclosure) {
    const url = enclosure.getAttribute('url');
    const type = enclosure.getAttribute('type') || '';
    if (url && type.startsWith('image')) return url;
  }

  // <media:content url="...">
  const mediaContent = item.querySelector('content');
  if (mediaContent) {
    const url = mediaContent.getAttribute('url');
    if (url && isImageUrl(url)) return url;
  }

  // <media:thumbnail>
  const thumbnail = item.querySelector('thumbnail');
  if (thumbnail) {
    const url = thumbnail.getAttribute('url');
    if (url) return url;
  }

  // Buscar img en el description
  const descEl = item.querySelector('description') || item.querySelector('summary');
  if (descEl) {
    const match = descEl.textContent.match(/https?:\/\/[^\s"'<>]+\.(jpg|jpeg|png|webp)/i);
    if (match) return match[0];
  }

  return null;
}

function isImageUrl(url) {
  return /\.(jpg|jpeg|png|webp|gif)(\?.*)?$/i.test(url);
}

/** Limpia HTML de strings */
function stripHtml(html) {
  if (!html) return '';
  const tmp = document.createElement('div');
  tmp.innerHTML = html;
  return tmp.textContent || tmp.innerText || '';
}

/** Decodifica entidades HTML */
function decodeEntities(str) {
  const tmp = document.createElement('textarea');
  tmp.innerHTML = str;
  return tmp.value;
}

/** Genera un ID único para el item */
function generateId(feedId, link) {
  const hash = link.split('').reduce((acc, char) => {
    return ((acc << 5) - acc) + char.charCodeAt(0);
  }, 0);
  return `${feedId}-${Math.abs(hash)}`;
}

/** Formatea fecha relativa */
function timeAgo(timestamp) {
  const now = Date.now();
  const diff = now - timestamp;
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return 'Justo ahora';
  if (minutes < 60) return `Hace ${minutes}m`;
  if (hours < 24) return `Hace ${hours}h`;
  if (days === 1) return 'Ayer';
  return `Hace ${days} días`;
}

/** Formatea fecha completa */
function formatDate(timestamp) {
  return new Date(timestamp).toLocaleDateString('es-CO', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export { parseRSS, timeAgo, formatDate, stripHtml };
