import { createApp } from 'vue';
import { createRouter, createWebHistory } from 'vue-router';
import App from './App.vue';
import { routes } from './routes.js'
import { store } from './store/store'
import vuetify from './plugins/vuetify';

const router = createRouter({
  history: createWebHistory(),
  routes
})

const app = createApp(App);

app.use(router);
app.use(store);
app.use(vuetify);

app.mount('#app');
