import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';

// 网站更新后，还开着的旧页面会找不到老文件（点了没反应）：自动刷新一次拿新版。五分钟内只刷一次，避免断网时反复刷
addEventListener('vite:preloadError', e => {
  const k = 'shadowlee.reload', last = Number(sessionStorage.getItem(k) || 0);
  if (Date.now() - last < 300000 || !navigator.onLine) return;
  e.preventDefault(); sessionStorage.setItem(k, String(Date.now())); location.reload();
});

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Could not find root element to mount to');

ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
