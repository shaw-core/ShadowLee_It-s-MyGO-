import { existsSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// GitHub Pages 部署在 /ShadowLee_It-s-MyGO-/ 子路径下；
// 本地测试版（BUILD_TARGET=standalone）用相对路径，任何地方都能直接打开。
// 只在自己电脑上用的角色模型（没有公开授权，不进仓库）：文件在才去加载，不在就直接用自制替身
const localModels = ['kaoru', 'lds', 'rinco', 'nanting', 'ling'].filter(n => existsSync(new URL(`./public/interlude/${n}.glb`, import.meta.url)));

/** 用到才下载的代码下载失败时自动重试：把 import('…') 包成 __again(() => import('…'))，__again 在 index.tsx */
const retryImports: Plugin = {
  name: 'retry-imports', apply: 'build',
  transform(code, id) { if (/node_modules/.test(id) || !/\.tsx?$/.test(id) || !/\bimport\(/.test(code)) return; return { code: code.replace(/\bimport\((["'][^"']+["'])\)/g, '__again(() => import($1))'), map: null }; },
};

export default defineConfig({
  define: { __LOCAL_MODELS__: JSON.stringify(localModels) },
  plugins: [react(), tailwindcss(), retryImports],
  base: process.env.BUILD_TARGET === 'standalone' ? './' : '/ShadowLee_It-s-MyGO-/',
  build: { chunkSizeWarningLimit: 2000 },
});
