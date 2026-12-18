create type public.app_role as enum ('municipalidad');
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Ver mis roles" on public.user_roles for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create table public.negocios (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(nombre) between 2 and 100),
  rubro text not null check (rubro in ('Gastronomía','Alojamiento','Cicloturismo','Artesanía','Vinos','Otro')),
  descripcion text not null default '' check (char_length(descripcion) <= 500),
  horario text not null default '' check (char_length(horario) <= 80),
  promocion text not null default '' check (char_length(promocion) <= 120),
  telefono text not null default '' check (char_length(telefono) <= 20),
  latitud double precision check (latitud between -90 and 90),
  longitud double precision check (longitud between -180 and 180),
  user_id uuid not null default auth.uid(),
  created_at timestamptz not null default now()
);
create index negocios_user_idx on public.negocios (user_id, created_at desc);
create index negocios_created_idx on public.negocios (created_at desc);
grant select on public.negocios to anon;
grant select, insert, update, delete on public.negocios to authenticated;
grant all on public.negocios to service_role;
alter table public.negocios enable row level security;
create policy "Ver pymes anon" on public.negocios for select to anon using (true);
create policy "Ver pymes" on public.negocios for select to authenticated using (true);
create policy "Crear mi pyme" on public.negocios for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Editar mi pyme" on public.negocios for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Borrar mi pyme" on public.negocios for delete to authenticated using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'municipalidad')));

create table public.visitas (
  id uuid primary key default gen_random_uuid(),
  ruta_id text not null,
  fecha date not null,
  visitantes integer not null default 0,
  completadas integer not null default 0,
  minutos_promedio integer not null default 180,
  unique (ruta_id, fecha)
);
grant select on public.visitas to authenticated;
grant all on public.visitas to service_role;
alter table public.visitas enable row level security;
create policy "Municipalidad ve visitas" on public.visitas for select to authenticated using ((select public.has_role((select auth.uid()), 'municipalidad')));

insert into public.visitas (ruta_id, fecha, visitantes, completadas, minutos_promedio)
select r, current_date - d, 40 + floor(random()*120)::int, 15 + floor(random()*55)::int, 160 + floor(random()*70)::int
from unnest(array['vuelta-al-valle','ruta-del-vino','sendero-la-vinilla','costa-quintay-tunquen']) r, generate_series(0,29) d;