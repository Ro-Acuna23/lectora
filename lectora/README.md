# Lectora

Aplicación personal para organizar y leer libros EPUB y PDF, con sincronización entre dispositivos.

## Stack

- Next.js App Router y TypeScript
- Supabase Auth, PostgreSQL y Storage (plan Free)
- Motion for React para animaciones

## Desarrollo local

1. Instala Node.js 20.9 o superior.
2. Copia `.env.example` como `.env.local` y configura la URL y la clave publicable de Supabase.
3. Ejecuta `npm install` y después `npm run dev`.
4. Abre `http://localhost:3000`.

`.env.local` está excluido de Git. Nunca agregues claves secretas de Supabase al cliente ni al repositorio.
