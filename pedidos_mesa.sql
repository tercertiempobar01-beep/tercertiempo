-- ============================================================
-- PEDIDOS ABIERTOS DE LAS MESAS (PERSISTENCIA Y SINCRONIZACIÓN)
-- ============================================================
--
-- Ejecutar UNA vez en Supabase → SQL Editor, ANTES de desplegar
-- la versión de la app que usa la tabla "pedidos_mesa_items".
--
-- Problema que resuelve:
--   Los productos de una mesa abierta vivían solo en la memoria
--   del navegador hasta cobrar la cuenta. Al recargar, cerrar el
--   navegador o entrar desde otro computador, el pedido se perdía
--   (la mesa seguía "ocupada" pero con $0 y 0 productos).
--
-- Qué hace este script (todo es NUEVO; no modifica nada existente):
--   1. Crea la tabla "pedidos_mesa_items": un renglón por producto
--      del pedido abierto de cada mesa (precio y nombre se guardan
--      tal como se agregaron, igual que hacía la app en memoria).
--   2. Políticas RLS: solo usuarios activos con rol administrador
--      o vendedor pueden ver y modificar los pedidos abiertos.
--   3. Agrega la columna opcional "abierta_desde" a "mesas" para
--      no perder la hora de apertura de la mesa al recargar.
--   4. Activa Supabase Realtime para "pedidos_mesa_items" y
--      "mesas", para que los demás computadores vean los cambios.
--
-- No toca: ventas, venta_detalles, jornadas, productos, inventario,
-- el trigger trg_asignar_jornada_a_venta ni las políticas actuales.
-- La venta se sigue creando como siempre al cobrar la cuenta; al
-- cobrar o liberar la mesa, la app borra los renglones de esa mesa
-- en "pedidos_mesa_items".
--
-- Se puede ejecutar más de una vez sin problema.
-- ============================================================


-- ------------------------------------------------------------
-- 1. TABLA
-- ------------------------------------------------------------

create table if not exists public.pedidos_mesa_items (
  id bigint generated always as identity primary key,
  mesa_id bigint not null references public.mesas (id) on delete cascade,
  producto_id bigint not null,
  nombre text not null,
  precio numeric not null check (precio >= 0),
  cantidad integer not null check (cantidad > 0),
  imagen_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Un producto aparece una sola vez por mesa; la cantidad se
  -- acumula en el mismo renglón (igual que en la app).
  constraint pedidos_mesa_items_mesa_producto_unico unique (mesa_id, producto_id)
);

create index if not exists idx_pedidos_mesa_items_mesa_id
  on public.pedidos_mesa_items (mesa_id);


-- ------------------------------------------------------------
-- 2. RLS (solo usuarios activos administrador / vendedor)
-- ------------------------------------------------------------

alter table public.pedidos_mesa_items enable row level security;

drop policy if exists "pedidos_mesa_items_select_usuarios_activos" on public.pedidos_mesa_items;
create policy "pedidos_mesa_items_select_usuarios_activos"
  on public.pedidos_mesa_items
  for select
  to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
        and p.activo
        and p.rol in ('administrador', 'vendedor')
    )
  );

drop policy if exists "pedidos_mesa_items_insert_usuarios_activos" on public.pedidos_mesa_items;
create policy "pedidos_mesa_items_insert_usuarios_activos"
  on public.pedidos_mesa_items
  for insert
  to authenticated
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
        and p.activo
        and p.rol in ('administrador', 'vendedor')
    )
  );

drop policy if exists "pedidos_mesa_items_update_usuarios_activos" on public.pedidos_mesa_items;
create policy "pedidos_mesa_items_update_usuarios_activos"
  on public.pedidos_mesa_items
  for update
  to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
        and p.activo
        and p.rol in ('administrador', 'vendedor')
    )
  )
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
        and p.activo
        and p.rol in ('administrador', 'vendedor')
    )
  );

drop policy if exists "pedidos_mesa_items_delete_usuarios_activos" on public.pedidos_mesa_items;
create policy "pedidos_mesa_items_delete_usuarios_activos"
  on public.pedidos_mesa_items
  for delete
  to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
        and p.activo
        and p.rol in ('administrador', 'vendedor')
    )
  );


-- ------------------------------------------------------------
-- 3. HORA DE APERTURA DE LA MESA (columna opcional, nullable)
-- ------------------------------------------------------------

alter table public.mesas
  add column if not exists abierta_desde timestamptz;


-- ------------------------------------------------------------
-- 4. REALTIME
-- ------------------------------------------------------------

do $$
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    create publication supabase_realtime;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'pedidos_mesa_items'
  ) then
    alter publication supabase_realtime add table public.pedidos_mesa_items;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'mesas'
  ) then
    alter publication supabase_realtime add table public.mesas;
  end if;
end $$;


-- ============================================================
-- VERIFICACIÓN (opcional)
-- ============================================================
--
-- Debe listar las 4 políticas de pedidos_mesa_items, la columna
-- abierta_desde de mesas y las 2 tablas en Realtime.
-- ============================================================

select 'politica' as tipo, policyname as nombre
from pg_policies
where schemaname = 'public' and tablename = 'pedidos_mesa_items'
union all
select 'columna', column_name
from information_schema.columns
where table_schema = 'public' and table_name = 'mesas' and column_name = 'abierta_desde'
union all
select 'realtime', tablename
from pg_publication_tables
where pubname = 'supabase_realtime'
  and tablename in ('pedidos_mesa_items', 'mesas')
order by 1, 2;
