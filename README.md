# Inspección Inicial Vehículo Pesado (Web – Vercel)

Aplicación web con firma, fotos, checklist y PDF. Lista para desplegar en Vercel.

## Requisitos
- Node.js 18+
- npm o pnpm

## Desarrollo local
```bash
npm i
npm run dev
```

## Despliegue en Vercel
1. Crea un repositorio con estos archivos.
2. Importa el repo en Vercel.
3. Framework: Next.js (App Router).
4. Build Command: `npm run build`
5. Output Directory: `.next` (por defecto).

## Personalización
- Edita el bloque SECCIONES en `app/page.jsx` para alinear exactamente con tu Excel.
- Cambia logo y colores en `app/page.jsx`.
- El historial se guarda en localStorage del navegador.
