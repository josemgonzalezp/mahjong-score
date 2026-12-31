# Task 03: Récord Histórico Online/Offline (Google Sheets) y Recuadro en Inicio

## Objetivo
Integrar la lectura y actualización del récord histórico contra Google Apps Script (`VITE_RECORD_API_URL`) con soporte offline-first en `localStorage`, cola de reintentos y visualización del récord vigente debajo de los botones de la pantalla principal. Utilizar el (`VITE_RECORD_API_TOKEN`) para ser enviado en el campo "token".

## Tareas

### 1. Capa de Almacenamiento y Sincronización
- [ ] Crear `src/features/scoring/recordsStorage.ts`:
  - [ ] Lectura/escritura tipada de `record_cache_v1` y `record_pending_queue_v1`.
  - [ ] Helpers `enqueuePendingRecord(record)`, `peekPendingRecords()`, `clearPendingRecords()`.
- [ ] Crear `src/features/scoring/recordsApi.ts`:
  - [ ] `fetchHighScore()` con timeout corto para no colgar la UI en redes inestables.
  - [ ] `submitIfNewRecord(input)` enviando `Content-Type: text/plain;charset=utf-8` y `token`.
- [ ] Crear `src/features/scoring/recordsSync.ts`:
  - [ ] `loadRecordWithCache()`: devuelve caché local y dispara revalidación `GET` si `navigator.onLine`.
  - [ ] `flushPendingQueue()`: envía registros encolados al volver `window` `online` o al montar la app; limpia la cola al confirmar respuesta `ok: true`.
  - [ ] `evaluateAndPublishRecord(winner, rivals, totalPoints)`: compara contra el máximo vigente; si supera, publica o encola.

### 2. Pantalla Principal (`/`)
- [ ] Mantener **Continuar Partida** (condicional) y **Nueva Partida** arriba con áreas táctiles `>= 52px`.
- [ ] Agregar debajo el componente `HighScoreCard` (recuadro de récord vigente):
  - [ ] Mostrar **Jugador**, **Rivales**, **Fecha** y **Puntos** con tipografía legible para público +50.
  - [ ] Mostrar indicador discreto de estado (`Actualizado`, `Modo offline`, `Pendiente de sync`).
  - [ ] Incluir botón manual *"Reintentar sync"* solo si hay elementos en `record_pending_queue_v1`.

### 3. Cierre de Partida (Mano 4)
- [ ] Al finalizar la 4ta mano, ejecutar `evaluateAndPublishRecord(...)`.
- [ ] Mostrar banner **"¡Nuevo Récord Histórico!"** si se superó el máximo (indicando si quedó sincronizado o guardado offline para subir).

### 4. Pruebas y Verificación
- [ ] Simular carga con red apagada: verificar que `HighScoreCard` muestre el caché sin errores.
- [ ] Simular nuevo récord sin red: verificar que quede en `record_pending_queue_v1` y el badge marque *Pendiente de envío*.
- [ ] Reactivar red: verificar drenado automático de la cola y actualización en la hoja `Records`.
- [ ] Verificar que un puntaje menor o igual al récord no dispare escritura innecesaria.