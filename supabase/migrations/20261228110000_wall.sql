-- The endorsements. Somebody sends the form (sew), the words are saved where nobody can read them, and I get a mail with a link.
-- The link opens a page with a button (wall_link). Only that button puts the words on the wall, where everybody can read them (wall_list).
-- The mail goes out through Resend. Its key is kept in the Vault of this project under the name RESEND_API_KEY.
-- To take one off the wall again: empty its accepted_at in the table private.wall.
create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;

create schema if not exists private; -- not part of the public address of the database
revoke all on schema private from public, anon, authenticated;

create table private.wall (
  id uuid primary key default gen_random_uuid(),
  token uuid not null unique default gen_random_uuid(), -- the link in my mail
  words text not null check (char_length(words) between 1 and 280),
  name text not null check (char_length(name) between 1 and 40),
  role text not null default '' check (char_length(role) <= 60),
  link text not null default '' check (char_length(link) <= 130),
  how text not null default '',
  emblem text not null default 'star',
  thread text not null default 'navy',
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  mail_id bigint,         -- the last try to mail me
  mail_tried_at timestamptz,
  mailed_at timestamptz   -- it really went out
);
alter table private.wall enable row level security;

-- one line of plain text, never longer than the form allows
create function private.plain(v text, n int) returns text language sql immutable set search_path = ''
as $$ select left(btrim(regexp_replace(coalesce(v, ''), '[\s[:cntrl:]]+', ' ', 'g')), n) $$;

create function private.html(v text) returns text language sql immutable set search_path = ''
as $$ select replace(replace(replace(replace(replace(v, '&', '&amp;'), '<', '&lt;'), '>', '&gt;'), '"', '&quot;'), '''', '&#39;') $$;

-- hands one mail to Resend. without the key nothing happens, the words simply wait
create function private.tell(q private.wall) returns void language plpgsql security definer set search_path = ''
as $$
declare
  key text; url text := 'https://ilijachrchev.com/yes.html#' || q.token; about text; n bigint;
begin
  select decrypted_secret into key from vault.decrypted_secrets where name = 'RESEND_API_KEY';
  if coalesce(btrim(key), '') = '' then return; end if;
  about := concat_ws(', ', nullif(q.role, ''), 'you know each other from: ' || nullif(q.how, ''));
  select net.http_post(
    url => 'https://api.resend.com/emails',
    headers => jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || btrim(key), 'Idempotency-Key', 'wall-' || q.id),
    body => jsonb_build_object(
      'from', 'Portfolio <onboarding@resend.dev>',
      'to', jsonb_build_array('ilijachrchev@gmail.com'),
      'subject', q.name || ' wants to be on your wall',
      'text', concat_ws(E'\n', q.words, '', q.name, nullif(about, ''), nullif(q.link, ''), '', 'Put it on the wall: ' || url, '', 'If you do nothing, it stays saved and nobody sees it.'),
      'html', '<div style="background:#F4EBDC;padding:32px 16px;font-family:Helvetica,Arial,sans-serif;color:#0B1437"><div style="max-width:520px;margin:0 auto">'
        || '<p style="margin:0 0 20px;font-size:24px;line-height:1.35;font-weight:600">' || private.html(q.words) || '</p>'
        || '<p style="margin:0 0 4px;font-size:16px;font-weight:600">' || private.html(q.name) || '</p>'
        || '<p style="margin:0 0 4px;font-size:15px;color:#5b6078">' || private.html(about) || '</p>'
        || case when q.link = '' then '' else '<p style="margin:0;font-size:15px"><a href="' || private.html(q.link) || '" style="color:#1D3BFF">' || private.html(q.link) || '</a></p>' end
        || '<p style="margin:28px 0"><a href="' || url || '" style="display:inline-block;background:#6E1028;color:#F4EBDC;text-decoration:none;font-weight:600;font-size:16px;padding:14px 22px;border-radius:999px">Put it on the wall</a></p>'
        || '<p style="margin:0;font-size:13px;color:#5b6078">If you do nothing, it stays saved and nobody sees it.</p></div></div>'
    )
  ) into n;
  update private.wall set mail_id = n, mail_tried_at = now() where id = q.id;
end $$;

-- every ten minutes: notes which mails went out, and tries the others again
create function private.keep_telling() returns void language plpgsql security definer set search_path = ''
as $$
declare q private.wall;
begin
  update private.wall w set mailed_at = now() from net._http_response r where w.mailed_at is null and r.id = w.mail_id and r.status_code between 200 and 299;
  for q in select * from private.wall where mailed_at is null and accepted_at is null and (mail_tried_at is null or mail_tried_at < now() - interval '9 minutes') order by created_at limit 10
  loop perform private.tell(q); end loop;
end $$;
select cron.schedule('keep-telling', '*/10 * * * *', 'select private.keep_telling()');

-- the form
create function public.sew(jsonb) returns jsonb language plpgsql security definer set search_path = ''
as $$
declare q private.wall; l text := private.plain($1->>'link', 120);
begin
  if coalesce($1->>'site', '') <> '' then return '{"ok":true}'; end if; -- a field nobody can see: only robots fill it in
  q.words := private.plain($1->>'words', 280); q.name := private.plain($1->>'name', 40);
  if q.words = '' or q.name = '' then raise sqlstate 'PT400' using message = 'Your words and your name are needed.'; end if;
  if (select count(*) from private.wall where created_at > now() - interval '1 hour') >= 20 then raise sqlstate 'PT429' using message = 'Too many people are sewing right now.'; end if;
  if l <> '' and l !~* '^https?://' then l := 'https://' || l; end if;
  if l !~* '^https?://[^\s<>"''/]+\.[^\s<>"'']+$' then l := ''; end if;
  insert into private.wall (words, name, role, link, how, emblem, thread) values (
    q.words, q.name, private.plain($1->>'role', 60), l,
    case when $1->>'how' in ('Work', 'University', 'Hackathon', 'Volunteering', 'Elsewhere') then $1->>'how' else '' end,
    case when $1->>'emblem' in ('star', 'heart', 'rocket', 'bolt', 'cap', 'plane', 'pencil', 'eight') then $1->>'emblem' else 'star' end,
    case when $1->>'thread' in ('navy', 'blue', 'burg', 'rose', 'gold') then $1->>'thread' else 'navy' end
  ) returning * into q;
  begin perform private.tell(q); exception when others then null; end; -- the words are saved, the mail gets another try
  return '{"ok":true}';
end $$;

-- the page behind the link in my mail. token alone: shows the words. with yes: puts them on the wall
create function public.wall_link(token uuid, yes boolean default false) returns jsonb language plpgsql security definer set search_path = ''
as $$
declare q private.wall;
begin
  if wall_link.yes then update private.wall w set accepted_at = now() where w.token = wall_link.token and w.accepted_at is null; end if;
  select * into q from private.wall w where w.token = wall_link.token;
  if q.id is null then raise sqlstate 'PT404' using message = 'This link is broken. Open it again from the mail.'; end if;
  return jsonb_build_object('ok', true, 'words', q.words, 'name', q.name, 'by', coalesce(nullif(q.role, ''), q.how), 'up', q.accepted_at is not null);
end $$;

-- the wall itself: only the ones I accepted
create function public.wall_list() returns jsonb language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'date', created_at::date, 'words', words, 'name', name, 'role', role, 'link', link, 'how', how, 'emblem', emblem, 'thread', thread) order by accepted_at), '[]')
  from private.wall where accepted_at is not null
$$;

revoke all on all functions in schema private from public, anon, authenticated;
revoke all on function public.sew(jsonb), public.wall_link(uuid, boolean), public.wall_list() from public;
grant execute on function public.sew(jsonb), public.wall_link(uuid, boolean), public.wall_list() to anon;
