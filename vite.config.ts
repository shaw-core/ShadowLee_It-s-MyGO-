import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';

// GitHub Pages 部署在 /ShadowLee_It-s-MyGO-/ 子路径下；
// 本地测试版（BUILD_TARGET=standalone）用相对路径，任何地方都能直接打开。
// B 站 Toy 版（BUILD_TARGET=toy，用 npm run build:toy）：相对路径、不带 10 首 8bit 翻奏、字体打包在本地。
const target = process.env.BUILD_TARGET;
const isToy = target === 'toy';

/** Toy 页面里访问不到 Google Fonts：去掉外链，换成 toy/fonts.css（由 scripts/build-toy.mjs 复制进产物） */
const toyFonts = (): Plugin => ({
  name: 'toy-local-fonts',
  transformIndexHtml(html) {
    return html
      .replace(/\s*<link[^>]+fonts\.(googleapis|gstatic)\.com[^>]*>/g, '')
      .replace('</head>', '    <link rel="stylesheet" href="./fonts.css" />\n  </head>');
  },
});

export default defineConfig({
  plugins: [react(), tailwindcss(), ...(isToy ? [toyFonts()] : [])],
  base: target === 'standalone' || isToy ? './' : '/ShadowLee_It-s-MyGO-/',
  resolve: {
    alias: isToy ? [{ find: /^\.\/music\.bgm$/, replacement: fileURLToPath(new URL('./music.bgm.toy.ts', import.meta.url)) }] : [],
  },
  // Toy 包在主菜单左下角显示打包时间，方便确认 Toy 上跑的是哪一版
  define: { __TOY_BUILD__: JSON.stringify(isToy ? new Date(Date.now() + 8 * 3600e3).toISOString().slice(5, 16).replace('T', ' ') : '') },
  build: { chunkSizeWarningLimit: 2000, ...(isToy ? { outDir: 'dist-toy', emptyOutDir: true } : {}) },
});
