/**
 * RADAR360 — Módulo de UI v2
 * Añade: TRM ticker dinámico, sostenibilidad, demo badge
 */

import { CATEGORIES, ESENTTIA_KEYWORDS } from './feeds.js';
import { timeAgo, formatDate } from './parser.js';

// ─── SKELETON ────────────────────────────────────────────────────────────────
function renderSkeletons(containerId, count = 6) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = Array(count).fill(0).map(() => `
    <div class="news-card skeleton-card">
      <div class="skeleton skeleton-badge"></div>
      <div class="skeleton skeleton-title"></div>
      <div class="skeleton skeleton-title" style="width:75%"></div>
      <div class="skeleton skeleton-text"></div>
      <div class="skeleton skeleton-text" style="width:60%"></div>
      <div class="skeleton skeleton-meta"></div>
    </div>
  `).join('');
}

// ─── NEWS GRID ────────────────────────────────────────────────────────────────
function renderNewsGrid(newsItems, containerId = 'news-grid', category = 'all') {
  const container = document.getElementById(containerId);
  if (!container) return;

  const filtered = category === 'all'
    ? newsItems
    : newsItems.filter(n => n.category === category);

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📭</div>
        <h3>Sin noticias disponibles</h3>
        <p>No hay artículos para esta categoría.<br>Intente refrescar el dashboard.</p>
      </div>`;
    return;
  }

  const priority = filtered.filter(n => n.isHighPriority && !n.isDemo).slice(0, 3);
  const regular  = filtered.filter(n => !(n.isHighPriority && !n.isDemo) || priority.length === 0);

  let html = '';
  if (priority.length > 0 && category === 'all') {
    html += `<div class="priority-strip"><span class="priority-label">⭐ Alta Relevancia Esenttia</span></div>`;
    html += priority.map(item => renderCard(item, true)).join('');
  }
  html += regular.map(item => renderCard(item, false)).join('');
  container.innerHTML = html;

  requestAnimationFrame(() => {
    container.querySelectorAll('.news-card').forEach((card, i) => {
      card.style.animationDelay = `${i * 35}ms`;
      card.classList.add('card-appear');
    });
  });
}

// ─── NEWS CARD ────────────────────────────────────────────────────────────────
function renderCard(item, isPriority = false) {
  const cat      = CATEGORIES[item.category];
  const catColor = cat?.color || '#00d4ff';
  const catLabel = cat?.label || item.category;
  const catIcon  = cat?.icon  || '📰';
  const ago      = timeAgo(item.timestamp);
  const dateStr  = formatDate(item.timestamp);
  const isDemo   = item.isDemo === true;

  const highlightedTitle   = highlightKeywords(item.title);
  const highlightedSummary = highlightKeywords(item.summary);

  return `
    <article class="news-card ${isPriority ? 'news-card--priority' : ''} ${isDemo ? 'news-card--demo' : ''}"
             onclick="window.open('${escapeAttr(item.link)}', '_blank')"
             title="${escapeAttr(item.title)}"
             data-category="${item.category}"
             data-id="${item.id}">
      ${item.image ? `
        <div class="card-image-wrap">
          <img src="${escapeAttr(item.image)}" alt="" class="card-image" loading="lazy"
               onerror="this.parentElement.style.display='none'">
        </div>` : ''}
      <div class="card-body">
        <div class="card-meta-top">
          <span class="category-badge" style="--cat-color:${catColor}">${catIcon} ${catLabel}</span>
          ${isPriority ? '<span class="priority-badge">★ Relevante</span>' : ''}
          ${isDemo    ? '<span class="demo-badge">Referencia</span>'      : ''}
        </div>
        <h3 class="card-title">${highlightedTitle}</h3>
        ${item.summary ? `<p class="card-summary">${highlightedSummary}</p>` : ''}
        <div class="card-footer">
          <span class="source-badge">${escapeHtml(item.source)}</span>
          <span class="time-badge" title="${dateStr}">🕐 ${ago}</span>
        </div>
      </div>
    </article>`;
}

// ─── TABS ─────────────────────────────────────────────────────────────────────
function renderCategoryTabs(newsItems, activeCategory = 'all') {
  const container = document.getElementById('category-tabs');
  if (!container) return;

  const counts = { all: newsItems.length };
  Object.keys(CATEGORIES).forEach(cat => {
    counts[cat] = newsItems.filter(n => n.category === cat).length;
  });

  const tabs = [
    { id: 'all', label: 'Todos', icon: '🌐' },
    ...Object.values(CATEGORIES)
  ];

  container.innerHTML = tabs.map(tab => {
    const count    = counts[tab.id] || 0;
    const isActive = tab.id === activeCategory;
    return `
      <button class="tab-btn ${isActive ? 'tab-btn--active' : ''}"
              data-category="${tab.id}"
              onclick="window.setCategory('${tab.id}')"
              aria-selected="${isActive}"
              role="tab">
        <span class="tab-icon">${tab.icon}</span>
        <span class="tab-label">${tab.label}</span>
        ${count > 0 ? `<span class="tab-count">${count}</span>` : ''}
      </button>`;
  }).join('');
}

// ─── KPI STRIP ────────────────────────────────────────────────────────────────
function renderKPIStrip(newsItems) {
  const kpiEl = document.getElementById('kpi-strip');
  if (!kpiEl) return;

  const totalSources = new Set(newsItems.map(n => n.sourceId)).size;
  const totalNews    = newsItems.length;
  const highPriority = newsItems.filter(n => n.isHighPriority && !n.isDemo).length;
  const lastHour     = newsItems.filter(n => !n.isDemo && Date.now() - n.timestamp < 3_600_000).length;
  const realNews     = newsItems.filter(n => !n.isDemo).length;

  kpiEl.innerHTML = `
    <div class="kpi-item">
      <span class="kpi-value">${totalNews}</span>
      <span class="kpi-label">Artículos</span>
    </div>
    <div class="kpi-divider"></div>
    <div class="kpi-item">
      <span class="kpi-value kpi-cyan">${realNews}</span>
      <span class="kpi-label">En vivo</span>
    </div>
    <div class="kpi-divider"></div>
    <div class="kpi-item">
      <span class="kpi-value kpi-accent">${highPriority}</span>
      <span class="kpi-label">Alta relevancia</span>
    </div>
    <div class="kpi-divider"></div>
    <div class="kpi-item">
      <span class="kpi-value">${totalSources}</span>
      <span class="kpi-label">Fuentes</span>
    </div>
    <div class="kpi-divider"></div>
    <div class="kpi-item">
      <span class="kpi-value kpi-green">${lastHour}</span>
      <span class="kpi-label">Última hora</span>
    </div>`;
}

// ─── SOURCE STATUS SIDEBAR ────────────────────────────────────────────────────
function renderSourceStatus(results) {
  const container = document.getElementById('source-status');
  if (!container) return;

  const sorted = [...results].sort((a, b) => {
    if (a.status === 'ok' && b.status !== 'ok') return -1;
    if (a.status !== 'ok' && b.status === 'ok') return 1;
    return b.count - a.count;
  });

  container.innerHTML = sorted.map(r => {
    const isOk  = r.status === 'ok' && r.count > 0;
    const isPending = r.status === 'pending';
    const icon  = isPending ? '⏳' : (isOk ? '✅' : '❌');
    const countLabel = isPending ? '...' : (isOk ? r.count : '—');
    const rowClass = isPending ? 'source-pending' : (isOk ? 'source-ok' : 'source-err');
    return `
      <div class="source-row ${rowClass}" title="${r.error || ''}">
        <span class="source-icon">${icon}</span>
        <span class="source-name">${r.name}</span>
        <span class="source-count">${countLabel}</span>
      </div>`;
  }).join('');
}

// ─── TRM TICKER UPDATE ────────────────────────────────────────────────────────
function updateTickerTRM(elementId, value, date) {
  const el = document.getElementById(elementId);
  if (!el) return;
  el.textContent = value;
  el.classList.add('ticker-updated');
  // Mostrar fecha de vigencia si existe
  const parent = el.closest('.ticker-item');
  if (parent && date) {
    const subEl = parent.querySelector('.ticker-date');
    if (subEl) subEl.textContent = date;
  }
}

// ─── LAST UPDATE ─────────────────────────────────────────────────────────────
function renderLastUpdate(timestamp) {
  const el = document.getElementById('last-update');
  if (!el) return;
  if (!timestamp) { el.textContent = 'Nunca'; return; }
  el.textContent = new Date(timestamp).toLocaleString('es-CO', {
    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
  });
}

// ─── LOADING ──────────────────────────────────────────────────────────────────
function setLoadingState(loading) {
  const btn       = document.getElementById('refresh-btn');
  const indicator = document.getElementById('live-indicator');
  if (btn) {
    btn.disabled = loading;
    btn.innerHTML = loading
      ? '<span class="btn-spinner"></span> Actualizando...'
      : '🔄 Actualizar';
  }
  if (indicator) {
    indicator.className = loading ? 'live-dot live-dot--loading' : 'live-dot';
  }
}

// ─── SEARCH ──────────────────────────────────────────────────────────────────
function filterCards(searchTerm) {
  const cards = document.querySelectorAll('.news-card');
  const term  = searchTerm.toLowerCase();
  let visible = 0;
  cards.forEach(card => {
    const text   = card.textContent.toLowerCase();
    const show   = term === '' || text.includes(term);
    card.style.display = show ? '' : 'none';
    if (show) visible++;
  });
  // Ocultar priority strip si no hay cards visibles
  const strip = document.querySelector('.priority-strip');
  if (strip) strip.style.display = visible === 0 ? 'none' : '';
}

// ─── TOAST ────────────────────────────────────────────────────────────────────
function showToast(message, type = 'info', duration = 4000) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const id    = `toast-${Date.now()}`;
  const icons = { info: 'ℹ️', success: '✅', error: '❌', warning: '⚠️' };
  const toast = document.createElement('div');
  toast.className = `toast toast--${type}`;
  toast.id = id;
  toast.innerHTML = `
    <span class="toast-icon">${icons[type]}</span>
    <span class="toast-msg">${escapeHtml(message)}</span>
    <button class="toast-close" onclick="document.getElementById('${id}')?.remove()">×</button>`;
  container.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add('toast--visible'));
  setTimeout(() => {
    toast.classList.remove('toast--visible');
    setTimeout(() => toast.remove(), 350);
  }, duration);
}

// ─── HELPERS ─────────────────────────────────────────────────────────────────
function highlightKeywords(text) {
  if (!text) return '';
  let result = escapeHtml(text);
  ESENTTIA_KEYWORDS.forEach(kw => {
    const regex = new RegExp(`(${escapeRegex(kw)})`, 'gi');
    result = result.replace(regex, '<mark class="kw-highlight">$1</mark>');
  });
  return result;
}

function escapeHtml(str) {
  const d = document.createElement('div');
  d.appendChild(document.createTextNode(str || ''));
  return d.innerHTML;
}

function escapeAttr(str) {
  return (str || '').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export {
  renderSkeletons, renderNewsGrid, renderCategoryTabs,
  renderKPIStrip, renderSourceStatus, renderLastUpdate,
  showToast, setLoadingState, filterCards, updateTickerTRM
};
