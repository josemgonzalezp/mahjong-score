# Project Rules: Anotador de Juego (PWA Mobile-First)

## 1. Arquitectura y Stack Tecnológico
- **Framework:** React + Vite + TypeScript.
- **UI & Estilos:** Mantine UI o Tailwind CSS (priorizando alto contraste, botones grandes y fácil mantenimiento).
- **Estado y Persistencia:** `localStorage` para persistencia local automática (sin backend requerido).
- **PWA:** Configurar `vite-plugin-pwa` (manifest, service worker, iconos) para que sea instalable en Android/iOS y funcione 100% offline.
- **Despliegue:** Preparado para hosting estático gratuito (Cloudflare Pages o Netlify).
- **Estructura de carpetas:** Feature-driven bajo `src/features/`:
  - `src/features/home/` (Inicio: Continuar / Nueva Partida)
  - `src/features/setup/` (Alta de los 4 jugadores)
  - `src/features/game/` (Tablero de 4 manos, ingreso manual/asistido, ranking y sugerencias)
  - `src/features/scoring/` (Lógica pura de cálculo de puntaje y algoritmo de sugerencias)

## 2. Accesibilidad y UX (Público +50, Mobile-First)
- **Tipografía:** Tamaño base mínimo de `18px` para textos generales y `24px–32px` (bold) para puntajes, diferencias y totales.
- **Áreas táctiles (Touch Targets):** Todo botón, selector o input debe tener una altura mínima de `52px–60px` y buen espaciado (`gap` mínimo de `12px`) para evitar toques accidentales.
- **Contraste y Claridad:** Alto contraste entre texto y fondo (idealmente fondo claro limpio y tipografía oscura nítida). Evitar íconos ambiguos sin texto; acompañar siempre con etiquetas claras.
- **Ingreso sin fricción:** En el ingreso manual, usar `inputMode="numeric"`. En el asistido, usar grillas de botones grandes en lugar de `<select>` pequeños o sliders.

## 3. Reglas de Negocio del Juego
- **Jugadores:** Exactamente 4 jugadores por partida.
- **Duración:** Exactamente 4 manos por partida.
- **Fórmula de Puntaje Asistido:**
  - `Base (B)`: Entero par desde `22` hasta `70` (múltiplo de 2).
  - `Dobles (D)`: `0` (etiquetado en UI como `Sin dobles / x3`), `1`, `2`, `3`, `4`, `5`, `6`.
  - **Cálculo:** `Puntaje = B * 3 * (2 ^ D)`
  - Ejemplos de validación:
    - Base 22, 0 dobles = `66` | 1 doble = `132` | 2 dobles = `264` | 5 dobles = `2112`
    - Base 24, 0 dobles = `72` | 1 doble = `144` | 2 dobles = `288`
    - Base 26, 0 dobles = `78` | 1 doble = `156` | 2 dobles = `312`
- **Cálculo de Diferencia con el Puntero:**
  - A partir del cierre de la **1ra mano** (y en adelante), mostrar para cada jugador su puntaje acumulado y la diferencia exacta contra el líder actual (`Puntero - Jugador`). Para el líder, mostrar badge "Puntero".
- **Algoritmo de Sugerencias (2 Alternativas más favorables):**
  - Dado un objetivo `Diferencia = D_obj > 0`, buscar combinaciones `(Base, Dobles)` válidas (`Base` par entre 22 y 70; `Dobles` entre 0 y 6) cuyo puntaje sea **mayor o igual** a `D_obj` (para alcanzar o superar al puntero).
  - **Criterio de "más favorable" (menor dificultad):** Penalizar los dobles altos y las bases extremas. Ordenar las candidatas que cubren `D_obj` priorizando:
    1. Menor cantidad de **Dobles** (hacer muchos dobles es muy difícil).
    2. Menor exceso sobre `D_obj` y/o menor **Base** necesaria para lograrlo (evitar bases altas innecesarias).
  - Devolver exactamente las **2 mejores alternativas distintas** (por ejemplo: la opción con menos dobles posible, y una segunda opción con una combinación equilibrada).

## 4. Convenciones de Código
- Desacoplar toda la lógica matemática y de `localStorage` de los componentes de UI (funciones puras testeables en `src/features/scoring/scoringUtils.ts`).
- No usar librerías pesadas innecesarias. Mantener el bundle liviano para carga instantánea en móviles.
- Todo el texto visible de la interfaz debe estar en **español rioplatense / neutro claro**.

## 5. Persistencia de Récord Histórico (Online / Offline)
- **Fuente remota:** Google Sheets vía Web App de Google Apps Script configurada en `VITE_RECORD_API_URL` y `VITE_RECORD_API_TOKEN`. Sin exponer credenciales de cuenta ni OAuth en el cliente.
- **Claves de caché local (`localStorage`):**
  - `record_cache_v1`: último récord vigente conocido (`{ fecha, jugador, rivales, puntos, syncedAt }`).
  - `record_pending_queue_v1`: cola FIFO de récords pendientes de subir cuando no hubo conexión o falló el `POST`.
- **Estrategia de lectura (Offline-first):**
  1. Renderizar de inmediato el récord desde `record_cache_v1` (si existe) para no bloquear la UI.
  2. Si hay conexión (`navigator.onLine`), consultar `GET` en background; si el servidor devuelve un récord distinto/mayor, actualizar `record_cache_v1` y la vista.
- **Estrategia de escritura (al cerrar la Mano 4):**
  - Evaluar al ganador de la partida contra el máximo conocido (`localStorage` y último `GET` disponible).
  - Solo si `puntajeGanador > maxConocido.puntos`, intentar `POST`.
  - Si el `POST` falla o no hay red, encolar el registro en `record_pending_queue_v1` y notificar estado *"Pendiente de sincronizar"*.
- **Reintento automático:** Al iniciar la app o dispararse el evento `online`, drenar `record_pending_queue_v1` en orden; el Apps Script sigue siendo la fuente de verdad y descarta valores que ya no superen el máximo actual.

## 6. Pantalla Principal — Recuadro de Récord Vigente
- Debajo de los botones **Continuar Partida** y **Nueva Partida**, renderizar un recuadro de alto contraste con:
  - **Puntos** (tamaño destacado, ej. `32px` bold).
  - **Jugador** que ostenta el récord.
  - **Rivales** de esa partida.
  - **Fecha** del logro.
  - **Badge de estado:** `Sincronizado`, `Sin conexión (caché)` o `Pendiente de envío`.
- Si aún no existe récord ni en caché ni en la nube, mostrar un estado vacío claro (*"Aún no hay récords registrados"*).