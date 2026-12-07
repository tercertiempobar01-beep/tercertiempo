-- ============================================================
-- MESAS: PERMITIR QUE LOS VENDEDORES CREEN Y ELIMINEN MESAS
-- ============================================================
--
-- Ejecutar UNA vez en Supabase → SQL Editor.
--
-- Antes solo el administrador podía crear y eliminar mesas: las
-- únicas políticas de INSERT y DELETE de "mesas" son
-- "mesas_insert_administradores" y "mesas_delete_administradores"
-- (es_administrador_activo()). Este script AGREGA dos políticas
-- nuevas, una para INSERT y otra para DELETE. No borra ni modifica
-- las políticas existentes: en Postgres las políticas permisivas se
-- suman (basta con que una lo permita), así que el administrador
-- conserva todo su acceso.
--
-- Reglas:
--   - Solo usuarios activos con rol administrador o vendedor.
--   - Solo se puede crear una mesa en estado 'libre' (igual que
--     hace el botón "+ Nueva mesa").
--   - Solo se puede eliminar una mesa en estado 'libre' (la app
--     además impide eliminar mesas con pedido pendiente).
--   - No cambia SELECT ni UPDATE.
--
-- Se puede ejecutar más de una vez sin problema.
-- ============================================================

drop policy if exists "mesas_insert_usuarios_activos" on public.mesas;

create policy "mesas_insert_usuarios_activos"
  on public.mesas
  for insert
  to authenticated
  with check (
    estado = 'libre'
    and exists (
      select 1
      from public.profiles p
      where p.id = auth.uid()
        and p.activo
        and p.rol in ('administrador', 'vendedor')
    )
  );

drop policy if exists "mesas_delete_usuarios_activos" on public.mesas;

create policy "mesas_delete_usuarios_activos"
  on public.mesas
  for delete
  to authenticated
  using (
    estado = 'libre'
    and exists (
      select 1
      from public.profiles p
      where p.id = auth.uid()
        and p.activo
        and p.rol in ('administrador', 'vendedor')
    )
  );

-- ============================================================
-- VERIFICACIÓN (opcional)
-- ============================================================
--
-- Deberían aparecer las 4 políticas anteriores más
-- "mesas_insert_usuarios_activos" y "mesas_delete_usuarios_activos".
-- ============================================================

select policyname, permissive, cmd, qual, with_check
from pg_policies
where schemaname = 'public' and tablename = 'mesas'
order by cmd, policyname;
