# Plan de Tareas: Mini App Anotador de Juego (PWA)

## Fase 1: Setup e Infraestructura PWA
- [ ] Inicializar proyecto con Vite + React + TypeScript.
- [ ] Configurar `vite-plugin-pwa` con `manifest.json` (nombre, colores, `display: standalone`, iconos básicos) y soporte offline.
- [ ] Definir estilos globales y tokens de accesibilidad para público +50 (fuentes grandes, contraste alto, botones táctiles mínimos de 52px).

## Fase 2: Lógica de Negocio (Funciones Puras)
- [ ] Crear `src/features/scoring/scoringUtils.ts`:
  - [ ] Implementar `calculateAssistedScore(base: number, doubles: number): number` usando `base * 3 * Math.pow(2, doubles)`.
  - [ ] Implementar `getLeaderAndDifferences(players)`.
  - [ ] Implementar `getBestTwoAlternatives(diffToLeader: number)` que retorne las 2 combinaciones `(base, doubles, score)` más alcanzables que igualen o superen la diferencia.
- [ ] Crear `src/features/game/storage.ts` para guardar, leer y limpiar el estado de la partida en `localStorage`.

## Fase 3: Pantallas y Flujo de Usuario
- [ ] **Pantalla 1: Inicio (`/`)**
  - [ ] Mostrar botón gigante **"Nueva Partida"**.
  - [ ] Mostrar botón gigante **"Continuar Partida"** únicamente si existe una partida guardada en `localStorage` (o mostrarlo deshabilitado/oculto si no hay partida).
  - [ ] Si se toca "Nueva Partida" habiendo una en curso, pedir confirmación clara antes de sobrescribir.
- [ ] **Pantalla 2: Configuración de Jugadores (`/nueva-partida`)**
  - [ ] 4 inputs grandes y claros para ingresar los nombres de los 4 jugadores.
  - [ ] Validación simple (no permitir campos vacíos).
  - [ ] Botón **"Comenzar Juego"**.
- [ ] **Pantalla 3: Tablero Principal y Carga por Mano (`/juego`)**
  - [ ] Indicador claro de la mano actual (**Mano 1 de 4**, etc.) y tabla/tarjetas resumen con el total acumulado de cada jugador.
  - [ ] A partir de la **Mano 1 completada**: mostrar en la tarjeta de cada jugador que no sea puntero:
    - Diferencia exacta contra el líder (ej: `A 144 pts del puntero`).
    - Las **2 alternativas más favorables** (ej: `24 + 1 doble (144)` | `48 sin dobles (144)`).
  - [ ] Selector/Modal grande para cargar el puntaje de la mano actual de cada jugador, con dos pestañas claras:
    - **Ingreso Manual:** teclado numérico directo.
    - **Ingreso Asistido:** botonera de **Dobles** (`x3 / 0`, `1`, `2`, `3`, `4`, `5`, `6`) + selector de **Base** (múltiplos de 2 desde `22` hasta `70`) con vista previa en vivo del puntaje calculado y botón **"Guardar Puntaje"**.
  - [ ] Permitir editar el puntaje de un jugador antes de avanzar de mano.
  - [ ] Al completar la **Mano 4**, mostrar pantalla de **Resultados Finales / Podio** con botón para volver al inicio o iniciar nueva partida.

## Fase 4: Verificación y Deploy
- [ ] Probar en viewport móvil (360px - 430px) que no haya scroll horizontal ni texto chico.
- [ ] Verificar los cálculos contra la planilla base (22/0=66, 22/1=132, 22/5=2112, 26/1=156).
- [ ] Verificar que la app persista los datos al recargar la página y funcione offline.
- [ ] Dejar listo el comando `npm run build` para desplegar en Cloudflare Pages o Netlify.