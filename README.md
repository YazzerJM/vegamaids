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
- Docker (solo para Postgres en desarrollo local; en producción se usa un Postgres instalado)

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
| `npm run db:up` / `db:down` | Solo desarrollo: levanta o detiene el contenedor de Postgres (los datos se guardan en el volumen `pgdata`) |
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

## Correo con Outlook

Las cotizaciones se envían desde `OUTLOOK_USER` con Microsoft Graph (OAuth2). Configuración, una sola vez:

1. En https://entra.microsoft.com → **App registrations → New registration**:
   - Nombre: `Vegamaids Cotizador`
   - Tipo de cuenta: **Personal Microsoft accounts only**
   - Redirect URI (**Web**): `http://localhost:3000/api/outlook/callback`
2. En **Authentication**, agrega también `https://TU-DOMINIO/api/outlook/callback` para producción.
3. **Certificates & secrets → New client secret**: copia el *Value* a `OUTLOOK_CLIENT_SECRET`. El secreto caduca, así que anota la fecha.
4. **API permissions → Add → Microsoft Graph → Delegated**: `Mail.Send`, `offline_access`, `User.Read`.
5. Copia el **Application (client) ID** a `OUTLOOK_CLIENT_ID`.
6. En el panel, al enviar una cotización aparece **Conectar Outlook**. Inicia sesión con `OUTLOOK_USER` y acepta los permisos.

El token queda guardado en la base de datos (tabla `MailAccount`) y se renueva solo con cada envío. Si pasa ~90 días sin enviar nada, o si cambias la contraseña de la cuenta, vuelve a pulsar **Conectar Outlook**.

## Producción (VPS con Postgres instalado, sin Docker)

1. **Crea el usuario y la base** en el Postgres del VPS (una sola vez):

   ```bash
   sudo -u postgres psql -c "CREATE USER vegamaids WITH PASSWORD 'una-contraseña-segura';"
   sudo -u postgres psql -c "CREATE DATABASE vegamaids OWNER vegamaids;"
   ```

2. **Crea el `.env` en el servidor** con:
   - `DATABASE_URL="postgresql://vegamaids:una-contraseña-segura@localhost:5432/vegamaids?schema=public"` (codifica en URL los caracteres especiales de la contraseña)
   - `ADMIN_PASSWORD`, `SESSION_SECRET`, `OUTLOOK_USER`, `OUTLOOK_CLIENT_ID`, `OUTLOOK_CLIENT_SECRET`, `APP_URL` (ver "Correo con Outlook")
   - `TZ=America/Los_Angeles`: los filtros de "hoy" y "semana" usan la zona horaria del servidor.

   Las variables `POSTGRES_*` no hacen falta: solo las usa `docker-compose.yml` en local.

3. **Despliega**:

   ```bash
   npm ci                    # instala dependencias y genera el cliente de Prisma
   npm run db:deploy         # aplica las migraciones pendientes
   npm run db:seed           # solo la primera vez (si lo repites no duplica ni pisa precios)
   npm run build
   npm start
   ```

En producción usa siempre `db:deploy`, nunca `db:migrate`. Si la app y Postgres están en el mismo VPS, no expongas el puerto 5432 a internet.

### Sin dominio (sslip.io)

Por `http://IP` no funciona el login (la cookie de sesión es `secure` en producción) ni Outlook (Microsoft exige https). Con [sslip.io](https://sslip.io) la IP se convierte en un nombre gratis con HTTPS: si la IP es `203.0.113.5`, el nombre es `203-0-113-5.sslip.io`.

1. En `.env`: `APP_URL="https://203-0-113-5.sslip.io"`, luego `npm run build && pm2 restart vegamaids`.
2. Nginx (`/etc/nginx/sites-available/vegamaids`), proxy a la app:

   ```nginx
   server {
       server_name 203-0-113-5.sslip.io;
       location / {
           proxy_pass http://127.0.0.1:3000;
           proxy_http_version 1.1;
           proxy_set_header Host $host;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection "upgrade";
       }
   }
   ```

3. Certificado: `sudo certbot --nginx -d 203-0-113-5.sslip.io` (se renueva solo).
4. En Entra → Authentication agrega `https://203-0-113-5.sslip.io/api/outlook/callback` y pulsa **Conectar Outlook** en el panel.

Si cambia la IP del VPS, actualiza `APP_URL`, nginx, el certificado y el redirect de Microsoft.
