# TERCER TIEMPO · Sistema de ventas e inventario

Instalación independiente del sistema de gestión de mesas, ventas, jornadas,
inventario, reportes y usuarios. Tiene su propio repositorio, su propio
proyecto Supabase y su propio despliegue en Vercel.

## Variables de entorno

Copia `.env.example` como `.env.local` (local) o configúralas en Vercel
(*Project → Settings → Environment Variables*):

| Variable | Dónde se usa | Pública |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | navegador y servidor | sí |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | navegador | sí |
| `SUPABASE_SERVICE_ROLE_KEY` | solo servidor (`app/api/usuarios`) | **no** |
| `NEXT_PUBLIC_SITE_URL` | enlaces de recuperación de contraseña y metadatos | sí |

Nunca subas `.env.local` ni claves secretas al repositorio.

## Base de datos (Supabase)

Los scripts de `supabase/` se ejecutan una sola vez, en orden, sobre un
proyecto vacío:

1. `supabase/01_esquema.sql`: tablas, llaves, índices, funciones, trigger,
   RLS, políticas, bucket `productos` y Realtime.
2. `supabase/02_catalogo_productos.sql`: catálogo de productos con el
   inventario en cero.
3. `supabase/03_permisos.sql`: permisos de los roles de la API, idénticos
   al original (los proyectos nuevos de Supabase no los conceden solos).

Los archivos `.sql` de la raíz son los scripts históricos de cambios y ya
están incluidos en `01_esquema.sql`.

## Primer administrador (procedimiento seguro)

La contraseña la eliges tú; nunca se guarda en el código ni en el repositorio.

1. En Supabase: *Authentication → Users → Add user → Create new user*.
   Escribe el correo y una contraseña segura, y marca *Auto Confirm User*.
2. En *SQL Editor*, ejecuta (cambia el nombre y el correo):

   ```sql
   insert into public.profiles (id, nombre, email, rol, activo)
   select id, 'Nombre del administrador', email, 'administrador', true
   from auth.users
   where email = 'correo@ejemplo.com';
   ```

3. Inicia sesión en la aplicación con ese correo. Desde el módulo
   *Usuarios* el administrador crea a los demás usuarios.

## Autenticación

En *Authentication → URL Configuration*:

- **Site URL**: la URL del despliegue (por ejemplo `https://tercer-tiempo-bar.vercel.app`).
- **Redirect URLs**: `https://<dominio>/restablecer-contrasena`.

## Desarrollo local

```bash
npm install
npm run dev
```

Abre http://localhost:3000.
