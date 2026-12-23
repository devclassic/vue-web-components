import { defineCustomElement } from 'vue'
import router from './router'
import App from './App.vue'

import Hello from './components/hello/Hello.vue'

const XApp = defineCustomElement(App, {
  configureApp: app => {
    app.use(router)
  },
})
customElements.define('x-app', XApp)

const XHello = defineCustomElement(Hello)
customElements.define('x-hello', XHello)
