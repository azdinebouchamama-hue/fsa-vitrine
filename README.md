# fsa-vitrine
## Administration de la boutique

L’espace s’ouvre sur `/admin`. Le catalogue et les comptes sont hébergés sur le projet **FSA Boutique** (`sfkeltsqelitbidfwcgm`). Les numéros de prix et de quantité absents du catalogue historique sont importés avec des valeurs nulles.

La base applique les migrations `boutique_schema`, `boutique_access`, `boutique_product_validation`, `boutique_import_existing_catalog` et `boutique_invitation_guard`, dans cet ordre. Les fichiers SQL correspondants se trouvent dans `supabase/`. La fonction `boutique-users` valide la session avec Supabase Auth, puis contrôle le rôle courant dans la base. Pour déployer cette fonction depuis le dépôt, utiliser le projet FSA Boutique et le réglage `verify_jwt = false` du gateway. Le contrôle du jeton est assuré dans la fonction.

### Activation du premier compte Direction

Dans **FSA Boutique → Authentication** :

1. Dans **URL Configuration**, définir la Site URL et ajouter l’URL de redirection `https://www.frenchsocceracademy-maroc.com/admin`. La Site URL doit aussi pointer vers `/admin` pour les invitations envoyées depuis le tableau de bord.
2. Dans **Sign In / Providers**, désactiver **Allow new users to sign up**. Les droits de boutique dépendent déjà des autorisations attribuées dans la base.
3. Dans **Users**, inviter l’adresse Direction. Si Supabase refuse d’envoyer à une adresse externe à l’organisation, configurer le SMTP du projet boutique, puis renvoyer l’invitation.
4. Après l’envoi, avant l’ouverture du lien, attribuer le rôle dans le **SQL Editor** du projet boutique avec la requête suivante. Remplacer l’adresse d’exemple par celle du destinataire.

```sql
insert into public.boutique_members (user_id, email, role)
select id, lower(email), 'direction'
from auth.users
where lower(email) = 'adresse-direction@example.com'
  and invited_at is not null
  and coalesce(encrypted_password, '') = ''
on conflict (user_id) do nothing;
```

5. Le destinataire ouvre son invitation et choisit un mot de passe sur `/admin`. Le menu **Utilisateurs** permet ensuite d’inviter des collaborateurs, de changer leur rôle et de retirer ou rétablir leur accès.
6. Dans **Produits**, le compte Direction peut lancer **Transférer les photos d’origine dans Storage**. Les photos historiques s’affichent depuis la vitrine tant que leur transfert n’a pas été enregistré. Les nouvelles photos sont téléversées directement dans Storage lors de l’enregistrement. Le bouton peut être relancé après une interruption.
