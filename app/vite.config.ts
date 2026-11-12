import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import tailwindcss from '@tailwindcss/vite';

// base './'：vite build 产物可 file:// 直开（hash 路由不依赖服务器）
export default defineConfig({
  base: './',
  plugins: [vue(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    // host: true 监听 0.0.0.0，局域网其他机器可通过本机 IP 访问
    host: true,
    port: 5173,
    strictPort: true,
  },
});
