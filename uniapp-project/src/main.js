import App from './App'

// #ifndef VUE3
import Vue from 'vue'
Vue.config.productionTip = false
App.mpType = 'app'

const app = new Vue({
  ...App
})
app.$mount()
// #endif

// #ifdef VUE3
import { createSSRApp } from 'vue'
export function createApp() {
  const app = createSSRApp(App)
  return {
    app
  }
}

// Client-side mounting for non-SSR dev mode
if (typeof window !== 'undefined') {
  const { app: clientApp } = createApp()
  clientApp.mount('#app')
}
// #endif
