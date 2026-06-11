/**
 * RADAR360 — Orquestador Principal v2
 * Mejoras: TRM USD/EUR, filtro 8 días, multi-proxy, sostenibilidad
 */

import { FEEDS, CATEGORIES, TRM_API, CORS_PROXIES, getRelevanceScore } from './feeds.js';
import { parseRSS } from './parser.js';
import {
  saveNews, loadNews, shouldAutoRefresh,
  getLastFetchInfo, saveFilters, loadFilters, clearCache
} from './storage.js';
import {
  renderSkeletons, renderNewsGrid, renderCategoryTabs,
  renderKPIStrip, renderSourceStatus, renderLastUpdate,
  showToast, setLoadingState, filterCards, updateTickerTRM
} from './ui.js';

// ─── CONSTANTE: FILTRO 8 DÍAS ─────────────────────────────────────────────────
const EIGHT_DAYS_MS = 8 * 24 * 60 * 60 * 1000;

// Estado global
const STATE = {
  news: [],
  activeCategory: 'all',
  searchTerm: '',
  isLoading: false,
  sourceResults: []
};

// ─── INICIALIZACIÓN ───────────────────────────────────────────────────────────
async function init() {
  console.log('[Radar360] Inicializando...');

  const savedFilters = loadFilters();
  STATE.activeCategory = savedFilters.category || 'all';

  // 1. Verificar caché
  const cached = loadNews();
  if (cached && cached.length > 0) {
    const fresh = filterByAge(cached);
    STATE.news = fresh.sort((a, b) => b.timestamp - a.timestamp);
    renderAll();

    if (shouldAutoRefresh()) {
      showToast('Auto-refresh programado activado...', 'info');
      await fetchAllFeeds();
    }
  } else {
    // Si no hay caché, mostrar skeletons e iniciar la carga
    renderSkeletons('news-grid', 6);
    showToast('Cargando fuentes petroquímicas...', 'info', 4000);
    await fetchAllFeeds();
  }

  // 2. Cargar TRM en paralelo
  fetchTRM();
  scheduleAutoRefresh();
}

// ─── FILTRO 8 DÍAS ────────────────────────────────────────────────────────────
function filterByAge(items) {
  const cutoff = Date.now() - EIGHT_DAYS_MS;
  return items.filter(item => item.isDemo || item.timestamp >= cutoff);
}

// Helper to fetch JSON with direct call and CORS proxy fallbacks
async function fetchJSONWithFallback(url, timeoutMs = 8000) {
  // Try direct fetch first
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
    if (res.ok) {
      return await res.json();
    }
  } catch (e) {
    console.warn(`[API Direct Fetch Failed] ${url}: ${e.message}. Trying proxies...`);
  }

  // Try proxy fallbacks
  for (let i = 0; i < CORS_PROXIES.length; i++) {
    const proxyUrl = CORS_PROXIES[i](url);
    try {
      const res = await fetch(proxyUrl, { signal: AbortSignal.timeout(timeoutMs) });
      if (res.ok) {
        return await res.json();
      }
    } catch (e) {
      console.warn(`[API Proxy ${i + 1} Failed] ${url}: ${e.message}`);
    }
  }

  throw new Error(`All fetch options failed for ${url}`);
}

// ─── FETCH TRM USD/EUR ────────────────────────────────────────────────────────
async function fetchTRM() {
  try {
    // USD/COP — TRM oficial Colombia
    const data = await fetchJSONWithFallback(TRM_API.usd, 8000);
    if (data && data[0] && data[0].valor) {
      const trm = parseFloat(data[0].valor).toFixed(2);
      const date = data[0].vigenciadesde?.split('T')[0] || '';
      updateTickerTRM('trm-usd', `$${parseFloat(trm).toLocaleString('es-CO')}`, date);
      console.log(`[TRM] USD/COP: ${trm}`);
    }
  } catch (e) {
    console.warn('[TRM] USD fetch falló:', e.message);
  }

  try {
    // EUR/COP — open.er-api.com (CORS nativo, sin proxy, soporta COP ✅)
    const data = await fetchJSONWithFallback(TRM_API.eur, 10000);
    // Estructura: { result: "success", rates: { COP: 4129.5, ... }, time_last_update_utc: "..." }
    if (data && data.result === 'success' && data.rates && data.rates.COP) {
      const eurCop = parseFloat(data.rates.COP).toFixed(2);
      // Extraer fecha de vigencia
      const dateRaw = data.time_last_update_utc || '';
      const dateParts = dateRaw.match(/(\d{1,2} \w{3} \d{4})/);
      const dateLabel = dateParts ? dateParts[1] : '';
      updateTickerTRM('trm-eur', `$${parseFloat(eurCop).toLocaleString('es-CO')}`, dateLabel);
      console.log(`[TRM] EUR/COP: ${eurCop} (${dateLabel})`);
    } else {
      console.warn('[TRM] EUR: respuesta inesperada', data);
    }
  } catch (e) {
    console.warn('[TRM] EUR fetch falló:', e.message);
  }
}

// ─── FETCH CON MULTI-PROXY FALLBACK ──────────────────────────────────────────
async function fetchWithFallback(rssUrl, feedName) {
  const isGoogleNews = rssUrl.includes('news.google.com');

  for (let i = 0; i < CORS_PROXIES.length; i++) {
    const proxyFn = CORS_PROXIES[i];
    const proxyUrl = proxyFn(rssUrl);

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 12000);

      const response = await fetch(proxyUrl, {
        signal: controller.signal,
        headers: { 'Accept': 'application/xml, text/xml, application/rss+xml, */*' }
      });
      clearTimeout(timeoutId);

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const text = await response.text();
      if (!text || text.length < 200) throw new Error('Respuesta demasiado corta');
      if (!text.includes('<item') && !text.includes('<entry')) {
        throw new Error('No contiene ítems RSS/Atom');
      }

      console.log(`[Feed] ✅ ${feedName} (proxy ${i + 1})`);
      return text;
    } catch (err) {
      console.warn(`[Feed] ❌ ${feedName} proxy ${i + 1}: ${err.message}`);
      if (i === CORS_PROXIES.length - 1) throw new Error(`Todos los proxies fallaron: ${err.message}`);
    }
  }
}

// ─── FETCH TODOS LOS FEEDS ────────────────────────────────────────────────────
async function fetchAllFeeds() {
  if (STATE.isLoading) return;

  STATE.isLoading = true;
  setLoadingState(true);

  const startTime = Date.now();
  const BATCH = 5; // feeds en paralelo por lote
  const allNews = [];

  // Initialize all sources to 'pending' state for progressive sidebar updates
  const sourceResults = FEEDS.map(feed => ({
    name: feed.name,
    status: 'pending',
    count: 0,
    error: null
  }));
  renderSourceStatus(sourceResults);

  for (let i = 0; i < FEEDS.length; i += BATCH) {
    const batch = FEEDS.slice(i, i + BATCH);
    const promises = batch.map(feed =>
      fetchWithFallback(feed.rssUrl, feed.name)
        .then(text => ({ feed, text, ok: true }))
        .catch(err => ({ feed, error: err.message, ok: false }))
    );
    const results = await Promise.all(promises);

    results.forEach(({ feed, text, ok, error }) => {
      const idx = sourceResults.findIndex(r => r.name === feed.name);
      if (ok) {
        try {
          const items = parseRSS(text, feed);
          // Filtrar por 8 días
          const fresh = items.filter(item => item.timestamp >= Date.now() - EIGHT_DAYS_MS);
          allNews.push(...fresh);
          if (idx !== -1) {
            sourceResults[idx] = { name: feed.name, status: 'ok', count: fresh.length, total: items.length };
          }
        } catch (e) {
          if (idx !== -1) {
            sourceResults[idx] = { name: feed.name, status: 'error', count: 0, error: `Parse: ${e.message}` };
          }
        }
      } else {
        if (idx !== -1) {
          sourceResults[idx] = { name: feed.name, status: 'error', count: 0, error };
        }
      }
    });

    // Render progressive update to sidebar
    renderSourceStatus(sourceResults);
  }

  // Deduplicar
  const seen = new Set();
  const uniqueNews = allNews.filter(item => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });

  uniqueNews.sort((a, b) => b.timestamp - a.timestamp);

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
  const okCount = sourceResults.filter(r => r.status === 'ok' && r.count > 0).length;

  console.log(`[Radar360] ${uniqueNews.length} artículos (≤8 días) de ${okCount}/${FEEDS.length} fuentes en ${elapsed}s`);

  STATE.news = uniqueNews;
  STATE.sourceResults = sourceResults;
  STATE.isLoading = false;

  if (uniqueNews.length > 0) saveNews(uniqueNews);

  renderAll();
  setLoadingState(false);
  renderSourceStatus(sourceResults);
  renderLastUpdate(Date.now());

  const tipo = uniqueNews.length > 0 ? 'success' : 'warning';
  const msg = uniqueNews.length > 0
    ? `✓ ${uniqueNews.length} artículos (últimos 8 días) de ${okCount} fuentes — ${elapsed}s`
    : `⚠ No se obtuvieron artículos de ninguna fuente.`;
  showToast(msg, tipo);
}

// ─── RENDER PRINCIPAL ─────────────────────────────────────────────────────────
function renderAll() {
  renderCategoryTabs(STATE.news, STATE.activeCategory);
  renderNewsGrid(STATE.news, 'news-grid', STATE.activeCategory);
  renderKPIStrip(STATE.news);
  const lastFetch = getLastFetchInfo();
  if (lastFetch) renderLastUpdate(lastFetch.timestamp);
  document.getElementById('news-grid')?.setAttribute('aria-busy', 'false');
}

// ─── FILTROS ──────────────────────────────────────────────────────────────────
function setCategory(category) {
  STATE.activeCategory = category;
  saveFilters({ category, search: STATE.searchTerm });
  renderCategoryTabs(STATE.news, category);
  renderNewsGrid(STATE.news, 'news-grid', category);
  if (STATE.searchTerm) filterCards(STATE.searchTerm);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function handleSearch(term) {
  STATE.searchTerm = term;
  saveFilters({ category: STATE.activeCategory, search: term });
  filterCards(term);
}

// ─── SCHEDULER 7 AM ──────────────────────────────────────────────────────────
function scheduleAutoRefresh() {
  setInterval(() => {
    if (shouldAutoRefresh() && !STATE.isLoading) {
      console.log('[Radar360] Auto-refresh 7 AM disparado');
      showToast('🌅 Actualización automática 7 AM', 'info');
      fetchAllFeeds();
      fetchTRM();
    }
  }, 60_000);
}

// ─── API GLOBAL ───────────────────────────────────────────────────────────────
window.refreshDashboard = () => { clearCache(); fetchAllFeeds(); fetchTRM(); };
window.setCategory     = (cat) => setCategory(cat);
window.handleSearch    = (term) => handleSearch(term);

// ─── BOOT ─────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  const searchInput = document.getElementById('search-input');
  if (searchInput) {
    let debounce;
    searchInput.addEventListener('input', e => {
      clearTimeout(debounce);
      debounce = setTimeout(() => handleSearch(e.target.value), 300);
    });
    searchInput.addEventListener('keydown', e => {
      if (e.key === 'Escape') { searchInput.value = ''; handleSearch(''); }
    });
  }

  document.getElementById('refresh-btn')
    ?.addEventListener('click', () => { clearCache(); fetchAllFeeds(); fetchTRM(); });

  init();
});
