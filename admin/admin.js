import { shopUrl, shopKey, bucket, photoUrl } from '../boutique-config.js';
import { productCard } from '../boutique-card.js';

const $ = selector => document.querySelector(selector);
const client = window.supabase.createClient(shopUrl, shopKey);
const content = $('#content');
const statuses = { available: 'Disponible', order: 'Sur commande', soon: 'Bientôt disponible', sold_out: 'Rupture de stock' };
const categories = { vetements: 'Vêtements', accessoires: 'Accessoires', papeterie: 'Papeterie' };
let me;
let products = [];
let page = 'dashboard';
let previews = [];
let busy = false;
let authVersion = 0;
const link = new URLSearchParams(location.hash.slice(1));
let setPassword = ['invite', 'recovery'].includes(link.get('type'));

function node(tag, text, className) {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (className) el.className = className;
  return el;
}
function button(label, action, className) {
  const el = node('button', label, className);
  el.type = 'button';
  el.onclick = action;
  return el;
}
function field(label, control) {
  const el = node('label', label);
  el.append(control);
  return el;
}
function input(value, type = 'text', max = 60) {
  const el = node('input');
  el.type = type;
  el.value = value ?? '';
  if (type === 'text') el.maxLength = max;
  return el;
}
function select(options, value) {
  const el = node('select');
  for (const [key, label] of Object.entries(options)) el.add(new Option(label, key));
  el.value = value;
  return el;
}
function message(text = '', error = false) {
  $('#feedback').textContent = text;
  $('#feedback').classList.toggle('error', error);
}
function unwrap(result) {
  if (result.error) throw new Error(result.error.message);
  return result.data;
}
async function run(work) {
  if (busy) return;
  busy = true;
  const scope = $('#workspace').hidden ? $('main') : $('#workspace');
  const enabled = [...scope.querySelectorAll('button:not(:disabled), input[type=file]:not(:disabled)')];
  enabled.forEach(control => { control.disabled = true; });
  message();
  try { await work(); }
  catch (error) { message(error.message || 'Opération impossible.', true); }
  finally {
    enabled.forEach(control => { control.disabled = false; });
    busy = false;
  }
}
function clearPreviews() {
  previews.forEach(url => URL.revokeObjectURL(url));
  previews = [];
}
async function loadProducts() {
  const rows = [];
  for (let start = 0; ; start += 500) {
    const batch = unwrap(await client.from('boutique_products').select('*').order('display_order').order('id').range(start, start + 499));
    rows.push(...batch);
    if (batch.length < 500) break;
  }
  products = rows;
}
function shell(view, title, action) {
  clearPreviews();
  page = view;
  document.querySelectorAll('[data-page]').forEach(item => {
    if (item.dataset.page === view) item.setAttribute('aria-current', 'page');
    else item.removeAttribute('aria-current');
  });
  const head = node('div', '', 'section-head');
  head.append(node('h1', title));
  if (action) head.append(action);
  content.replaceChildren(head);
}
function dashboard() {
  shell('dashboard', 'Tableau de bord');
  const stats = node('div', '', 'stats');
  const active = products.filter(product => !product.archived);
  for (const [label, count] of [
    ['Total', products.length], ['Publiés', active.filter(p => p.published).length],
    ['Masqués', active.filter(p => !p.published).length], ['Disponibles', active.filter(p => p.status === 'available').length],
    ['En rupture', active.filter(p => p.status === 'sold_out').length], ['Archivés', products.length - active.length],
  ]) {
    const card = node('div', '', 'panel stat');
    card.append(node('strong', String(count)), node('span', label));
    stats.append(card);
  }
  const recent = node('section', '', 'panel rows');
  recent.append(node('h2', 'Dernières modifications'));
  const sorted = [...products].sort((a,b) => b.updated_at.localeCompare(a.updated_at)).slice(0, 8);
  const format = new Intl.DateTimeFormat('fr-MA', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Casablanca' });
  for (const product of sorted) {
    const row = node('div', '', 'row');
    row.append(button(product.name, () => editor(product)), node('time', format.format(new Date(product.updated_at)), 'secondary'));
    recent.append(row);
  }
  if (!sorted.length) recent.append(node('p', 'Aucun produit.'));
  content.append(stats, recent);
}
async function update(product, patch) {
  const result = unwrap(await client.from('boutique_products').update(patch)
    .eq('id', product.id).eq('updated_at', product.updated_at).select('id'));
  if (!result.length) throw new Error('Cette fiche a changé. Rechargez la liste avant de réessayer.');
}

function list() {
  shell('products', 'Produits', button('Nouveau produit', () => editor(), 'primary'));
  const panel = node('section', '', 'panel');
  const search = input('');
  search.placeholder = 'Rechercher un produit';
  const filter = select({ active: 'Catalogue actif', archived: 'Archives', all: 'Tous les produits' }, 'active');
  const inputs = node('div', '', 'fields');
  inputs.append(field('Recherche', search), field('Afficher', filter));
  const results = node('div', '', 'rows product-list');
  panel.append(inputs, results);
  content.append(panel);
  if (me.role === 'direction' && products.some(product => product.photos.some(photo => photo.path.startsWith('legacy/')))) {
    content.firstChild.append(button('Transférer les photos d’origine dans Storage', () => run(async () => {
      for (const product of products) {
        if (!product.photos.some(photo => photo.path.startsWith('legacy/'))) continue;
        const photos = [];
        for (const photo of product.photos) {
          if (!photo.path.startsWith('legacy/')) {
            photos.push(photo);
            continue;
          }
          const response = await fetch(photoUrl(photo));
          if (!response.ok) throw new Error('Photo d’origine introuvable.');
          const blob = await compress(await response.blob(), 1);
          const path = await upload(product.id, blob);
          photos.push({ ...photo, path });
        }
        await update(product, { photos });
      }
      await loadProducts();
      list();
      message('Photos d’origine transférées dans Supabase Storage.');
    })));
  }
  const draw = () => {
    results.replaceChildren();
    const term = search.value.trim().toLocaleLowerCase('fr');
    for (const product of products) {
      if (filter.value !== 'all' && product.archived !== (filter.value === 'archived')) continue;
      if (term && !product.name.toLocaleLowerCase('fr').includes(term)) continue;
      const row = node('article', '', 'row');
      const main = product.photos.find(photo => photo.main) || product.photos[0];
      if (photoUrl(main)) {
        const image = node('img');
        image.src = photoUrl(main);
        image.alt = '';
        image.loading = 'lazy';
        row.append(image);
      }
      const title = node('div', '', 'row-title');
      const visibility = product.archived ? 'Archivé' : product.published ? 'Publié' : 'Masqué';
      title.append(node('strong', product.name), node('p', [categories[product.category] || product.category, statuses[product.status], visibility].join(' · '), 'secondary'));
      const actions = node('div', '', 'actions');
      const change = (patch, notice) => run(async () => {
        await update(product, patch);
        await loadProducts();
        draw();
        message(notice);
      });
      actions.append(button('Modifier', () => editor(product)), button('Dupliquer', () => editor(product, true)));
      if (product.archived) actions.append(button('Restaurer', () => change({ archived: false }, 'Produit restauré dans les fiches masquées.')));
      else actions.append(
        button(product.published ? 'Masquer' : 'Publier', () => change({ published: !product.published }, product.published ? 'Produit masqué.' : 'Produit publié.')),
        button('Archiver', () => change({ archived: true, published: false }, 'Produit archivé.')),
      );
      row.append(title, actions);
      results.append(row);
    }
    if (!results.childElementCount) results.append(node('p', 'Aucun produit correspondant.'));
  };
  search.oninput = draw;
  filter.onchange = draw;
  draw();
}

async function compress(file, minimum = 200) {
  if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 15 * 1024 * 1024) {
    throw new Error('Format non pris en charge ou fichier de plus de 15 Mo.');
  }
  const bitmap = await createImageBitmap(file).catch(() => { throw new Error('Image illisible.'); });
  try {
    if (Math.min(bitmap.width, bitmap.height) < minimum || Math.max(bitmap.width, bitmap.height) > 8000) {
      throw new Error('Dimensions hors limites.');
    }
    const ratio = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = node('canvas');
    canvas.width = Math.round(bitmap.width * ratio);
    canvas.height = Math.round(bitmap.height * ratio);
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const result = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', .85));
    if (result?.type !== 'image/webp' || result.size > 5 * 1024 * 1024) throw new Error('Compression WebP impossible.');
    return result;
  } finally { bitmap.close(); }
}
async function upload(id, blob) {
  const path = id + '/' + crypto.randomUUID() + '.webp';
  unwrap(await client.storage.from(bucket).upload(path, blob, { contentType: 'image/webp', cacheControl: '86400' }));
  return path;
}

function editor(source, duplicate = false) {
  shell('products', duplicate ? 'Dupliquer le produit' : source?.name || 'Nouveau produit');
  content.append($('#editor').content.cloneNode(true));
  const form = $('#product-form');
  const existing = source && !duplicate ? source : null;
  const id = existing?.id || crypto.randomUUID();
  const values = { name: '', name_en: '', description: '', category: 'vetements', status: 'soon',
    display_order: products.reduce((max, p) => Math.max(max, p.display_order), -1) + 1,
    published: false, ...source };
  if (duplicate) {
    values.name = (source.name.slice(0, 112) + ' (copie)');
    values.name_en = '';
    values.published = false;
  }
  const photos = structuredClone(values.photos || []);
  const variants = structuredClone(values.variants || []);
  if (existing?.archived) form.elements.published.disabled = true;
  for (const key of ['name', 'name_en', 'description', 'category', 'status', 'price', 'promo_price', 'display_order', 'published']) {
    form.elements[key].value = values[key] ?? '';
  }
  for (const key of ['show_price', 'custom_name', 'custom_number']) form.elements[key].checked = Boolean(values[key]);
  const choices = new Set([...Object.keys(categories), ...products.map(product => product.category)]);
  for (const choice of choices) $('#categories').append(new Option(categories[choice] || choice, choice));
  function drawVariants() {
    const list = $('#variants');
    list.replaceChildren();
    variants.forEach((variant, index) => {
      const row = node('div', '', 'row');
      const fields = {
        color: ['Couleur', input(variant.color)], size: ['Taille', input(variant.size, 'text', 30)],
        audience: ['Public', select({ '': 'Tous', child: 'Enfant', adult: 'Adulte' }, variant.audience)],
        quantity: ['Quantité', input(variant.quantity, 'number')],
      };
      fields.quantity[1].min = '0';
      fields.quantity[1].max = '2147483647';
      fields.quantity[1].step = '1';
      for (const [key, [label, control]] of Object.entries(fields)) {
        control.oninput = () => { variant[key] = control.value; };
        row.append(field(label, control));
      }
      row.append(button('Retirer', () => { variants.splice(index, 1); drawVariants(); }));
      list.append(row);
    });
  }
  function drawPhotos() {
    const list = $('#photos');
    list.replaceChildren();
    photos.forEach((photo, index) => {
      const row = node('div', '', 'row');
      const image = node('img');
      image.src = photo.preview || photoUrl(photo);
      image.alt = 'Photo ' + (index + 1);
      const primary = input('', 'radio');
      primary.name = 'primary_photo';
      primary.checked = Boolean(photo.main);
      primary.onchange = () => { photos.forEach(item => { item.main = item === photo; }); };
      const color = input(photo.color);
      color.oninput = () => { photo.color = color.value; };
      const side = select({ other: 'Autre', front: 'Recto', back: 'Verso' }, photo.side);
      side.onchange = () => { photo.side = side.value; };
      const move = offset => {
        const other = index + offset;
        [photos[index], photos[other]] = [photos[other], photos[index]];
        drawPhotos();
      };
      const actions = node('div', '', 'actions');
      const up = button('Monter', () => move(-1));
      const down = button('Descendre', () => move(1));
      up.disabled = index === 0;
      down.disabled = index === photos.length - 1;
      actions.append(up, down, button('Retirer', () => {
        photos.splice(index, 1);
        if (photo.main && photos.length) photos[0].main = true;
        drawPhotos();
      }));
      row.append(image, field('Principale', primary), field('Couleur', color), field('Face', side), actions);
      list.append(row);
    });
  }
  function payload() {
    const fields = form.elements;
    const number = value => value === '' || value == null ? null : Number(value);
    const patch = {};
    for (const key of ['name', 'name_en', 'description', 'category', 'status']) patch[key] = fields[key].value.trim();
    if (!patch.name || !patch.category || patch.category === 'all') throw new Error('Renseignez un nom et une catégorie valide.');
    for (const key of ['price', 'promo_price', 'display_order']) patch[key] = number(fields[key].value);
    for (const key of ['custom_name', 'custom_number', 'show_price']) patch[key] = fields[key].checked;
    patch.published = !existing?.archived && fields.published.value === 'true';
    if (patch.promo_price != null && (patch.price == null || patch.promo_price >= patch.price)) throw new Error('Le prix promotionnel doit être inférieur au prix normal.');
    patch.variants = variants.map(v => ({
      color: v.color.trim(), size: v.size.trim(), audience: v.audience, quantity: number(v.quantity),
    }));
    const combinations = patch.variants.map(v => JSON.stringify([v.color.toLowerCase(), v.size.toLowerCase(), v.audience]));
    if (new Set(combinations).size !== combinations.length) throw new Error('Deux variantes ont la même couleur, taille et le même public.');
    return patch;
  }
  $('#add-variant').onclick = () => { variants.push({ color: '', size: '', audience: '', quantity: null }); drawVariants(); };
  $('#photo-files').onchange = event => {
    const files = [...event.target.files];
    event.target.value = '';
    run(async () => {
      if (files.length + photos.length > 24) throw new Error('Limite de 24 photos par produit.');
      const failures = [];
      for (const file of files) {
        try {
          const blob = await compress(file);
          const preview = URL.createObjectURL(blob);
          previews.push(preview);
          photos.push({ blob, preview, color: '', side: 'other', main: photos.length === 0 });
        } catch (error) { failures.push(file.name + ' · ' + error.message); }
      }
      drawPhotos();
      if (failures.length) message(failures.join(' / '), true);
    });
  };
  $('#preview-button').onclick = () => {
    if (!form.reportValidity()) return;
    try {
      $('#preview-card').replaceChildren(productCard({ ...payload(), legacy_key: existing?.legacy_key, photos }));
      $('#preview').showModal();
    } catch (error) { message(error.message, true); }
  };
  $('#cancel-edit').onclick = list;
  form.onsubmit = event => {
    event.preventDefault();
    run(async () => {
      const patch = payload();
      for (const photo of photos) if (!photo.path) photo.path = await upload(id, photo.blob);
      patch.photos = photos.map(({ path, color, side, main }) => ({ path, color: color.trim(), side, main }));
      if (existing) await update(existing, patch);
      else unwrap(await client.from('boutique_products').insert({ id, ...patch }));
      await loadProducts();
      list();
      message('Produit enregistré.');
    });
  };
  drawVariants();
  drawPhotos();
}

async function users() {
  if (me.role !== 'direction') return;
  const rows = unwrap(await client.from('boutique_members').select('user_id,email,role,active').order('email'));
  shell('users', 'Utilisateurs');
  const panel = node('section', '', 'panel');
  const form = node('form');
  const email = input('', 'email');
  email.required = true;
  email.maxLength = 180;
  const roles = { stagiaire: 'Stagiaire', direction: 'Direction' };
  const role = select(roles, 'stagiaire');
  form.className = 'fields';
  form.append(field('Adresse e-mail', email), field('Rôle', role), node('button', 'Envoyer une invitation', 'primary'));
  panel.append(node('h2', 'Inviter un utilisateur'), form);
  const list = node('section', '', 'panel rows');
  list.append(node('h2', 'Autorisations'));
  const change = async (body, success) => {
    const { error } = await client.functions.invoke('boutique-users', { body });
    if (error) {
      const response = await error.context?.json?.().catch(() => null);
      throw new Error(response?.error || 'Opération impossible. Réessayez.');
    }
    await users();
    message(success);
  };
  form.onsubmit = event => {
    event.preventDefault();
    run(() => change({ action: 'invite', email: email.value, role: role.value }, 'Invitation envoyée.'));
  };
  for (const member of rows) {
    const row = node('div', '', 'row');
    const identity = node('div', '', 'row-title');
    identity.append(node('strong', member.email), node('p', roles[member.role] + ' · ' + (member.active ? 'Accès actif' : 'Accès retiré'), 'secondary'));
    row.append(identity);
    if (member.user_id !== me.user_id) {
      const next = select(roles, member.role);
      row.append(field('Rôle', next));
      const act = (action, label, text) => button(label, () => run(() => change({ action, role: next.value, userId: member.user_id }, text)));
      if (member.active) row.append(act('change', 'Enregistrer le rôle', 'Rôle modifié.'), act('revoke', 'Retirer l’accès', 'Accès retiré.'));
      else row.append(act('restore', 'Rétablir l’accès', 'Accès rétabli.'));
    }
    list.append(row);
  }
  content.append(panel, list);
}

function view(name) {
  if (name === 'users') return users();
  if (name === 'products') return list();
  return dashboard();
}
async function authorize(session) {
  const version = ++authVersion;
  const previous = me;
  const member = session ? await client.from('boutique_members').select('user_id,email,role,active').eq('user_id', session.user.id).maybeSingle() : null;
  if (version !== authVersion) return;
  me = member?.data?.active ? member.data : null;
  $('#logout').hidden = !session;
  $('#workspace').hidden = !me || setPassword;
  $('#password').hidden = !me || !setPassword;
  $('#login').hidden = Boolean(session);
  if (!me || setPassword) {
    products = [];
    clearPreviews();
    content.replaceChildren();
    if (session && !me) message('Ce compte ne dispose pas d’un accès à la boutique.', true);
    return;
  }
  $('#users-tab').hidden = me.role !== 'direction';
  $('#identity').textContent = me.email + ' · ' + (me.role === 'direction' ? 'Direction' : 'Stagiaire');
  if (previous?.user_id === me.user_id && previous.role === me.role && content.childElementCount) return;
  if (page === 'users' && me.role !== 'direction') page = 'dashboard';
  await loadProducts();
  if (version === authVersion) await view(page);
}

document.querySelectorAll('[data-page]').forEach(item => {
  item.onclick = () => run(async () => {
    if (item.dataset.page !== 'users') await loadProducts();
    await view(item.dataset.page);
  });
});
for (const field of document.querySelectorAll('.password-control input[type="password"]')) {
  const toggle = $('#password-toggle').content.firstElementChild.cloneNode(true);
  toggle.setAttribute('aria-controls', field.id);
  function showPassword(visible) {
    field.type = visible ? 'text' : 'password';
    toggle.setAttribute('aria-label', visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe');
  }
  toggle.onclick = () => showPassword(field.type === 'password');
  field.form.addEventListener('submit', () => showPassword(false));
  field.after(toggle);
}
$('#login-form').onsubmit = event => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  run(async () => {
    const { data: auth, error } = await client.auth.signInWithPassword({ email: data.get('email'), password: data.get('password') });
    if (error) throw new Error('Connexion impossible. Vérifiez votre adresse et votre mot de passe.');
    setPassword = false;
    await authorize(auth.session);
  });
};
$('#reset').onclick = () => run(async () => {
  const email = $('#login-form').elements.email;
  if (!email.reportValidity()) return;
  unwrap(await client.auth.resetPasswordForEmail(email.value, { redirectTo: location.origin + '/admin' }));
  message('Si un compte correspond à cette adresse, vous recevrez un lien.');
});
$('#password-form').onsubmit = event => {
  event.preventDefault();
  const password = new FormData(event.currentTarget).get('password');
  run(async () => {
    unwrap(await client.auth.updateUser({ password }));
    setPassword = false;
    history.replaceState(null, '', location.pathname);
    await authorize(unwrap(await client.auth.getSession()).session);
    message('Mot de passe enregistré.');
  });
};
$('#logout').onclick = () => run(async () => {
  unwrap(await client.auth.signOut({ scope: 'local' }));
  setPassword = false;
  await authorize(null);
});
client.auth.onAuthStateChange((event, session) => {
  if (event === 'PASSWORD_RECOVERY') setPassword = true;
  if (event === 'SIGNED_IN' && busy) return;
  if (event === 'USER_UPDATED') return;
  setTimeout(() => authorize(session).catch(error => message(error.message, true)), 0);
});
