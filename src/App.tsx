import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { GamePage } from './features/game/GamePage';
import { HomePage } from './features/home/HomePage';
import { InstallBanner } from './features/pwa/InstallBanner';
import { flushPendingQueue } from './features/scoring/recordsSync';
import { SetupPage } from './features/setup/SetupPage';

export function App() {
  useEffect(() => {
    void flushPendingQueue();

    const handleOnline = () => {
      void flushPendingQueue();
    };

    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  return (
    <BrowserRouter>
      <InstallBanner />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/nueva-partida" element={<SetupPage />} />
        <Route path="/juego" element={<GamePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
