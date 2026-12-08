import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import { isTouch } from './core/touch';
import { IN_FRAME, mountLandscapeShell } from './core/landscape';

// 手机上：外层只做强制横屏的壳，游戏在里面的 iframe 里跑（见 core/landscape.ts）
if (isTouch && !IN_FRAME) {
  mountLandscapeShell();
} else {
  const rootElement = document.getElementById('root');
  if (!rootElement) throw new Error('Could not find root element to mount to');

  // 动态加载：手机外层的壳不用把整个游戏也加载一遍
  import('./App').then(({ default: App }) => {
    ReactDOM.createRoot(rootElement).render(
      <React.StrictMode>
        <App />
      </React.StrictMode>
    );
  });
}
