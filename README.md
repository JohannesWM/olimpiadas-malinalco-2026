# I Olimpiadas Familiares · Malinalco 2026 (Arias / Salazar)

Plataforma web en vivo para las **I Olimpiadas Familiares Arias / Salazar** (25–26 de Diciembre 2026 · Camper Club, Malinalco).

## Características Principales

- **Medallero Oficial en Vivo (`/`)**:
  - Orden olímpico oficial por Oros, Platas y Bronces, con empate total marcado como campeonato compartido (`=`).
  - Cada podio grupal cuenta una vez en el medallero.
  - Cálculo automático de premios en MXN (**Oro $100 · Plata $50 · Bronce $20 MXN por participante**) y tabla de medallistas individuales.
- **Modo TV / HDMI (`/tv`)**:
  - Pantalla completa de alto contraste diseñada para la TV de Camper Club, con actualización automática cada 4 segundos.
- **Cuentas sin contraseña para participantes**:
  - Cualquier familiar puede entrar o crear su cuenta ingresando únicamente su nombre, elegir su delegación y marcar en qué pruebas compite.
  - Protección automática contra suplantación de cuentas de administrador.
- **Panel de Administración (`/admin`)**:
  - Cuenta preconfigurada: **`Johannes W`** (contraseña inicial: `Administrator101!@#`).
  - Control completo sobre: medallero/resultados, programa en vivo y banner principal, las 11 delegaciones (9×5 + 2×6), participantes, cuadros de eliminación directa (11 → 8 → 4 → 2 con partido de bronce), calificaciones de los Abuelos (Clavados y Batalla de Baile con desempates oficiales), avisos en vivo y creación de nuevos administradores.

## Desarrollo Local

```bash
npm install
npm run dev
```

La aplicación corre en `http://localhost:3000`. Sin variables de Supabase configuradas, persiste los datos de forma atómica en `./data/olympics-db.json`.

## Despliegue en Vercel + Supabase

1. Crea un proyecto en Supabase y ejecuta la migración [`supabase/migrations/0001_initial_schema.sql`](supabase/migrations/0001_initial_schema.sql).
2. Configura las variables de entorno en Vercel (ver `.env.example`):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `AUTH_SESSION_SECRET` (cadena aleatoria larga)
3. Despliega con `vercel --prod`.

## Pruebas

```bash
npm run typecheck
npm test
npm run build
```
