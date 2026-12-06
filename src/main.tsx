import React from 'react';
import ReactDOM from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import './index.css';

// Service worker com prompt de atualização (sem perder dados)
const updateSW = registerSW({
  onNeedRefresh() {
    window.dispatchEvent(new CustomEvent('pwa-update-found'));
  },
  onOfflineReady() {
    console.info('[pwa] app pronto para uso offline');
  },
});

window.addEventListener('pwa-skip-waiting', () => {
  void updateSW(true);
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
