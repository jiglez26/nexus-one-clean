-- IDENTIDAD MILLONARIA: tablas y funciones aisladas dentro del proyecto NEXUS ONE.
-- Ejecutar en Supabase SQL Editor. No modifica profiles ni otras tablas de NEXUS ONE.
create extension if not exists pgcrypto;

create table if not exists public.im_rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  host_user_id uuid not null,
  status text not null default 'waiting' check (status in ('waiting','playing','finished')),
  created_at timestamptz not null default now(),
  started_at timestamptz
);
create table if not exists public.im_players (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.im_rooms(id) on delete cascade,
  user_id uuid not null,
  name text not null,
  is_host boolean not null default false,
  role text check (role in ('millionaire','investigator')),
  joined_at timestamptz not null default now(),
  unique(room_id,user_id)
);
create table if not exists public.im_votes (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.im_rooms(id) on delete cascade,
  voter_user_id uuid not null,
  target_player_id uuid not null references public.im_players(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(room_id,voter_user_id)
);
alter table public.im_rooms enable row level security;
alter table public.im_players enable row level security;
alter table public.im_votes enable row level security;
revoke all on public.im_rooms, public.im_players, public.im_votes from anon, authenticated;
grant usage on schema public to anon, authenticated;

create or replace function public.im_create_room(p_player_name text)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare v_uid uuid:=auth.uid(); v_room public.im_rooms; v_code text;
begin
 if v_uid is null then raise exception 'Inicia sesión para crear una sala.'; end if;
 if length(trim(p_player_name))<2 or length(trim(p_player_name))>18 then raise exception 'El nombre debe tener entre 2 y 18 caracteres.'; end if;
 loop
   v_code:=upper(substr(encode(gen_random_bytes(5),'hex'),1,6));
   exit when not exists(select 1 from public.im_rooms where code=v_code);
 end loop;
 insert into public.im_rooms(code,host_user_id) values(v_code,v_uid) returning * into v_room;
 insert into public.im_players(room_id,user_id,name,is_host) values(v_room.id,v_uid,trim(p_player_name),true);
 return jsonb_build_object('room_id',v_room.id,'code',v_code);
end $$;

create or replace function public.im_join_room(p_room_code text,p_player_name text)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare v_uid uuid:=auth.uid(); v_room public.im_rooms; v_count int;
begin
 if v_uid is null then raise exception 'Inicia sesión para unirte.'; end if;
 if length(trim(p_player_name))<2 or length(trim(p_player_name))>18 then raise exception 'El nombre debe tener entre 2 y 18 caracteres.'; end if;
 select * into v_room from public.im_rooms where code=upper(trim(p_room_code)) for update;
 if not found then raise exception 'No existe una sala con ese código.'; end if;
 if v_room.status<>'waiting' then raise exception 'La partida ya comenzó.'; end if;
 select count(*) into v_count from public.im_players where room_id=v_room.id;
 if v_count>=10 then raise exception 'La sala está llena (máximo 10 jugadores).'; end if;
 insert into public.im_players(room_id,user_id,name) values(v_room.id,v_uid,trim(p_player_name))
 on conflict(room_id,user_id) do update set name=excluded.name;
 return jsonb_build_object('room_id',v_room.id,'code',v_room.code);
end $$;

create or replace function public.im_start_game(p_room_code text)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare v_room public.im_rooms; v_count int; v_millionaire uuid;
begin
 select * into v_room from public.im_rooms where code=upper(trim(p_room_code)) for update;
 if not found or v_room.host_user_id<>auth.uid() then raise exception 'Solo el anfitrión puede iniciar la partida.'; end if;
 if v_room.status<>'waiting' then raise exception 'La partida ya fue iniciada.'; end if;
 select count(*) into v_count from public.im_players where room_id=v_room.id;
 if v_count<3 then raise exception 'Se necesitan al menos 3 jugadores.'; end if;
 select id into v_millionaire from public.im_players where room_id=v_room.id order by random() limit 1;
 update public.im_players set role=case when id=v_millionaire then 'millionaire' else 'investigator' end where room_id=v_room.id;
 update public.im_rooms set status='playing',started_at=now() where id=v_room.id;
 return jsonb_build_object('status','playing');
end $$;

create or replace function public.im_get_room_state(p_room_code text)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare v_room public.im_rooms; v_me public.im_players; v_players jsonb; v_millionaire text;
begin
 select * into v_room from public.im_rooms where code=upper(trim(p_room_code));
 if not found then raise exception 'La sala no existe.'; end if;
 select * into v_me from public.im_players where room_id=v_room.id and user_id=auth.uid();
 if not found then raise exception 'No perteneces a esta sala.'; end if;
 select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'name',p.name,'is_host',p.is_host,'is_ready',true) order by p.joined_at),'[]'::jsonb)
 into v_players from public.im_players p where p.room_id=v_room.id;
 if v_room.status='finished' then select name into v_millionaire from public.im_players where room_id=v_room.id and role='millionaire'; end if;
 return jsonb_build_object('code',v_room.code,'status',v_room.status,'is_host',v_me.is_host,'my_role',v_me.role,'players',v_players,'millionaire_name',v_millionaire);
end $$;

create or replace function public.im_finish_game(p_room_code text)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare v_room public.im_rooms;
begin
 select * into v_room from public.im_rooms where code=upper(trim(p_room_code)) for update;
 if not found or v_room.host_user_id<>auth.uid() then raise exception 'Solo el anfitrión puede finalizar.'; end if;
 if v_room.status<>'playing' then raise exception 'No hay una partida en curso.'; end if;
 update public.im_rooms set status='finished' where id=v_room.id;
 return jsonb_build_object('status','finished');
end $$;

revoke all on function public.im_create_room(text),public.im_join_room(text,text),public.im_start_game(text),public.im_get_room_state(text),public.im_finish_game(text) from public;
grant execute on function public.im_create_room(text),public.im_join_room(text,text),public.im_start_game(text),public.im_get_room_state(text),public.im_finish_game(text) to authenticated;


create or replace function public.im_cast_vote(p_room_code text,p_target_player_id uuid)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare v_room public.im_rooms; v_me public.im_players; v_target public.im_players; v_votes int; v_players int;
begin
 select * into v_room from public.im_rooms where code=upper(trim(p_room_code)) for update;
 if not found or v_room.status<>'playing' then raise exception 'La partida no está aceptando votos.'; end if;
 select * into v_me from public.im_players where room_id=v_room.id and user_id=auth.uid();
 if not found then raise exception 'No perteneces a esta sala.'; end if;
 select * into v_target from public.im_players where id=p_target_player_id and room_id=v_room.id;
 if not found then raise exception 'Jugador no válido.'; end if;
 if v_target.user_id=v_me.user_id then raise exception 'No puedes votarte a ti mismo.'; end if;
 insert into public.im_votes(room_id,voter_user_id,target_player_id) values(v_room.id,v_me.user_id,v_target.id)
 on conflict(room_id,voter_user_id) do nothing;
 select count(*) into v_votes from public.im_votes where room_id=v_room.id;
 select count(*) into v_players from public.im_players where room_id=v_room.id;
 if v_votes>=v_players then update public.im_rooms set status='finished' where id=v_room.id; end if;
 return jsonb_build_object('votes_received',v_votes,'players_total',v_players,'finished',v_votes>=v_players);
end $$;

create or replace function public.im_get_room_state(p_room_code text)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare v_room public.im_rooms; v_me public.im_players; v_players jsonb; v_millionaire text; v_votes int; v_total int; v_has_voted boolean;
begin
 select * into v_room from public.im_rooms where code=upper(trim(p_room_code));
 if not found then raise exception 'La sala no existe.'; end if;
 select * into v_me from public.im_players where room_id=v_room.id and user_id=auth.uid();
 if not found then raise exception 'No perteneces a esta sala.'; end if;
 select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'name',p.name,'is_host',p.is_host,'is_ready',true) order by p.joined_at),'[]'::jsonb) into v_players
 from public.im_players p where p.room_id=v_room.id;
 select count(*) into v_votes from public.im_votes where room_id=v_room.id;
 select count(*) into v_total from public.im_players where room_id=v_room.id;
 select exists(select 1 from public.im_votes where room_id=v_room.id and voter_user_id=auth.uid()) into v_has_voted;
 if v_room.status='finished' then select name into v_millionaire from public.im_players where room_id=v_room.id and role='millionaire'; end if;
 return jsonb_build_object('code',v_room.code,'status',v_room.status,'is_host',v_me.is_host,'my_role',v_me.role,'my_player_id',v_me.id,'players',v_players,'millionaire_name',v_millionaire,'votes_received',v_votes,'players_total',v_total,'has_voted',v_has_voted);
end $$;

revoke all on function public.im_cast_vote(text,uuid) from public;
grant execute on function public.im_cast_vote(text,uuid),public.im_get_room_state(text) to authenticated;
