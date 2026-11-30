-- PUTXZ PRIVATE v4.0 — Supabase schema
-- Run the whole file once in Supabase Dashboard > SQL Editor.
-- This creates tables, triggers, RPCs, RLS policies, Storage buckets and Realtime publication.

create extension if not exists pgcrypto;

-- ---------- Profiles ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username = lower(username) and username ~ '^[a-z0-9_]{3,24}$'),
  display_name text not null default 'Putxz User' check (char_length(display_name) between 1 and 48),
  bio text not null default '' check (char_length(bio) <= 160),
  avatar_path text,
  is_owner boolean not null default false,
  show_online boolean not null default true,
  show_last_seen boolean not null default true,
  show_status_to_friends boolean not null default true,
  last_seen_at timestamptz not null default now(),
  online_until timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles add column if not exists online_until timestamptz not null default now();

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at before update on public.profiles
for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  wanted_username text;
  wanted_name text;
begin
  wanted_username := lower(coalesce(new.raw_user_meta_data->>'username', split_part(coalesce(new.email, 'user'), '@', 1)));
  wanted_username := regexp_replace(wanted_username, '[^a-z0-9_]', '', 'g');
  if length(wanted_username) < 3 then wanted_username := 'user_' || substr(new.id::text, 1, 8); end if;
  wanted_username := left(wanted_username, 24);
  wanted_name := coalesce(nullif(trim(new.raw_user_meta_data->>'display_name'), ''), wanted_username);
  insert into public.profiles(id, username, display_name)
  values (new.id, wanted_username, left(wanted_name, 48))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- ---------- Friend requests / accepted friendships ----------
create table if not exists public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  addressee_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (requester_id <> addressee_id),
  unique(requester_id, addressee_id)
);
create index if not exists friendships_addressee_idx on public.friendships(addressee_id, status);
create index if not exists friendships_requester_idx on public.friendships(requester_id, status);

drop trigger if exists friendships_updated_at on public.friendships;
create trigger friendships_updated_at before update on public.friendships
for each row execute function public.set_updated_at();

create or replace function public.are_friends(a uuid, b uuid)
returns boolean language sql stable security definer set search_path = public
as $$
  select auth.uid() in (a,b) and exists (
    select 1 from public.friendships f
    where f.status = 'accepted'
      and ((f.requester_id = a and f.addressee_id = b) or (f.requester_id = b and f.addressee_id = a))
  );
$$;

create or replace function public.request_friend(target_user uuid)
returns text language plpgsql security definer set search_path = public
as $$
declare me uuid := auth.uid(); row_id uuid; row_status text;
begin
  if me is null then raise exception 'Login diperlukan'; end if;
  if target_user = me then raise exception 'Tidak bisa menambahkan diri sendiri'; end if;
  if not exists(select 1 from public.profiles where id = target_user) then raise exception 'Akun tidak ditemukan'; end if;
  select id, status into row_id, row_status from public.friendships where requester_id = me and addressee_id = target_user;
  if row_id is not null then return row_status; end if;
  select id, status into row_id, row_status from public.friendships where requester_id = target_user and addressee_id = me;
  if row_id is not null then
    if row_status = 'pending' then
      update public.friendships set status = 'accepted' where id = row_id;
      return 'accepted';
    end if;
    return row_status;
  end if;
  insert into public.friendships(requester_id, addressee_id, status) values (me, target_user, 'pending');
  return 'pending';
end;
$$;

create or replace function public.respond_friend_request(request_id uuid, accept_request boolean)
returns boolean language plpgsql security definer set search_path = public
as $$
declare changed integer;
begin
  if auth.uid() is null then raise exception 'Login diperlukan'; end if;
  if accept_request then
    update public.friendships set status = 'accepted'
      where id = request_id and addressee_id = auth.uid() and status = 'pending';
  else
    delete from public.friendships
      where id = request_id and addressee_id = auth.uid() and status = 'pending';
  end if;
  get diagnostics changed = row_count;
  return changed > 0;
end;
$$;

create or replace function public.remove_friend(other_user uuid)
returns boolean language plpgsql security definer set search_path = public
as $$
declare changed integer;
begin
  if auth.uid() is null then raise exception 'Login diperlukan'; end if;
  delete from public.friendships
   where status = 'accepted'
     and ((requester_id = auth.uid() and addressee_id = other_user)
       or (requester_id = other_user and addressee_id = auth.uid()));
  get diagnostics changed = row_count;
  return changed > 0;
end;
$$;

create or replace function public.search_users(search_text text)
returns table(
  id uuid, username text, display_name text, bio text, avatar_path text,
  friend_state text, is_online boolean, last_seen_at timestamptz
)
language sql stable security definer set search_path = public
as $$
  select p.id, p.username, p.display_name, p.bio, p.avatar_path,
    case
      when p.id = auth.uid() then 'self'
      when exists(select 1 from public.friendships f where f.status='accepted' and ((f.requester_id=auth.uid() and f.addressee_id=p.id) or (f.requester_id=p.id and f.addressee_id=auth.uid()))) then 'friend'
      when exists(select 1 from public.friendships f where f.status='pending' and f.requester_id=auth.uid() and f.addressee_id=p.id) then 'outgoing'
      when exists(select 1 from public.friendships f where f.status='pending' and f.requester_id=p.id and f.addressee_id=auth.uid()) then 'incoming'
      else 'none' end as friend_state,
    (public.are_friends(auth.uid(), p.id) and p.show_online and p.online_until > now()) as is_online,
    case when public.are_friends(auth.uid(), p.id) and p.show_last_seen then p.last_seen_at else null end as last_seen_at
  from public.profiles p
  where auth.uid() is not null
    and p.id <> auth.uid()
    and (p.username ilike '%' || left(coalesce(search_text,''), 48) || '%'
      or p.display_name ilike '%' || left(coalesce(search_text,''), 48) || '%')
  order by (p.username = lower(search_text)) desc, p.display_name asc
  limit 30;
$$;

create or replace function public.get_my_profile()
returns setof public.profiles
language sql stable security invoker
as $$ select * from public.profiles where id = auth.uid(); $$;

create or replace function public.get_friend_list()
returns table(
  id uuid, username text, display_name text, bio text, avatar_path text,
  is_online boolean, last_seen_at timestamptz
)
language sql stable security definer set search_path = public
as $$
  select p.id,p.username,p.display_name,p.bio,p.avatar_path,
    (p.show_online and p.online_until > now()),
    case when p.show_last_seen then p.last_seen_at else null end
  from public.profiles p
  join public.friendships f on f.status='accepted' and (
    (f.requester_id=auth.uid() and f.addressee_id=p.id) or (f.addressee_id=auth.uid() and f.requester_id=p.id))
  where auth.uid() is not null
  order by p.display_name;
$$;

create or replace function public.get_friend_requests()
returns table(id uuid, requester_id uuid, username text, display_name text, bio text, avatar_path text, created_at timestamptz)
language sql stable security definer set search_path = public
as $$
 select f.id,p.id,p.username,p.display_name,p.bio,p.avatar_path,f.created_at
 from public.friendships f join public.profiles p on p.id=f.requester_id
 where f.addressee_id=auth.uid() and f.status='pending'
 order by f.created_at desc;
$$;

-- ---------- Conversations and messages ----------
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_one uuid not null references public.profiles(id) on delete cascade,
  user_two uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check(user_one < user_two),
  unique(user_one,user_two)
);

create or replace function public.get_or_create_conversation(other_user uuid)
returns uuid language plpgsql security definer set search_path = public
as $$
declare me uuid := auth.uid(); a uuid; b uuid; result_id uuid;
begin
  if me is null then raise exception 'Login diperlukan'; end if;
  if not public.are_friends(me, other_user) then raise exception 'Kalian harus berteman dulu untuk chat'; end if;
  a := least(me, other_user); b := greatest(me, other_user);
  insert into public.conversations(user_one,user_two) values(a,b)
  on conflict(user_one,user_two) do update set updated_at=public.conversations.updated_at
  returning id into result_id;
  return result_id;
end;
$$;

create or replace function public.can_access_conversation(conversation uuid, viewer uuid)
returns boolean language sql stable security definer set search_path = public
as $$
 select viewer = auth.uid() and exists(select 1 from public.conversations c
  where c.id=conversation and viewer in (c.user_one,c.user_two) and public.are_friends(c.user_one,c.user_two));
$$;

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null default 'text' check(kind in ('text','image','video','audio','file','sticker')),
  body text not null default '' check(char_length(body) <= 4000),
  caption text not null default '' check(char_length(caption) <= 1000),
  media_path text,
  reply_to uuid references public.messages(id) on delete set null,
  edited_at timestamptz,
  read_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists messages_conversation_created_idx on public.messages(conversation_id, created_at desc);

create or replace function public.bump_conversation()
returns trigger language plpgsql security definer set search_path = public
as $$ begin update public.conversations set updated_at=new.created_at where id=new.conversation_id; return new; end; $$;
drop trigger if exists messages_bump_conversation on public.messages;
create trigger messages_bump_conversation after insert on public.messages for each row execute function public.bump_conversation();

create table if not exists public.message_reactions (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.messages(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  emoji text not null check(char_length(emoji) between 1 and 16),
  created_at timestamptz not null default now(),
  unique(message_id,user_id,emoji)
);

-- ---------- Status / stories ----------
create table if not exists public.status_updates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null default 'text' check(kind in ('text','image','video')),
  body text not null default '' check(char_length(body) <= 1000),
  media_path text,
  background text not null default '#6c42d9' check(background ~ '^#[0-9A-Fa-f]{6}$'),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '24 hours')
);
create index if not exists status_updates_exp_idx on public.status_updates(expires_at);

create or replace function public.cleanup_expired_status()
returns integer language plpgsql security definer set search_path=public
as $$ declare n integer; begin delete from public.status_updates where expires_at <= now(); get diagnostics n=row_count; return n; end; $$;

-- ---------- Calls and WebRTC signaling ----------
create table if not exists public.calls (
  id uuid primary key default gen_random_uuid(),
  caller_id uuid not null references public.profiles(id) on delete cascade,
  callee_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check(kind in ('voice','video')),
  status text not null default 'ringing' check(status in ('ringing','accepted','rejected','ended','missed')),
  created_at timestamptz not null default now(),
  answered_at timestamptz,
  ended_at timestamptz,
  check(caller_id <> callee_id)
);
create index if not exists calls_callee_created_idx on public.calls(callee_id,created_at desc);
create table if not exists public.call_signals (
  id bigint generated always as identity primary key,
  call_id uuid not null references public.calls(id) on delete cascade,
  from_user uuid not null references public.profiles(id) on delete cascade,
  signal_type text not null check(signal_type in ('offer','answer','ice','bye')),
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists call_signals_call_idx on public.call_signals(call_id,id);

-- ---------- Stickers ----------
create table if not exists public.sticker_packs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  source text not null default 'custom' check(source in ('custom','telegram')),
  created_at timestamptz not null default now()
);
create table if not exists public.sticker_items (
  id uuid primary key default gen_random_uuid(),
  pack_id uuid not null references public.sticker_packs(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  storage_path text not null,
  emoji text not null default '🙂',
  created_at timestamptz not null default now()
);

create or replace function public.can_view_status(owner uuid, viewer uuid)
returns boolean language sql stable security definer set search_path = public
as $$
  select viewer = auth.uid() and (owner = viewer or (
    public.are_friends(owner, viewer)
    and exists(select 1 from public.profiles p where p.id=owner and p.show_status_to_friends)
  ));
$$;

-- ---------- RLS ----------
alter table public.profiles enable row level security;
alter table public.friendships enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.message_reactions enable row level security;
alter table public.status_updates enable row level security;
alter table public.calls enable row level security;
alter table public.call_signals enable row level security;
alter table public.sticker_packs enable row level security;
alter table public.sticker_items enable row level security;

-- Profiles are private by default. Search and public profile cards use the safe RPC.
drop policy if exists profiles_select_self on public.profiles;
create policy profiles_select_self on public.profiles for select to authenticated using (id=auth.uid());
drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles for update to authenticated using (id=auth.uid()) with check (id=auth.uid());
revoke update on public.profiles from authenticated;
grant update(display_name,bio,avatar_path,show_online,show_last_seen,show_status_to_friends,last_seen_at,online_until) on public.profiles to authenticated;
grant select on public.profiles to authenticated;

-- Friendship reads are only for participants; changes go through RPC functions.
create policy friendships_select_participant on public.friendships for select to authenticated
using (requester_id=auth.uid() or addressee_id=auth.uid());

create policy conversations_select_member on public.conversations for select to authenticated
using (auth.uid() in (user_one,user_two) and public.are_friends(user_one,user_two));

create policy messages_select_member on public.messages for select to authenticated
using (public.can_access_conversation(conversation_id,auth.uid()));
create policy messages_insert_member on public.messages for insert to authenticated
with check (sender_id=auth.uid() and public.can_access_conversation(conversation_id,auth.uid()));
create policy messages_update_sender on public.messages for update to authenticated
using (sender_id=auth.uid() and public.can_access_conversation(conversation_id,auth.uid()))
with check (sender_id=auth.uid() and public.can_access_conversation(conversation_id,auth.uid()));
create policy messages_read_receiver on public.messages for update to authenticated
using (sender_id<>auth.uid() and public.can_access_conversation(conversation_id,auth.uid()))
with check (sender_id<>auth.uid() and public.can_access_conversation(conversation_id,auth.uid()));
revoke update on public.messages from authenticated;
grant select,insert on public.messages to authenticated;
grant update(body,caption,edited_at,deleted_at) on public.messages to authenticated;
grant update(read_at) on public.messages to authenticated;

create policy reactions_select_member on public.message_reactions for select to authenticated
using (exists(select 1 from public.messages m where m.id=message_id and public.can_access_conversation(m.conversation_id,auth.uid())));
create policy reactions_insert_self on public.message_reactions for insert to authenticated
with check (user_id=auth.uid() and exists(select 1 from public.messages m where m.id=message_id and public.can_access_conversation(m.conversation_id,auth.uid())));
create policy reactions_delete_self on public.message_reactions for delete to authenticated using (user_id=auth.uid());
grant select,insert,delete on public.message_reactions to authenticated;

create policy status_select_owner_or_friend on public.status_updates for select to authenticated
using (expires_at > now() and public.can_view_status(user_id,auth.uid()));
create policy status_insert_self on public.status_updates for insert to authenticated
with check (user_id=auth.uid() and expires_at <= now() + interval '24 hours' and expires_at > now());
create policy status_delete_self on public.status_updates for delete to authenticated using (user_id=auth.uid());
grant select,insert,delete on public.status_updates to authenticated;

create policy calls_select_participant on public.calls for select to authenticated
using (auth.uid() in (caller_id,callee_id));
create policy calls_insert_friend on public.calls for insert to authenticated
with check (caller_id=auth.uid() and public.are_friends(caller_id,callee_id));
create policy calls_update_participant on public.calls for update to authenticated
using (auth.uid() in (caller_id,callee_id)) with check (auth.uid() in (caller_id,callee_id));
revoke update on public.calls from authenticated;
grant select,insert on public.calls to authenticated;
grant update(status,answered_at,ended_at) on public.calls to authenticated;

create policy call_signals_select_participant on public.call_signals for select to authenticated
using (exists(select 1 from public.calls c where c.id=call_id and auth.uid() in (c.caller_id,c.callee_id)));
create policy call_signals_insert_sender on public.call_signals for insert to authenticated
with check (from_user=auth.uid() and exists(select 1 from public.calls c where c.id=call_id and auth.uid() in (c.caller_id,c.callee_id)));
grant select,insert on public.call_signals to authenticated;

create policy sticker_packs_select_auth on public.sticker_packs for select to authenticated using (true);
create policy sticker_packs_insert_self on public.sticker_packs for insert to authenticated with check (owner_id=auth.uid());
create policy sticker_packs_delete_self on public.sticker_packs for delete to authenticated using (owner_id=auth.uid());
grant select,insert,delete on public.sticker_packs to authenticated;
create policy sticker_items_select_auth on public.sticker_items for select to authenticated using (true);
create policy sticker_items_insert_self on public.sticker_items for insert to authenticated with check (owner_id=auth.uid());
create policy sticker_items_delete_self on public.sticker_items for delete to authenticated using (owner_id=auth.uid());
grant select,insert,delete on public.sticker_items to authenticated;

-- Table privileges used by the authenticated client (RLS still filters every row).
grant select on public.friendships to authenticated;
grant select on public.conversations to authenticated;

-- RPC grants
revoke all on function public.are_friends(uuid,uuid) from public;
revoke all on function public.can_view_status(uuid,uuid) from public;
revoke all on function public.can_access_conversation(uuid,uuid) from public;
revoke all on function public.get_my_profile() from public;
revoke all on function public.get_friend_list() from public;
revoke all on function public.get_friend_requests() from public;
revoke all on function public.cleanup_expired_status() from public;
revoke all on function public.request_friend(uuid) from public;
revoke all on function public.respond_friend_request(uuid,boolean) from public;
revoke all on function public.remove_friend(uuid) from public;
revoke all on function public.search_users(text) from public;
revoke all on function public.get_friend_list() from public;
revoke all on function public.get_friend_requests() from public;
revoke all on function public.get_or_create_conversation(uuid) from public;
grant execute on function public.are_friends(uuid,uuid) to authenticated;
grant execute on function public.get_my_profile() to authenticated;
grant execute on function public.request_friend(uuid) to authenticated;
grant execute on function public.respond_friend_request(uuid,boolean) to authenticated;
grant execute on function public.remove_friend(uuid) to authenticated;
grant execute on function public.search_users(text) to authenticated;
grant execute on function public.get_friend_list() to authenticated;
grant execute on function public.get_friend_requests() to authenticated;
grant execute on function public.get_or_create_conversation(uuid) to authenticated;
grant execute on function public.can_view_status(uuid,uuid) to authenticated;
grant execute on function public.can_access_conversation(uuid,uuid) to authenticated;

-- Private Realtime typing channel: topic format typing:<conversation-uuid>.
-- Keep the default public-channel setting enabled for Postgres Changes subscriptions; this typing topic itself is private and RLS-checked.
drop policy if exists putxz_typing_receive on realtime.messages;
create policy putxz_typing_receive on realtime.messages for select to authenticated
using (extension='broadcast' and case when topic ~ '^typing:[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$' then public.can_access_conversation(split_part(topic,':',2)::uuid,auth.uid()) else false end);
drop policy if exists putxz_typing_send on realtime.messages;
create policy putxz_typing_send on realtime.messages for insert to authenticated
with check (extension='broadcast' and case when topic ~ '^typing:[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$' then public.can_access_conversation(split_part(topic,':',2)::uuid,auth.uid()) else false end);
-- Expired rows are filtered by RLS and clients; schedule cleanup separately if desired.

-- ---------- Storage buckets and policies ----------
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('avatars','avatars',true,5242880,array['image/jpeg','image/png','image/webp','image/avif']),
 ('chat-media','chat-media',false,52428800,array['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm','audio/webm','audio/ogg','audio/mpeg','audio/mp4','application/pdf','text/plain','application/zip','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document']),
 ('status-media','status-media',false,52428800,array['image/jpeg','image/png','image/webp','video/mp4','video/webm']),
 ('stickers','stickers',true,2097152,array['image/webp','image/png','image/jpeg'])
on conflict (id) do update set file_size_limit=excluded.file_size_limit, allowed_mime_types=excluded.allowed_mime_types;

create policy avatar_public_read on storage.objects for select to public using (bucket_id='avatars');
create policy avatar_insert_own on storage.objects for insert to authenticated with check (bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text);
create policy avatar_update_own on storage.objects for update to authenticated using (bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text) with check (bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text);
create policy avatar_delete_own on storage.objects for delete to authenticated using (bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text);

create policy chat_media_read_friend on storage.objects for select to authenticated using (
 bucket_id='chat-media' and public.can_access_conversation(((storage.foldername(name))[1])::uuid,auth.uid()));
create policy chat_media_insert_friend on storage.objects for insert to authenticated with check (
 bucket_id='chat-media' and (storage.foldername(name))[2]=auth.uid()::text
 and public.can_access_conversation(((storage.foldername(name))[1])::uuid,auth.uid()));
create policy chat_media_delete_own on storage.objects for delete to authenticated using (
 bucket_id='chat-media' and (storage.foldername(name))[2]=auth.uid()::text);

create policy status_media_read_friend on storage.objects for select to authenticated using (
 bucket_id='status-media' and exists(select 1 from public.status_updates s where s.media_path=name and s.expires_at>now()
 and public.can_view_status(s.user_id,auth.uid())));
create policy status_media_insert_own on storage.objects for insert to authenticated with check (
 bucket_id='status-media' and (storage.foldername(name))[1]=auth.uid()::text);
create policy status_media_delete_own on storage.objects for delete to authenticated using (
 bucket_id='status-media' and (storage.foldername(name))[1]=auth.uid()::text);

create policy stickers_public_read on storage.objects for select to public using (bucket_id='stickers');
create policy stickers_insert_own on storage.objects for insert to authenticated with check (bucket_id='stickers' and (storage.foldername(name))[1]=auth.uid()::text);
create policy stickers_delete_own on storage.objects for delete to authenticated using (bucket_id='stickers' and (storage.foldername(name))[1]=auth.uid()::text);

-- Add realtime-enabled tables once; ignore duplicate-object errors on rerun.
do $$
begin
  begin alter publication supabase_realtime add table public.messages; exception when duplicate_object then null; when undefined_object then null; end;
  begin alter publication supabase_realtime add table public.friendships; exception when duplicate_object then null; when undefined_object then null; end;
  begin alter publication supabase_realtime add table public.status_updates; exception when duplicate_object then null; when undefined_object then null; end;
  begin alter publication supabase_realtime add table public.calls; exception when duplicate_object then null; when undefined_object then null; end;
  begin alter publication supabase_realtime add table public.call_signals; exception when duplicate_object then null; when undefined_object then null; end;
  begin alter publication supabase_realtime add table public.message_reactions; exception when duplicate_object then null; when undefined_object then null; end;
end $$;

-- ---------- Owner bootstrap ----------
-- 1) In Supabase > Authentication > Users, manually add the first user:
--    Email: putxz@users.putxz.app (or the username you want + @users.putxz.app)
--    Confirm user immediately, set your password, and add metadata if the UI allows:
--    {"username":"putxz","display_name":"Putxz"}
-- 2) Run this query once, replacing the email if you chose another username:
-- update public.profiles set is_owner=true where id=(select id from auth.users where email='putxz@users.putxz.app');
-- 3) Disable public signups in Authentication > Settings > User Signups.
