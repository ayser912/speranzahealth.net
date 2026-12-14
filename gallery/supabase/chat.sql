-- Community chat rooms of the Speranza Health app (gallery/lib/chat.js).
-- Only the gallery server reads and writes this table, with the service key. RLS is on and there are
-- no policies, so the public (anon) key cannot read or change anything.
create table if not exists public.chat_messages (
  id          text primary key,
  room        text not null,
  user_id     text not null,
  name        text not null,
  username    text not null,
  profession  text,
  avatar_v    text,
  text        text not null default '',
  photo       text,
  created_at  timestamptz not null default now(),
  reports     jsonb not null default '[]'::jsonb
);
create index if not exists chat_messages_room_time on public.chat_messages (room, created_at desc);
create index if not exists chat_messages_user_time on public.chat_messages (user_id, created_at desc);
alter table public.chat_messages enable row level security;
-- Only the server's secret (service_role) key may use the table through the Data API. Nothing is granted
-- to anon or authenticated (needed when "Grant API access to new tables automatically" is off).
revoke all on public.chat_messages from anon, authenticated;
grant select, insert, update, delete on public.chat_messages to service_role;
