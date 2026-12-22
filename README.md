# Vega Maids · Cotizador

Panel para crear y guardar cotizaciones de limpieza, editar el catálogo de precios y ver los ingresos.

- **Dashboard** (`/dashboard`): ingresos, cobrado, por cobrar y total cotizado, con una gráfica y filtros (hoy, semana, mes, últimos 30 días o un rango de fechas). Las fechas que se usan son las del servicio; si una cotización no tiene, se usa la fecha de creación.
- **Cotizaciones** (`/cotizaciones`): lista con búsqueda, filtro por estado, cambio rápido de estado, duplicar y eliminar.
- **Nueva / editar** (`/cotizaciones/nueva`, `/cotizaciones/[id]`): el cotizador, con guardado y PDF.
- **Catálogo** (`/catalogo`): secciones, conceptos y precios de inicio, tipos de limpieza (multiplicador), frecuencias (descuento) y ajustes generales.

Estados de una cotización: Borrador, Enviada, Aceptada, Pagada y Cancelada. **Ingresos = Aceptadas + Pagadas.**
Cada cotización guarda una copia de sus precios, así que cambiar el catálogo no altera las cotizaciones ya guardadas.

## Requisitos

- Node 20+
- Docker (para Postgres)

## Primer arranque

```bash
cp .env.example .env      # y cambia ADMIN_PASSWORD y SESSION_SECRET (openssl rand -base64 32)
npm install               # también genera el cliente de Prisma
npm run db:up             # levanta Postgres en Docker
npm run db:migrate        # crea las tablas
npm run db:seed           # carga el catálogo inicial
npm run dev
```

Abre http://localhost:3000 y entra con la contraseña de `ADMIN_PASSWORD`.

## Scripts de base de datos

| Script | Qué hace |
| --- | --- |
| `npm run db:up` / `db:down` | Levanta o detiene el contenedor de Postgres (los datos se guardan en el volumen `pgdata`) |
| `npm run db:migrate` | Aplica las migraciones en desarrollo (y crea una nueva si cambiaste `prisma/schema.prisma`) |
| `npm run db:deploy` | Aplica las migraciones en producción |
| `npm run db:seed` | Carga el catálogo inicial; no duplica nada ni pisa los precios que ya editaste |
| `npm run db:studio` | Abre Prisma Studio para ver y editar las tablas |

## Estructura

- `prisma/schema.prisma`: modelos (Category, CatalogItem, ServiceType, Frequency, Settings, Quote, QuoteLine).
- `prisma/seed-data.ts`: catálogo inicial.
- `lib/pricing.ts`: cálculo de la cotización, compartido por el cotizador y el servidor.
- `lib/data/*`: lecturas de la base (verifican la sesión).
- `app/(admin)/*/actions.ts`: Server Actions (verifican la sesión y validan las entradas).
- `lib/auth.ts`, `lib/session.ts`, `proxy.ts`: login con contraseña y cookie firmada (30 días).

## Producción

Define `DATABASE_URL`, `ADMIN_PASSWORD` y `SESSION_SECRET`. Los filtros de "hoy" y "semana" usan la zona horaria del servidor: configura `TZ=America/Los_Angeles` en el entorno.
