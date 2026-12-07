-- ============================================================
-- TERCER TIEMPO · 03_permisos.sql
-- Permisos (GRANT) idénticos a los de YOPLAY BEER.
-- Los proyectos Supabase nuevos ya no conceden permisos automáticos
-- a los roles de la API sobre las tablas creadas por SQL; sin este
-- script la aplicación no puede leer ni escribir aunque las políticas
-- RLS estén correctas. Las políticas RLS siguen decidiendo qué filas
-- puede ver o cambiar cada usuario.
-- ============================================================

begin;

-- Tablas con acceso completo para anon, authenticated y service_role
-- (arwdDxtm en el original)
revoke all on public.detalle_ventas, public.jornadas, public.pedidos_mesa_items,
  public.profiles, public.sucursales, public.usuarios
  from anon, authenticated, service_role;
grant all on public.detalle_ventas, public.jornadas, public.pedidos_mesa_items,
  public.profiles, public.sucursales, public.usuarios
  to anon, authenticated, service_role;

-- Tablas sin acceso para anon; authenticated con select/insert/update/delete/maintain
-- (authenticated=arwdm y service_role=arwdDxtm en el original)
revoke all on public.mesas, public.movimientos_inventario, public.productos,
  public.venta_detalles, public.ventas
  from anon, authenticated, service_role;
grant select, insert, update, delete, maintain on public.mesas, public.movimientos_inventario,
  public.productos, public.venta_detalles, public.ventas
  to authenticated;
grant all on public.mesas, public.movimientos_inventario, public.productos,
  public.venta_detalles, public.ventas
  to service_role;

-- Secuencias (rwU en el original)
grant select, update, usage on
  public.detalle_ventas_id_seq, public.jornadas_id_seq, public.mesas_id_seq,
  public.movimientos_inventario_id_seq, public.pedidos_mesa_items_id_seq,
  public.productos_id_seq, public.usuarios_id_seq, public.venta_detalles_id_seq,
  public.ventas_id_seq
  to anon, authenticated, service_role;

-- Funciones (=X, anon, authenticated, service_role en el original)
grant execute on function public.asignar_jornada_a_venta() to public, anon, authenticated, service_role;
grant execute on function public.es_administrador_activo() to public, anon, authenticated, service_role;
grant execute on function public.registrar_movimiento_inventario(bigint, text, integer, text) to public, anon, authenticated, service_role;

commit;
