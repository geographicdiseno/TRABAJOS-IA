import { createApp } from 'vue';
import { createPinia } from 'pinia';

import 'bootstrap/dist/css/bootstrap.min.css';
import '@fortawesome/fontawesome-free/css/all.min.css';
import './styles/tokens.css';
import './styles/theme-bootstrap.css';
import './styles/documents.css';

import App from './App.vue';

const app = createApp(App);
app.use(createPinia());
app.mount('#app');
