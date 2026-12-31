# Task 04: Banner de Instalación PWA y Detección de Acceso Directo

## Objetivo
Detectar si la aplicación se está ejecutando en modo instalado (`standalone`) y, en caso contrario, mostrar un banner superior claro y accesible (público +50) que invite a crear el acceso directo en el dispositivo, adaptando la acción para Android/Chrome/Edge (`beforeinstallprompt`) y para iOS/Safari (guía manual).

## Tareas

### 1. Hook de Detección e Instalación
- [ ] Crear `src/features/pwa/useInstallPrompt.ts`:
  - [ ] Detectar modo instalado usando `window.matchMedia('(display-mode: standalone)').matches` y `navigator.standalone === true` (iOS).
  - [ ] Detectar si es iOS Safari para mostrar instrucciones manuales en lugar de botón nativo.
  - [ ] Capturar el evento `beforeinstallprompt`, hacer `e.preventDefault()` y guardarlo en estado para dispararlo recién al tocar el botón **"Instalar"**.
  - [ ] Escuchar `appinstalled` y cambios en `matchMedia('(display-mode: standalone)')` para ocultar el banner inmediatamente al instalarse.
  - [ ] Persistir el cierre manual en `localStorage` (`pwa_install_dismissed_at_v1`) con un cooldown de 7 días para no resultar invasivo.

### 2. Componente Visual (Alert Superior)
- [ ] Crear `src/features/pwa/InstallBanner.tsx`:
  - [ ] Ubicarlo en la parte superior del layout (`position: sticky; top: 0; z-index: 50`) para que empuje el contenido y no tape los botones de juego.
  - [ ] Mantener criterios de accesibilidad +50: tipografía mínima `18px`, alto contraste, y botones **"Instalar"** / **"Ahora no"** con altura mínima de `52px`.
  - [ ] En **Android/Chrome/Edge**: texto directo + botón **"Instalar"** que invoque `prompt()`.
  - [ ] En **iOS/Safari**: ocultar el botón nativo y mostrar instrucción breve: *"Tocá Compartir y elegí 'Agregar a inicio' para usarla sin navegador."*
  - [ ] No renderizar nada si la app ya está instalada o está dentro del período de cooldown.

### 3. Integración y Requisitos PWA
- [ ] Montar `<InstallBanner />` en el layout principal (`App.tsx`) para que esté disponible en la pantalla de inicio sin interferir con el flujo de carga de manos.
- [ ] Verificar en `vite.config.ts` / `manifest.webmanifest` que estén configurados:
  - [ ] `display: "standalone"` y `start_url: "/"`.
  - [ ] Íconos `192x192` y `512x512` (y `<link rel="apple-touch-icon">` en `index.html` para iPhone/iPad).

### 4. Pruebas y Verificación
- [ ] Probar en **Chrome/Edge (Android o escritorio)** sobre HTTPS (Cloudflare Pages / Netlify): confirmar que aparezca el banner, dispare el diálogo de instalación al tocar **"Instalar"** y desaparezca al instalarse.
- [ ] Probar en **iOS Safari**: confirmar que muestre la guía manual *"Agregar a inicio"* y que, al abrir desde el ícono creado, el banner no vuelva a aparecer.
- [ ] Probar el botón **"Ahora no"**: verificar que se guarde `pwa_install_dismissed_at_v1` en `localStorage` y no reaparezca al recargar la página.
- [ ] Verificar que en viewport móvil (`360px - 430px`) el banner no genere scroll horizontal ni corte los botones.