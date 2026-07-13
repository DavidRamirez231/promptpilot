import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// base './' keeps asset paths relative so the same build works locally
// and on GitHub Pages project sites (/promptpilot/)
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
});
