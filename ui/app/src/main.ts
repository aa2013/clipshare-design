import { createApp } from 'vue';
import App from './App.vue';
import { router } from './router';
import { i18n } from './i18n';
import { ripplePlugin } from './plugins/ripple';
import { clipboardPlugin } from './plugins/clipboard';
import { injectIcons } from './assets/icons';

import './assets/styles/tokens.css';
import './assets/styles/base.css';
import './assets/styles/tailwind.css';
import './assets/styles/components.css';
import './assets/styles/brand-colors.css';
import './assets/styles/demo.css';
import './assets/styles/design.css';
import './assets/styles/sidebar.css';

injectIcons();
createApp(App).use(router).use(i18n).use(ripplePlugin).use(clipboardPlugin).mount('#app');
