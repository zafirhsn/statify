import { createApp } from 'vue';
import { createRouter, createWebHistory } from 'vue-router';
import App from './App.vue';
import { routes } from './routes.js'
import { store } from './store/store'
import vuetify from './plugins/vuetify';
import Bugsnag from '@bugsnag/js';
import BugsnagPluginVue from '@bugsnag/plugin-vue';

const router = createRouter({
  history: createWebHistory(),
  routes
})

const app = createApp(App);

// Bugsnag throws without an API key, so only start it where one is set
// (Netlify), letting the app run locally without it.
const bugsnagApiKey = import.meta.env.VUE_APP_BUGSNAG_API_KEY;
if (bugsnagApiKey) {
  Bugsnag.start({
    apiKey: bugsnagApiKey,
    plugins: [new BugsnagPluginVue()]
  })
  window.Bugsnag = Bugsnag;
  app.use(Bugsnag.getPlugin('vue'));
}

app.use(router);
app.use(store);
app.use(vuetify);

app.mount('#app');
