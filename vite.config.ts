import { existsSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// GitHub Pages 部署在 /ShadowLee_It-s-MyGO-/ 子路径下；
// 本地测试版（BUILD_TARGET=standalone）用相对路径，任何地方都能直接打开。
// 只在自己电脑上用的角色模型（没有公开授权，不进仓库）：文件在才去加载，不在就直接用自制替身
const localModels = ['kaoru', 'lds', 'rinco', 'nanting', 'ling'].filter(n => existsSync(new URL(`./public/interlude/${n}.glb`, import.meta.url)));

export default defineConfig({
  define: { __LOCAL_MODELS__: JSON.stringify(localModels) },
  plugins: [react(), tailwindcss()],
  base: process.env.BUILD_TARGET === 'standalone' ? './' : '/ShadowLee_It-s-MyGO-/',
  build: { chunkSizeWarningLimit: 2000 },
});
