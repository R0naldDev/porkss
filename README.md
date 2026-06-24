# Pork Addictions POS 🔥

Sistema web responsive para administrar mesas, comandas, productos, usuarios, tasa diaria y ventas del restaurante **Pork Addictions**.

El proyecto está preparado para trabajar localmente, publicarse en GitHub y desplegarse en Vercel usando una base de datos PostgreSQL externa.

## Funciones principales

- Inicio de sesión con roles: `ADMIN`, `CAJERO` y `MESERO`.
- Mesas libres/ocupadas y comandas abiertas por mesa.
- Productos organizados por categorías.
- Registro de precios en USD y conversión a bolívares con la tasa diaria.
- Cierre de ventas por efectivo en dólares, efectivo en bolívares o pago móvil.
- Resumen diario de ventas, métodos de pago y rendimiento por mesero.
- Administración de usuarios, mesas, categorías y productos.
- Diseño responsive para teléfono, tablet y escritorio.

## Tecnologías

- Next.js 15 con App Router
- React 18 y TypeScript
- Tailwind CSS y componentes Radix UI
- NextAuth.js con autenticación por credenciales
- Prisma ORM
- PostgreSQL
- Vercel

## Requisitos

- Node.js 22
- npm 10 o superior
- PostgreSQL 14 o superior, local o administrado

## Instalación local

```bash
git clone URL_DE_TU_REPOSITORIO.git
cd pork-addictions-pos
npm install
cp .env.example .env
```

Configura `.env`:

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE?sslmode=require"
NEXTAUTH_SECRET="una-clave-larga-y-aleatoria"
NEXTAUTH_URL="http://localhost:3000"
RESTAURANT_TIME_ZONE="America/Caracas"

SEED_ADMIN_EMAIL="admin@tudominio.com"
SEED_ADMIN_NAME="Administrador"
SEED_ADMIN_PASSWORD="una-contraseña-segura"
```

En macOS puedes generar `NEXTAUTH_SECRET` con:

```bash
openssl rand -base64 32
```

Aplica la migración y crea el administrador inicial:

```bash
npm run db:deploy
npm run db:seed
npm run dev
```

Abre `http://localhost:3000` e inicia sesión con las credenciales definidas en las variables `SEED_ADMIN_*`.

### PostgreSQL local con Docker (opcional)

```bash
docker run --name pork-postgres \
  -e POSTGRES_USER=pork \
  -e POSTGRES_PASSWORD=cambia-esta-clave \
  -e POSTGRES_DB=pork_addictions \
  -p 5432:5432 \
  -d postgres:16-alpine
```

La URL local correspondiente sería:

```env
DATABASE_URL="postgresql://pork:cambia-esta-clave@localhost:5432/pork_addictions"
```

## Scripts disponibles

| Comando | Uso |
|---|---|
| `npm run dev` | Servidor local de desarrollo |
| `npm run build` | Compila la aplicación para producción |
| `npm start` | Inicia la compilación de producción |
| `npm run typecheck` | Verifica TypeScript |
| `npm run lint` | Ejecuta ESLint |
| `npm run db:deploy` | Aplica migraciones existentes |
| `npm run db:migrate` | Crea una migración durante desarrollo |
| `npm run db:seed` | Crea/actualiza el administrador y datos iniciales |
| `npm run db:studio` | Abre Prisma Studio |

## Subir a GitHub

```bash
git init
git add .
git commit -m "Initial production-ready version"
git branch -M main
git remote add origin URL_DE_TU_REPOSITORIO.git
git push -u origin main
```

No subas `.env`. El repositorio ya incluye `.gitignore` y solamente debe conservar `.env.example`.

## Despliegue en Vercel

### 1. Crea la base de datos

Desde Vercel Marketplace puedes conectar Prisma Postgres, Neon, Supabase u otro PostgreSQL compatible. Para funciones serverless usa una URL con pooling cuando el proveedor ofrezca esa opción.

La integración debe proporcionar o permitir configurar:

```env
DATABASE_URL="postgresql://..."
```

### 2. Aplica la migración inicial

Con la URL de producción cargada en tu entorno local:

```bash
npm run db:deploy
npm run db:seed
```

Las migraciones no se ejecutan automáticamente durante cada build para evitar que despliegues Preview modifiquen accidentalmente la base de datos de producción.

Después del primer seed, elimina las variables `SEED_ADMIN_*` del entorno donde no sean necesarias.

### 3. Importa el repositorio

1. En Vercel selecciona **Add New → Project**.
2. Importa el repositorio de GitHub.
3. Vercel detectará Next.js automáticamente.
4. Agrega las variables de entorno indicadas abajo.
5. Publica el proyecto.

### 4. Variables de producción

| Variable | Obligatoria | Descripción |
|---|---:|---|
| `DATABASE_URL` | Sí | Conexión PostgreSQL, preferiblemente con pooling |
| `NEXTAUTH_SECRET` | Sí | Secreto aleatorio largo para firmar sesiones |
| `NEXTAUTH_URL` | Sí | URL canónica, por ejemplo `https://pos.tudominio.com` |
| `RESTAURANT_TIME_ZONE` | Sí | Usa `America/Caracas` para el restaurante |
| `SEED_ADMIN_EMAIL` | Solo seed | Correo del primer administrador |
| `SEED_ADMIN_NAME` | Solo seed | Nombre del primer administrador |
| `SEED_ADMIN_PASSWORD` | Solo seed | Contraseña inicial segura |

## Seguridad incluida

- No existen credenciales predeterminadas en el repositorio.
- El registro público de usuarios fue eliminado; solo un administrador puede crearlos.
- Las contraseñas se almacenan con bcrypt.
- El middleware restringe páginas según el rol.
- Las APIs vuelven a validar sesión, rol y datos recibidos.
- Abrir comandas y cerrar ventas usa transacciones para evitar estados parciales.
- Los productos con historial se archivan en vez de eliminarse.
- No se permite eliminar mesas con historial ni desactivar al último administrador.
- La tasa diaria y los reportes usan la zona horaria configurada.

## Estructura

```text
app/                    Páginas y API Routes
components/             Componentes de interfaz
lib/                    Prisma, autenticación, fechas y utilidades
prisma/                 Esquema y migraciones PostgreSQL
scripts/                Seed seguro e idempotente
public/                 Recursos públicos
.github/workflows/      Validación automática en GitHub Actions
docs/                   Análisis técnico del proyecto
```

## Consideraciones de producción

- Vercel no debe utilizarse como almacenamiento permanente de archivos. Para futuras imágenes de productos usa Vercel Blob, S3, Cloudinary o un servicio equivalente y guarda solamente la URL.
- Mantén la base de datos en una región cercana a la región de ejecución de Vercel.
- Configura copias de seguridad de PostgreSQL.
- Revisa `docs/ANALISIS.md` antes de usar el sistema como POS principal.

## Estado de validación

- `npm run typecheck`: aprobado.
- `next build`: aprobado.
- Prisma Client está configurado para generarse automáticamente durante `npm install` mediante `postinstall`.

## Licencia

Este repositorio no incluye una licencia pública. Añade la licencia que corresponda antes de distribuirlo a terceros.
