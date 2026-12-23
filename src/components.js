import { defineCustomElement } from 'vue'
import router from './router'
import App from './App.vue'

import Hello from './components/hello/Hello.vue'

customElements.define(
  'x-app',
  defineCustomElement(App, {
    configureApp: app => {
      app.use(router)
    },
  }),
)

customElements.define('x-hello', defineCustomElement(Hello))
