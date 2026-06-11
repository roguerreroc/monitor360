/**
 * RADAR360 — Gestión de Caché con localStorage
 */

const CACHE_KEY = 'radar360_news_cache';
const LAST_FETCH_KEY = 'radar360_last_fetch';
const CACHE_TTL_MS = 4 * 60 * 60 * 1000; // 4 horas

/**
 * Guarda el array de noticias en localStorage
 */
function saveNews(newsItems) {
  try {
    const payload = {
      items: newsItems,
      savedAt: Date.now()
    };
    localStorage.setItem(CACHE_KEY, JSON.stringify(payload));
    localStorage.setItem(LAST_FETCH_KEY, Date.now().toString());
  } catch (e) {
    console.warn('[Storage] No se pudo guardar en localStorage:', e.message);
  }
}

/**
 * Carga noticias del caché si son válidas (dentro del TTL)
 */
function loadNews() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;

    const payload = JSON.parse(raw);
    const age = Date.now() - payload.savedAt;

    if (age > CACHE_TTL_MS) {
      console.log('[Storage] Caché expirada, se necesita refresh');
      return null;
    }

    console.log(`[Storage] Caché válida (${Math.floor(age / 60000)}m de antigüedad)`);
    return payload.items;
  } catch (e) {
    console.warn('[Storage] Error leyendo caché:', e.message);
    return null;
  }
}

/**
 * Verifica si debe actualizarse hoy a las 7 AM
 * Retorna true si:
 *   - Nunca se ha actualizado
 *   - La última actualización fue ayer o antes
 *   - Son las 7 AM o más tarde y no se ha actualizado hoy
 */
function shouldAutoRefresh() {
  try {
    const lastFetch = parseInt(localStorage.getItem(LAST_FETCH_KEY) || '0', 10);
    if (!lastFetch) return true;

    const now = new Date();
    const lastDate = new Date(lastFetch);

    const isSameDay = (
      now.getFullYear() === lastDate.getFullYear() &&
      now.getMonth() === lastDate.getMonth() &&
      now.getDate() === lastDate.getDate()
    );

    if (!isSameDay) {
      // Diferente día: refrescar si son las 7 AM o más
      const hour = now.getHours();
      return hour >= 7;
    }

    // Mismo día: no refrescar automáticamente (ya se actualizó hoy)
    return false;
  } catch {
    return true;
  }
}

/**
 * Retorna el timestamp de la última actualización formateado
 */
function getLastFetchInfo() {
  try {
    const lastFetch = parseInt(localStorage.getItem(LAST_FETCH_KEY) || '0', 10);
    if (!lastFetch) return null;

    return {
      timestamp: lastFetch,
      date: new Date(lastFetch)
    };
  } catch {
    return null;
  }
}

/**
 * Limpia todo el caché
 */
function clearCache() {
  localStorage.removeItem(CACHE_KEY);
  localStorage.removeItem(LAST_FETCH_KEY);
  console.log('[Storage] Caché eliminada');
}

/**
 * Guarda/recupera estado de filtros activos
 */
function saveFilters(state) {
  localStorage.setItem('radar360_filters', JSON.stringify(state));
}

function loadFilters() {
  try {
    const raw = localStorage.getItem('radar360_filters');
    return raw ? JSON.parse(raw) : { category: 'all', search: '' };
  } catch {
    return { category: 'all', search: '' };
  }
}

export {
  saveNews,
  loadNews,
  shouldAutoRefresh,
  getLastFetchInfo,
  clearCache,
  saveFilters,
  loadFilters
};
