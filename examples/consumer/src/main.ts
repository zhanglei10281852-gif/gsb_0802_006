import { createApp } from "vue";
import NexaUI from "nexa-ui";
import "nexa-ui/style.css";
import App from "./App.vue";

const app = createApp(App);
app.use(NexaUI);
app.mount("#app");
