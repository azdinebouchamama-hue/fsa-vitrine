import { createClient } from 'npm:@supabase/supabase-js@2.120.0';

const client = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const origin = 'https://www.frenchsocceracademy-maroc.com';
const headers = {
  'Access-Control-Allow-Origin': origin,
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store',
};

function reply(body: object, status = 200) {
  return new Response(JSON.stringify(body), { status, headers });
}

async function invite(email: string, role: string, actorId: string) {
  const { data, error } = await client.auth.admin.inviteUserByEmail(email, {
    redirectTo: origin + '/admin',
  });
  if (error || !data.user) return reply({ error: 'Invitation impossible. Vérifiez l’adresse et les limites d’envoi Supabase.' }, 422);
  const saved = await client.rpc('boutique_grant_invite', {
    actor_id: actorId, target_id: data.user.id, new_role: role,
  });
  if (saved.error || !saved.data) {
    return reply({ error: 'L’e-mail a été envoyé, mais aucune autorisation n’a été accordée. Vérifiez si un compte existe déjà.' }, 409);
  }
  return reply({ ok: true });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers });
  if (req.method !== 'POST') return reply({ error: 'Méthode invalide.' }, 405);

  const token = req.headers.get('Authorization')?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) return reply({ error: 'Connexion requise.' }, 401);
  const { data: { user } } = await client.auth.getUser(token);
  if (!user || !user.email_confirmed_at) return reply({ error: 'Connexion requise.' }, 401);
  const { data: actor } = await client.from('boutique_members').select('role').eq('active', true).eq('user_id', user.id).maybeSingle();
  if (actor?.role !== 'direction') return reply({ error: 'Accès réservé à la direction.' }, 403);

  const body = await req.json().catch(() => null);
  if (!body || !['invite', 'change', 'revoke', 'restore'].includes(body.action)) {
    return reply({ error: 'Action invalide.' }, 400);
  }
  const { action, role, userId } = body;
  if (action !== 'revoke' && !['direction', 'stagiaire'].includes(role)) {
    return reply({ error: 'Rôle invalide.' }, 400);
  }
  if (action === 'invite') {
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (email.length > 180 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return reply({ error: 'Adresse e-mail invalide.' }, 400);
    }
    return invite(email, role, user.id);
  }
  if (typeof userId !== 'string' || userId === user.id || !/^[0-9a-f-]{36}$/.test(userId)) {
    return reply({ error: 'Compte invalide ou compte en cours d’utilisation.' }, 400);
  }
  const { data, error } = await client.rpc('boutique_change_member', {
    actor_id: user.id, target_id: userId, new_role: action === 'revoke' ? null : role,
  });
  if (error || !data) return reply({ error: 'Autorisation non modifiée.' }, 409);
  return reply({ ok: true });
});
