import { shopUrl, shopKey } from './boutique-config.js';
import { productCard } from './boutique-card.js';

const grid = document.getElementById('fsa-store-grid');
const filters = document.querySelector('.fsa-store-filters');
const message = document.getElementById('fsa-store-message');
const notice = {
  fr: ['Chargement du catalogue…', 'Catalogue momentanément indisponible.', 'Aucun produit dans cette catégorie.'],
  en: ['Loading catalog…', 'The catalog is temporarily unavailable.', 'No products in this category.'],
  ar: ['جارٍ تحميل المنتجات…', 'المنتجات غير متاحة مؤقتاً.', 'لا توجد منتجات في هذه الفئة.'],
};
let products;
let failed = false;
let category = 'all';

function render() {
  const lang = document.documentElement.lang || 'fr';
  const words = notice[lang] || notice.fr;
  const rows = products?.filter(product => category === 'all' || product.category === category);
  grid.replaceChildren(...(rows || []).map(product => productCard(product, lang)));
  message.textContent = failed ? words[1] : !products ? words[0] : rows.length ? '' : words[2];
}

filters.addEventListener('click', event => {
  const button = event.target.closest('[data-store-filter]');
  if (!button) return;
  category = button.dataset.storeFilter;
  filters.querySelectorAll('button').forEach(item => {
    item.classList.toggle('active', item === button);
    item.setAttribute('aria-pressed', String(item === button));
  });
  render();
});
new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
render();

try {
  const response = await fetch(shopUrl + '/rest/v1/rpc/boutique_catalog', {
    headers: { apikey: shopKey },
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error('Catalogue indisponible');
  products = await response.json();
  const known = new Set([...filters.querySelectorAll('button')].map(button => button.dataset.storeFilter));
  for (const key of new Set(products.map(product => product.category))) {
    if (known.has(key)) continue;
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.storeFilter = key;
    button.textContent = key;
    button.setAttribute('aria-pressed', 'false');
    filters.append(button);
  }
  document.querySelector('.fsa-store-banner strong').hidden = products.some(product => ['available', 'order'].includes(product.status));
} catch {
  failed = true;
}
render();
