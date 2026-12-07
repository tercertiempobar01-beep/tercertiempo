-- ============================================================
-- JORNADAS: PERMITIR QUE LOS VENDEDORES INICIEN Y CIERREN
-- ============================================================
--
-- Ejecutar UNA vez en Supabase → SQL Editor.
--
-- Antes solo el administrador podía iniciar/cerrar la jornada
-- (políticas RLS de la tabla "jornadas"). Este script AGREGA dos
-- políticas nuevas para que cualquier usuario activo (administrador
-- o vendedor) pueda hacerlo. No borra las políticas existentes:
-- en Postgres las políticas permisivas se suman (basta con que una
-- lo permita), así que el administrador conserva todo su acceso.
--
-- Reglas:
--   - Iniciar: solo se puede crear una jornada en estado 'abierta'
--     y a nombre propio (usuario_apertura = el usuario que la crea).
--   - Cerrar: solo se puede modificar una jornada que está 'abierta',
--     y solo para pasarla a 'cerrada' a nombre propio
--     (usuario_cierre = el usuario que la cierra).
--   - Un vendedor NO puede reabrir ni borrar jornadas.
--   - Usuarios inactivos no pueden hacer nada de esto.
--
-- Se puede ejecutar más de una vez sin problema.
-- ============================================================

drop policy if exists "jornadas_iniciar_usuarios_activos" on public.jornadas;

create policy "jornadas_iniciar_usuarios_activos"
  on public.jornadas
  for insert
  to authenticated
  with check (
    estado = 'abierta'
    and usuario_apertura = auth.uid()
    and exists (
      select 1
      from public.profiles p
      where p.id = auth.uid()
        and p.activo
        and p.rol in ('administrador', 'vendedor')
    )
  );

drop policy if exists "jornadas_cerrar_usuarios_activos" on public.jornadas;

create policy "jornadas_cerrar_usuarios_activos"
  on public.jornadas
  for update
  to authenticated
  using (
    estado = 'abierta'
    and exists (
      select 1
      from public.profiles p
      where p.id = auth.uid()
        and p.activo
        and p.rol in ('administrador', 'vendedor')
    )
  )
  with check (
    estado = 'cerrada'
    and usuario_cierre = auth.uid()
  );

-- ============================================================
-- VERIFICACIÓN (opcional)
-- ============================================================
--
-- Lista las políticas y triggers de "jornadas". Si después de
-- ejecutar este script un vendedor sigue sin poder iniciar/cerrar,
-- revisa aquí si hay alguna política RESTRICTIVE o algún trigger
-- que valide el rol 'administrador'.
-- ============================================================

select policyname, permissive, cmd, roles
from pg_policies
where schemaname = 'public' and tablename = 'jornadas'
order by cmd, policyname;

select tgname, pg_get_triggerdef(t.oid) as definicion
from pg_trigger t
where t.tgrelid = 'public.jornadas'::regclass
  and not t.tgisinternal;
