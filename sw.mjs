import { installServiceWorkerHandlers } from "./src/browser/service-worker-handler.mjs";
const scopePath = new URL("./", import.meta.url).pathname;
installServiceWorkerHandlers(self,{scopePath});
