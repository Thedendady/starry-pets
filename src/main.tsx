import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import './index.css';
import App from './App.tsx';

/** PWA 서비스 워커 자동 업데이트 감지 (60초 주기 + 포그라운드 복귀 즉시 체크 + 교체 시 1회 자동 새로고침) */
const SW_UPDATE_INTERVAL_MS = 60 * 1000;

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  let hadController = Boolean(navigator.serviceWorker.controller);
  let isRefreshing = false;

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // 최초 서비스 워커 설치 시 불필요한 새로고침을 피하고, 기존 버전 교체 시에만 1회 새로고침
    if (!hadController) {
      hadController = true;
      return;
    }
    if (isRefreshing) return;
    isRefreshing = true;
    window.location.reload();
  });

  registerSW({
    immediate: true,
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;

      const checkForUpdate = () => {
        if (navigator.onLine === false) return;
        void registration.update().catch(() => {});
      };

      checkForUpdate();
      window.setInterval(checkForUpdate, SW_UPDATE_INTERVAL_MS);

      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          checkForUpdate();
        }
      });
    },
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
