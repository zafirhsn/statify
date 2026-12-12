import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vuetify from 'vite-plugin-vuetify'

export default defineConfig({
  plugins: [
    vue(),
    vuetify({ autoImport: true }),
  ],
  // Keep the VUE_APP_* names from the Vue CLI setup so the env vars set in
  // Netlify don't need renaming. They're read with import.meta.env.
  envPrefix: 'VUE_APP_',
  build: {
    sourcemap: true,
  },
})
