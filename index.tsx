import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import { again } from './core/net';

// 用到才下载的代码（vite.config.ts 会把每个 import() 包成 __again(…)）：没下来先原地再试两次。
// 还是不行，多半是网站刚更新、旧页面找不到老文件：自动刷新一次拿新版。五分钟内只刷一次，避免断网时反复刷
(globalThis as any).__again = <T,>(f: () => Promise<T>) => again(f, 3).catch(e => {
  const k = 'shadowlee.reload', last = Number(sessionStorage.getItem(k) || 0);
  if (Date.now() - last < 300000 || !navigator.onLine) throw e;
  sessionStorage.setItem(k, String(Date.now())); location.reload(); return new Promise<T>(() => {});
});

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Could not find root element to mount to');

ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
