/**
 * RADAR360 — Configuración de Fuentes RSS (v2 — feeds verificados)
 *
 * ESTRATEGIA:
 *  - Google News RSS: fiable, sin CORS, agrega Reuters/Bloomberg/ICIS/Platts
 *  - EIA RSS: feed oficial verificado ✅
 *  - PlasticsToday RSS: feed directo verificado ✅
 *  - datos.gov.co JSON: TRM oficial Colombia ✅
 *  - Frankfurter API: EUR/USD tasa de cambio ✅
 */

const CATEGORIES = {
  petroquimica: {
    id: 'petroquimica', label: 'Petroquímica', icon: '⚗️',
    color: '#00d4ff', gradient: 'linear-gradient(135deg,#00d4ff22,#0066cc22)'
  },
  commodities: {
    id: 'commodities', label: 'Commodities', icon: '📈',
    color: '#f5a623', gradient: 'linear-gradient(135deg,#f5a62322,#ff660022)'
  },
  colombia: {
    id: 'colombia', label: 'Colombia', icon: '🇨🇴',
    color: '#ffd700', gradient: 'linear-gradient(135deg,#ffd70022,#ff990022)'
  },
  gremios: {
    id: 'gremios', label: 'Gremios', icon: '🏭',
    color: '#a78bfa', gradient: 'linear-gradient(135deg,#a78bfa22,#7c3aed22)'
  },
  competidores: {
    id: 'competidores', label: 'Competidores', icon: '🎯',
    color: '#34d399', gradient: 'linear-gradient(135deg,#34d39922,#05966922)'
  },
  energia: {
    id: 'energia', label: 'Energía', icon: '⚡',
    color: '#fb923c', gradient: 'linear-gradient(135deg,#fb923c22,#dc262622)'
  },
  sostenibilidad: {
    id: 'sostenibilidad', label: 'Sostenibilidad', icon: '♻️',
    color: '#4ade80', gradient: 'linear-gradient(135deg,#4ade8022,#16a34a22)'
  }
};

// ─── FEEDS VERIFICADOS Y ACTIVOS ──────────────────────────────────────────────
// Google News RSS: permite buscar por keywords en cualquier idioma.
// Agrega cobertura de Reuters, Bloomberg, S&P Platts, ICIS, Argus, etc.

const GNEWS = (q, hl = 'en-US', gl = 'US', ceid = 'US:en') =>
  `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=${hl}&gl=${gl}&ceid=${ceid}`;

const FEEDS = [

  // ─── PETROQUÍMICA ────────────────────────────────────────────────────────
  {
    id: 'pt-rss',
    name: 'PlasticsToday',
    category: 'petroquimica',
    url: 'https://www.plasticstoday.com',
    rssUrl: 'https://www.plasticstoday.com/rss.xml',         // ✅ VERIFICADO
    icon: 'PT', priority: 1,
    keywords: ['resin', 'polymer', 'PP', 'PE', 'PVC', 'injection']
  },
  {
    id: 'gnews-pp-global',
    name: 'Polipropileno Global',
    category: 'petroquimica',
    url: 'https://news.google.com',
    rssUrl: GNEWS('polypropylene resin price petrochemical'),  // ✅ Google News
    icon: '🗞', priority: 1,
    keywords: ['polypropylene', 'PP', 'resin', 'petrochemical', 'price']
  },
  {
    id: 'gnews-resinas-latam',
    name: 'Resinas LATAM',
    category: 'petroquimica',
    url: 'https://news.google.com',
    rssUrl: GNEWS('petroquimica plasticos propileno polipropileno precio', 'es-419', 'US', 'US:es-419'),
    icon: '🗞', priority: 1,
    keywords: ['polipropileno', 'propileno', 'petroquímica', 'resina', 'precio']
  },
  {
    id: 'gnews-polyolefins',
    name: 'Poliolefinas & ICIS',
    category: 'petroquimica',
    url: 'https://news.google.com',
    rssUrl: GNEWS('polyolefins ethylene propylene ICIS ChemOrbis spot price'),
    icon: '🗞', priority: 1,
    keywords: ['polyolefin', 'ethylene', 'propylene', 'ICIS', 'spot', 'contract']
  },
  {
    id: 'gnews-plastics-news',
    name: 'Plastics News World',
    category: 'petroquimica',
    url: 'https://news.google.com',
    rssUrl: GNEWS('plastics industry news resin supply demand 2025'),
    icon: '🗞', priority: 2,
    keywords: ['plastics', 'resin', 'supply', 'demand', 'industry']
  },

  // ─── PETROCHEMWIRE / OPIS ─────────────────────────────────────────────────
  // PetroChem Wire (petrochemwire.com) es el referente de precios PP/PE/PVC/Propileno
  // en EE.UU. Su RSS directo está desactualizado (Oct 2023) y el contenido es de pago.
  // Estrategia: 3 canales complementarios que capturan su cobertura sin paywall:
  {
    id: 'opis-blog-rss',
    name: 'OPIS / PetroChem Wire Blog',
    category: 'petroquimica',
    url: 'https://www.opis.com',
    rssUrl: 'https://www.opis.com/blog/feed/?topic=chemicals-petrochemicals', // ✅ RSS público OPIS
    icon: 'OP', priority: 1,
    keywords: ['propylene', 'polypropylene', 'PVC', 'ethylene', 'cracker', 'OPIS', 'petrochemical', 'polymer', 'plastic']
  },
  {
    id: 'gnews-pcw-pricing',
    name: 'PCW · Precios PP/PVC/PE',
    category: 'petroquimica',
    url: 'https://news.google.com',
    // Busca cobertura de PetroChem Wire en medios que citan sus datos (ICIS, Reuters, etc.)
    rssUrl: GNEWS('PetroChem Wire OPIS polypropylene PVC polyethylene price report US'),
    icon: '🗞', priority: 1,
    keywords: ['PetroChem Wire', 'OPIS', 'PP price', 'PVC price', 'PE price', 'polymer grade propylene', 'PGP', 'RGP']
  },
  {
    id: 'gnews-pcw-propylene',
    name: 'PCW · Propileno & Olefinas USA',
    category: 'petroquimica',
    url: 'https://news.google.com',
    // Monitorea el mercado de propileno de EE.UU. que PCW cubre en sus reportes diarios
    rssUrl: GNEWS('polymer grade propylene PGP refinery grade RGP propane PDH price US market 2025'),
    icon: '🗞', priority: 1,
    keywords: ['PGP', 'RGP', 'polymer grade propylene', 'refinery grade', 'propane', 'PDH', 'dehydrogenation']
  },

  // ─── COMMODITIES ─────────────────────────────────────────────────────────
  {
    id: 'eia-rss',
    name: 'EIA Today in Energy',
    category: 'commodities',
    url: 'https://www.eia.gov',
    rssUrl: 'https://www.eia.gov/rss/todayinenergy.xml',     // ✅ VERIFICADO
    icon: 'EI', priority: 1,
    keywords: ['crude', 'naphtha', 'natural gas', 'LPG', 'price', 'inventory']
  },
  {
    id: 'gnews-oil-market',
    name: 'Mercado Petróleo',
    category: 'commodities',
    url: 'https://news.google.com',
    rssUrl: GNEWS('crude oil naphtha price Brent WTI OPEC market 2025'),
    icon: '🗞', priority: 1,
    keywords: ['crude', 'oil', 'naphtha', 'Brent', 'WTI', 'OPEC']
  },
  {
    id: 'gnews-feedstock',
    name: 'Feedstocks Petroquímicos',
    category: 'commodities',
    url: 'https://news.google.com',
    rssUrl: GNEWS('naphtha propylene ethylene feedstock cracker price 2025'),
    icon: '🗞', priority: 1,
    keywords: ['naphtha', 'propylene', 'ethylene', 'feedstock', 'cracker']
  },
  {
    id: 'gnews-argus-platts',
    name: 'Argus / S&P Platts',
    category: 'commodities',
    url: 'https://news.google.com',
    rssUrl: GNEWS('Platts Argus commodity chemical price report 2025'),
    icon: '🗞', priority: 2,
    keywords: ['Platts', 'Argus', 'price', 'report', 'market']
  },

  // ─── COLOMBIA ────────────────────────────────────────────────────────────
  {
    id: 'gnews-colombia-ind',
    name: 'Industria Colombia',
    category: 'colombia',
    url: 'https://news.google.com',
    rssUrl: GNEWS('industria plasticos Colombia MinCIT comercio exterior', 'es-CO', 'CO', 'CO:es'),
    icon: '🗞', priority: 1,
    keywords: ['Colombia', 'MinCIT', 'industria', 'plásticos', 'comercio']
  },
  {
    id: 'gnews-ecopetrol',
    name: 'Ecopetrol / Refinería',
    category: 'colombia',
    url: 'https://news.google.com',
    rssUrl: GNEWS('Ecopetrol propileno refineria Barrancabermeja Colombia', 'es-CO', 'CO', 'CO:es'),
    icon: '🗞', priority: 1,
    keywords: ['Ecopetrol', 'propileno', 'refinería', 'Barrancabermeja', 'Colombia']
  },
  {
    id: 'gnews-colombia-reg',
    name: 'Normativa Colombia',
    category: 'colombia',
    url: 'https://news.google.com',
    rssUrl: GNEWS('DANE exportaciones importaciones Colombia arancel polipropileno', 'es-CO', 'CO', 'CO:es'),
    icon: '🗞', priority: 2,
    keywords: ['DANE', 'exportaciones', 'importaciones', 'Colombia', 'arancel']
  },

  // ─── GREMIOS ─────────────────────────────────────────────────────────────
  {
    id: 'gnews-andi',
    name: 'ANDI / Acoplásticos',
    category: 'gremios',
    url: 'https://news.google.com',
    rssUrl: GNEWS('ANDI Acoplasticos Colombia industria regulacion plasticos', 'es-CO', 'CO', 'CO:es'),
    icon: '🗞', priority: 2,
    keywords: ['ANDI', 'Acoplásticos', 'Colombia', 'industria', 'regulación']
  },
  {
    id: 'gnews-cefic-icca',
    name: 'CEFIC / ICCA Global',
    category: 'gremios',
    url: 'https://news.google.com',
    rssUrl: GNEWS('CEFIC ICCA chemical industry association regulation policy 2025'),
    icon: '🗞', priority: 2,
    keywords: ['CEFIC', 'ICCA', 'chemical', 'association', 'regulation', 'policy']
  },
  {
    id: 'gnews-plastics-europe',
    name: 'Plastics Europe',
    category: 'gremios',
    url: 'https://news.google.com',
    rssUrl: GNEWS('Plastics Europe polymer demand market statistics report 2025'),
    icon: '🗞', priority: 2,
    keywords: ['Plastics Europe', 'polymer', 'demand', 'market', 'statistics']
  },

  // ─── COMPETIDORES LATAM ──────────────────────────────────────────────────
  {
    id: 'gnews-braskem',
    name: 'Braskem',
    category: 'competidores',
    url: 'https://news.google.com',
    rssUrl: GNEWS('Braskem petrochemical polypropylene polyethylene Brazil LATAM 2025'),
    icon: '🗞', priority: 1,
    keywords: ['Braskem', 'polypropylene', 'Brazil', 'LATAM', 'petrochemical']
  },
  {
    id: 'gnews-alpek-orbia',
    name: 'Alpek / Orbia / Dow LATAM',
    category: 'competidores',
    url: 'https://news.google.com',
    rssUrl: GNEWS('Alpek Orbia Mexichem Indorama petrochemical Mexico Latin America 2025'),
    icon: '🗞', priority: 1,
    keywords: ['Alpek', 'Orbia', 'Indorama', 'Mexico', 'Latin America']
  },
  {
    id: 'gnews-dow-lyb',
    name: 'Dow / LyondellBasell',
    category: 'competidores',
    url: 'https://news.google.com',
    rssUrl: GNEWS('Dow LyondellBasell SABIC ExxonMobil Chemical polypropylene capacity 2025'),
    icon: '🗞', priority: 2,
    keywords: ['Dow', 'LyondellBasell', 'SABIC', 'polypropylene', 'capacity']
  },

  // ─── ENERGÍA ─────────────────────────────────────────────────────────────
  {
    id: 'gnews-opec',
    name: 'OPEP / Energía Global',
    category: 'energia',
    url: 'https://news.google.com',
    rssUrl: GNEWS('OPEC oil production crude price energy 2025'),
    icon: '🗞', priority: 1,
    keywords: ['OPEC', 'crude', 'production', 'oil', 'energy', 'price']
  },
  {
    id: 'gnews-energy-latam',
    name: 'Energía LATAM',
    category: 'energia',
    url: 'https://news.google.com',
    rssUrl: GNEWS('energia petroleo gas America Latina Colombia precio 2025', 'es-419', 'US', 'US:es-419'),
    icon: '🗞', priority: 2,
    keywords: ['energía', 'petróleo', 'gas', 'América Latina', 'precio']
  },

  // ─── SOSTENIBILIDAD (NUEVA CATEGORÍA) ────────────────────────────────────
  {
    id: 'gnews-circular-co',
    name: 'Economía Circular CO',
    category: 'sostenibilidad',
    url: 'https://news.google.com',
    rssUrl: GNEWS('economia circular plasticos reciclaje Colombia sostenibilidad', 'es-CO', 'CO', 'CO:es'),
    icon: '🗞', priority: 1,
    keywords: ['economía circular', 'reciclaje', 'Colombia', 'sostenibilidad', 'plásticos']
  },
  {
    id: 'gnews-recycling-global',
    name: 'Plastic Recycling Global',
    category: 'sostenibilidad',
    url: 'https://news.google.com',
    rssUrl: GNEWS('plastic recycling circular economy sustainable packaging 2025'),
    icon: '🗞', priority: 1,
    keywords: ['recycling', 'circular', 'sustainable', 'packaging', 'plastic']
  },
  {
    id: 'gnews-minambiente',
    name: 'MinAmbiente / ANLA',
    category: 'sostenibilidad',
    url: 'https://news.google.com',
    rssUrl: GNEWS('MinAmbiente ANLA Colombia regulacion ambiental residuos plasticos', 'es-CO', 'CO', 'CO:es'),
    icon: '🗞', priority: 1,
    keywords: ['MinAmbiente', 'ANLA', 'Colombia', 'ambiental', 'residuos', 'plásticos']
  },
  {
    id: 'gnews-biopolymers',
    name: 'Biopolímeros & ESG',
    category: 'sostenibilidad',
    url: 'https://news.google.com',
    rssUrl: GNEWS('bioplastics biopolymers bio-based polymer ESG chemical industry 2025'),
    icon: '🗞', priority: 2,
    keywords: ['bioplastics', 'biopolymers', 'bio-based', 'ESG', 'sustainable']
  },
  {
    id: 'gnews-plasticos-uso-unico',
    name: 'Reg. Plásticos Uso Único',
    category: 'sostenibilidad',
    url: 'https://news.google.com',
    rssUrl: GNEWS('plasticos desechables regulacion prohibicion Colombia LATAM ley 2025', 'es-419', 'US', 'US:es-419'),
    icon: '🗞', priority: 1,
    keywords: ['plásticos desechables', 'prohibición', 'regulación', 'Colombia', 'ley']
  }
];

// ─── KEYWORDS DE ALTA RELEVANCIA ESENTTIA ────────────────────────────────────
const ESENTTIA_KEYWORDS = [
  'esenttia', 'polipropileno', 'polypropylene', 'propileno', 'propylene',
  'colombia', 'colombian', 'barrancabermeja', 'ecopetrol',
  'nafta', 'naphtha', 'resina', 'resin', 'LATAM', 'latin america',
  'PP homopolimer', 'PP copolymer', 'polyolefin', 'olefin',
  'braskem', 'alpek', 'cracker', 'spot price', 'precio spot',
  // PetroChem Wire / OPIS — terminología de precios de referencia USA
  'PGP', 'RGP', 'polymer grade propylene', 'refinery grade propylene',
  'PDH', 'propane dehydrogenation', 'PetroChem Wire', 'OPIS',
  'PP resin', 'PE resin', 'contract price', 'spot market',
  'Mt. Belvieu', 'Conway', 'propane', 'polypropylene price'
];

// ─── APIS DE TASAS DE CAMBIO ──────────────────────────────────────────────────
const TRM_API = {
  // TRM USD/COP oficial (Banco de la República vía datos.gov.co) ✅
  usd: 'https://www.datos.gov.co/resource/mcec-87by.json?$limit=1&$order=vigenciadesde+DESC',
  // EUR/COP vía open.er-api.com (CORS nativo, sin proxy, COP verificado ✅)
  eur: 'https://open.er-api.com/v6/latest/EUR'
};

// Proxy CORS — cadena de fallback
const CORS_PROXIES = [
  (url) => window.location.origin.startsWith('http')
    ? `${window.location.origin}/proxy?url=${encodeURIComponent(url)}`
    : `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`,
  (url) => `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`,
  (url) => `https://corsproxy.io/?${encodeURIComponent(url)}`,
  (url) => `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(url)}`
];

function buildProxiedUrl(rssUrl) {
  return CORS_PROXIES[0](rssUrl);
}

function getRelevanceScore(text) {
  const lowerText = text.toLowerCase();
  let score = 0;
  ESENTTIA_KEYWORDS.forEach(kw => {
    if (lowerText.includes(kw.toLowerCase())) score += 2;
  });
  return score;
}

export {
  FEEDS, CATEGORIES, ESENTTIA_KEYWORDS, TRM_API,
  CORS_PROXIES, buildProxiedUrl, getRelevanceScore
};
