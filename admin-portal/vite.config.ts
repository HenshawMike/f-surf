import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Share root .env with public VITE_FIREBASE_* and VITE_CLOUDINARY_CLOUD_NAME values only.
  envDir: '..',
  server: {
    port: 5174,
  },
});
