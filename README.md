# Álbum Compartido · Fiesta de Fin de Año 2026 — Solcan Lab

Aplicación web móvil y responsiva para compartir fotografías en **calidad 100% original** organizadas por **Nombre de Mesa** durante la Fiesta de Fin de Año de Solcan Lab.

## Características
- **QR Único Universal:** Sin numerar mesas previamente; al escanear el código QR cada mesa registra su propio nombre (o se une con un toque a una mesa ya creada).
- **Calidad 100% Original sin Pérdida:** Sube el archivo original intacto desde **Cámara directa** o **Galería múltiple** (hasta 10 fotos activas por dispositivo, pudiendo eliminar fotos propias para liberar espacio).
- **Dinámica en Vivo:** Filtros por **Nombre de Mesa**, **Con más likes arriba 🏆**, **Más comentadas** y **Por momentos (Perspectivas)**, más visor oscuro con descarga original y comentarios.
- **Extras del Evento:**
  - `/admin`: Generador de **Tarjetones QR Navideños imprimibles**, podio de likes y moderación *(PIN por defecto: `solcan2026`)*.
  - `/tv`: Modo **Mural en Vivo** para pantalla o proyector con QR integrado.
  - Generador de **Postal Collage HD** descargable para WhatsApp.

## Despliegue en Supabase + Vercel
1. En un proyecto de **Supabase**, abre **SQL Editor** y ejecuta el contenido completo de `supabase/schema.sql`.
2. Importa este repositorio en **Vercel** (Framework Preset: `Vite`) y agrega las variables de entorno:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_ADMIN_PIN` *(opcional, por defecto `solcan2026`)*
   - `VITE_MAX_PHOTOS_PER_GUEST` *(opcional, por defecto `10`)*

## Desarrollo Local
```bash
npm install
npm run dev
```
*(Si no hay variables de Supabase configuradas en `.env`, funciona automáticamente en modo local guardando archivos originales en `local-data/`).*
