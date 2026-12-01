import { photoUrl } from './boutique-config.js';

const labels = {
  fr: { available: 'Disponible', order: 'Sur commande', soon: 'Bientôt disponible', sold_out: 'Rupture de stock', colors: 'Choisir la couleur', photos: 'Photos du produit', front: 'Recto', back: 'Verso', customName: 'Prénom', customNumber: 'Numéro', custom: 'Personnalisation', away: 'Coloris extérieur' },
  en: { available: 'Available', order: 'Made to order', soon: 'Coming soon', sold_out: 'Out of stock', colors: 'Choose color', photos: 'Product photos', front: 'Front', back: 'Back', customName: 'First name', customNumber: 'Number', custom: 'Customization', away: 'Away kit' },
  ar: { available: 'متوفر', order: 'حسب الطلب', soon: 'قريباً', sold_out: 'نفد المخزون', colors: 'اختر اللون', photos: 'صور المنتج', front: 'الأمام', back: 'الخلف', customName: 'الاسم', customNumber: 'الرقم', custom: 'التخصيص', away: 'ألوان الطقم الاحتياطي' },
};
const colorNames = { en: { Blanc: 'White', Noir: 'Black' }, ar: { Blanc: 'أبيض', Noir: 'أسود' } };

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

export function productCard(product, lang = 'fr') {
  const words = labels[lang] || labels.fr;
  const name = (lang === 'en' && product.name_en) || product.name;
  const card = element('article', 'fsa-store-product');
  card.dataset.category = product.category;
  if (product.legacy_key === 'jersey') card.dataset.product = '11';
  const visual = element('div', 'fsa-product-visual');
  const info = element('div', 'fsa-product-info');
  const palette = element('div', 'fsa-color-thumbs');
  const gallery = element('div', 'fsa-color-thumbs');
  palette.setAttribute('role', 'group');
  palette.setAttribute('aria-label', words.colors);
  gallery.setAttribute('role', 'group');
  gallery.setAttribute('aria-label', words.photos);
  const photos = product.photos.filter(photo => photoUrl(photo) || photo.preview);
  const primary = photos.find(photo => photo.main) || photos[0];
  const colors = [...new Set([...product.variants, ...photos].map(item => item.color).filter(Boolean))];
  let color = primary?.color || colors[0];
  const translated = value => colorNames[lang]?.[value] || value;
  const picture = (photo, alt) => {
    const img = element('img');
    img.src = photo.preview || photoUrl(photo);
    img.alt = alt;
    img.loading = 'lazy';
    img.decoding = 'async';
    return img;
  };
  const show = photo => visual.replaceChildren(...(photo ? [picture(photo, name)] : []));
  const sizes = element('p');
  function choose(value, showDefault = false) {
    color = value;
    palette.querySelectorAll('button').forEach(button => {
      const selected = button.dataset.color === value;
      button.classList.toggle('selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    const matching = photos.filter(photo => !photo.color || photo.color === value);
    const first = (showDefault && primary) || matching.find(photo => photo.main) || matching[0] || primary;
    show(first);
    gallery.replaceChildren();
    gallery.hidden = matching.length < 2;
    if (matching.length > 1) matching.forEach((photo, index) => {
      const caption = words[photo.side] || String(index + 1);
      const button = element('button', photo === first ? 'selected' : '');
      button.type = 'button';
      button.setAttribute('aria-pressed', String(photo === first));
      button.append(picture(photo, ''), element('small', '', caption));
      button.onclick = () => {
        show(photo);
        gallery.querySelectorAll('button').forEach(item => {
          item.classList.toggle('selected', item === button);
          item.setAttribute('aria-pressed', String(item === button));
        });
      };
      gallery.append(button);
    });
    sizes.textContent = [...new Set(product.variants.filter(v => !v.color || v.color === value).map(v => v.size).filter(Boolean))].join(' · ');
    sizes.hidden = !sizes.textContent;
  }

  for (const value of colors) {
    const button = element('button');
    button.type = 'button';
    button.dataset.color = value;
    const photo = photos.find(photo => photo.color === value);
    if (photo) button.append(picture(photo, ''));
    button.append(element('small', '', translated(value)));
    button.onclick = () => choose(value);
    palette.append(button);
  }
  card.append(visual, info);
  info.append(element('h3', '', name));
  if (product.description) info.append(element('p', '', product.description));
  if (product.legacy_key === 'jersey' && colors.length <= 1) info.append(element('p', '', words.away));
  else if (colors.length) info.append(palette);
  info.append(gallery, sizes);
  if (product.price != null && product.show_price !== false) {
    const price = element('p', 'fsa-catalog-price');
    const format = value => new Intl.NumberFormat(lang + '-MA', { style: 'currency', currency: 'MAD' }).format(value);
    if (product.promo_price != null) price.append(element('s', '', format(product.price)), ' ');
    price.append(element('strong', '', format(product.promo_price ?? product.price)));
    info.append(price);
  }
  const custom = [product.custom_name && words.customName, product.custom_number && words.customNumber].filter(Boolean);
  if (custom.length) info.append(element('p', '', words.custom + ' · ' + custom.join(' / ')));
  info.append(element('span', 'soon', words[product.status]));
  choose(color, true);
  return card;
}
