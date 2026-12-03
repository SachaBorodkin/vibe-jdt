import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  // L'intégration Supabase de Vercel fournit VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY.
  // RAPPORT_* reste accepté pour un fichier .env local sans préfixe VITE_.
  envPrefix: ['VITE_', 'RAPPORT_'],
})
