import { useInstallPrompt } from './useInstallPrompt';

export function InstallBanner() {
  const { canShowBanner, isIosSafari, promptInstall, dismissBanner } =
    useInstallPrompt();

  if (!canShowBanner) {
    return null;
  }

  return (
    <aside
      className="install-banner"
      role="region"
      aria-label="Instalar aplicación"
    >
      <div className="install-banner-inner">
        <p className="install-banner-text">
          {isIosSafari
            ? "Tocá Compartir y elegí 'Agregar a inicio' para usarla sin navegador."
            : 'Instalá Anotador de Mahjong en tu dispositivo para abrirlo directo y usarlo sin conexión.'}
        </p>

        <div className="install-banner-actions">
          {!isIosSafari && (
            <button
              type="button"
              className="btn btn-primary install-banner-btn"
              onClick={() => void promptInstall()}
            >
              Instalar
            </button>
          )}
          <button
            type="button"
            className="btn btn-outline install-banner-btn"
            onClick={dismissBanner}
          >
            Ahora no
          </button>
        </div>
      </div>
    </aside>
  );
}
