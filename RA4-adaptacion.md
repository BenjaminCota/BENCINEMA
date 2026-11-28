# RA4 — Proyecto Orquestado con Docker: adaptación al stack real de BENCINEMA

El enunciado de RA4 (`RA4.pdf`) asume un proyecto de la Unidad 3 con **Frontend
en React, Backend en Django y base de datos MySQL**. El proyecto real de este
repositorio (`cineretro-hub` / BENCINEMA) usa un stack distinto:

| Rol en el enunciado | Stack original del enunciado | Stack real de este proyecto |
|---|---|---|
| Frontend | React (Vite) | React (Vite) — igual |
| Backend | Django | **Express + TypeScript** (`server.ts`) |
| Base de datos | MySQL | **PostgreSQL** (Supabase en la nube normalmente; local en Docker) |

Se mantuvo el espíritu de la práctica (3 contenedores, red interna, variables
de entorno vía `.env`, volumen con prueba de persistencia) pero aplicado al
stack real, en vez de forzar Django/MySQL donde no existen.

## Qué se implementó

- **`Dockerfile.backend`**: imagen con Bun (coherente con `bun.lock` del
  proyecto) que instala dependencias y corre `server.ts`. Expone solo
  `/api/*` (variable `SERVE_FRONTEND=false`) — igual que un backend Django no
  serviría los archivos estáticos del frontend en este esquema de 3 contenedores.
- **`Dockerfile.frontend`**: imagen con Bun que corre el dev server de Vite
  con `--host 0.0.0.0` (el "secreto" del PASO 1 del enunciado), para que sea
  accesible desde fuera del contenedor. Ver `vite.config.ts` (`server.host`,
  `server.port`, y `server.proxy['/api']` que reenvía al backend).
- **`docker-compose.yml`**: tres servicios (`db`, `backend`, `frontend`) en
  una red privada (`bencinema-net`), con `depends_on` + healthchecks
  (`backend` espera a que `db` esté sano; `frontend` espera a `backend`).
- **Variables de entorno**: todo sensible sale de `.env` (no está en el
  repo — ver `.gitignore`); `docker-compose.yml` solo referencia
  `${VARIABLES}`. Plantilla en `.env.example`.
- **Persistencia**: volumen nombrado `db_data` montado en
  `/var/lib/postgresql/data` del contenedor `db`. El esquema
  (`docker/init-db/01-schema.sql`, copia de `supabase-schema.sql`) se
  auto-ejecuta la primera vez que Postgres arranca sin datos.
- **Código (`server.ts`)**: se agregó soporte para `DATABASE_URL` (Postgres
  local) como alternativa a Supabase para el registro/login de usuarios —
  así la demo de persistencia no depende de tener credenciales de Supabase
  en la nube. Fuera de Docker, sin `DATABASE_URL`, el comportamiento con
  Supabase sigue exactamente igual que antes.

## Verificación ya realizada en esta máquina

Se ejecutó `docker compose up -d --build` y se confirmó:

- Los 3 contenedores llegan a estado `Up`/`healthy` (`docker compose ps`).
- `http://localhost:3000/api/health` responde con
  `database.provider: "PostgreSQL (contenedor Docker local)"` y `connected: true`.
- `http://localhost:5173` sirve el frontend y el proxy `/api` hacia el backend
  funciona.
- Se registró un usuario de prueba (`docker.tester@bencinema.com`), se corrió
  `docker compose down` y luego `docker compose up -d`, y el login con las
  mismas credenciales siguió funcionando → el volumen persiste los datos.

El stack quedó **corriendo** para que tomes tus propias capturas (son tu
evidencia personal, no algo que deba generarse por ti).

## Checklist para armar el PDF entregable

1. **Enlace al repositorio de GitHub** — súbelo con `Dockerfile.backend`,
   `Dockerfile.frontend`, `docker-compose.yml`, `.dockerignore` y este README
   actualizado con instrucciones de instalación. Pendiente: crear el repo en
   GitHub si no existe aún y hacer push.
2. **Captura 1 — Contenedores corriendo**: ejecuta `docker compose ps` (o
   `docker ps`) y captura la terminal mostrando los 3 contenedores en `Up`.
3. **Captura 2 — Frontend**: abre `http://localhost:5173` en el navegador.
4. **Captura 3 — Backend**: como no hay Django/Swagger en este stack, usa
   `http://localhost:3000/api/health` (quedó documentado en el README por
   qué se sustituye).
5. **Captura 4 — Persistencia**: registra TU propio usuario en la web, haz
   `docker compose down`, luego `docker compose up -d`, y vuelve a loguearte
   (o muestra el registro aún en la base) con capturas de cada paso.
6. **Conclusión** — borrador sugerido (ajústalo a tu palabra):

   > Usar Docker para levantar un proyecto full-stack evita depender de que
   > cada máquina tenga instalado exactamente la misma versión de Node,
   > Python o el motor de base de datos: toda la configuración del entorno
   > (versión del runtime, variables, dependencias del sistema) queda
   > descrita una sola vez en los Dockerfiles y el docker-compose.yml, y
   > "con un solo comando" (`docker compose up`) cualquier persona reproduce
   > exactamente el mismo entorno, sin pasos manuales de instalación ni
   > discrepancias de versiones entre desarrolladores.

Este archivo (`RA4-adaptacion.md`) es documentación interna del repo — no es
el PDF a entregar. Conviértelo/combínalo con tus capturas en el documento
final que subas a la plataforma del curso.
