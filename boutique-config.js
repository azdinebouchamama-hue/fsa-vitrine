export const shopUrl = 'https://sfkeltsqelitbidfwcgm.supabase.co';
export const shopKey = 'sb_publishable_Zi9DsFeF23qO_KHUi3KNMQ_v-i9ZDQL';
export const bucket = 'boutique-photos';

export function photoUrl(photo) {
  const path = photo?.path;
  if (!path || !/^(?:legacy\/[a-zA-Z0-9_-]+\.png|[0-9a-f-]{36}\/[0-9a-f-]{36}\.webp)$/.test(path)) return '';
  if (path.startsWith('legacy/')) return '/' + path.slice(7);
  return `${shopUrl}/storage/v1/object/public/${bucket}/${path}`;
}
