# Álbum de Gala · Fiesta de Fin de Año 2026 — Solcan Lab

Aplicación web móvil con estética de **vidrio biselado glossy** para capturar y compartir fotografías en vivo durante la Fiesta de Fin de Año de Solcan Lab.

## Características
- **Acceso Directo sin Registro:** Al escanear el código QR, cualquier invitado entra directamente a **Subir** o explorar el **Álbum** sin formularios.
- **Cámara en Vivo:** Captura directa desde la cámara del celular con animación minimalista de subida integrada (hasta 10 fotografías activas por dispositivo, con opción de retirar fotos propias desde el Álbum).
- **Dinámica Interactiva:** Ordenamiento por recientes, podio de más votadas con ♥, más comentadas y agrupación automática por momentos de la noche, con visor inmersivo y comentarios.
- **Extras del Evento:**
  - `/admin`: Generador de **Tarjetones QR de Gala imprimibles**, podio de likes y moderación *(PIN por defecto: `solcan2026`)*.
  - `/tv`: Modo **Mural en Vivo** para pantalla o proyector con código QR integrado.
  - Generador de **Postal Collage HD** descargable para compartir.

## Despliegue en Supabase + Vercel
1. En **Supabase → SQL Editor**, ejecuta el contenido completo de `supabase/schema.sql`.
2. En **Vercel → Settings → Environment Variables**, configura:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_ADMIN_PIN` *(opcional, por defecto `solcan2026`)*
   - `VITE_MAX_PHOTOS_PER_GUEST` *(opcional, por defecto `10`)*

## Desarrollo Local
```bash
npm install
npm run dev
```
