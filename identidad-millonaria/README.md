# IDENTIDAD MILLONARIA

Juego social de deducción para 3 a 10 participantes, cada uno desde su propio teléfono.

## Despliegue
Este proyecto está pensado para desplegarse en Vercel con **Root Directory** `identidad-millonaria`.

Variables de entorno requeridas:
- `VITE_SUPABASE_URL`: URL del proyecto NEXUS ONE.
- `VITE_SUPABASE_ANON_KEY`: clave pública anon/publishable del mismo proyecto. Nunca usar la service_role key en el navegador.

## Activar el backend
1. En el proyecto Supabase NEXUS ONE, abre SQL Editor.
2. Ejecuta el contenido de `supabase/schema.sql`.
3. En Authentication → Providers, habilita Anonymous Sign-Ins.
4. En Vercel, agrega las dos variables de entorno en Production y Preview y redepliega.

El esquema crea únicamente tablas con prefijo `im_`; no modifica las tablas existentes de NEXUS ONE. Las identidades secretas se devuelven únicamente al jugador autenticado correspondiente.

## Estado del MVP
Incluye creación y unión a salas, códigos privados, límite de 10 jugadores, inicio de partida y asignación privada del millonario. La votación y el sistema de puntuación son siguientes etapas.
