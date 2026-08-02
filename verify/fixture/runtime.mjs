// Consumer RUNTIME target — actually executed by Node against the installed
// package to prove entry import + plugin install + component render work at run
// time (not just at type level). Pure Node, SSR render, no DOM/bundler.
import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";

import { NButton, NInput, NCard, NBadge, NTable } from "nexa-ui";
import NexaUI from "nexa-ui";

const columns = [{ key: "name", label: "Name" }];

const app = createSSRApp({
  render() {
    return h("div", [
      h(NButton, { variant: "outline", size: "md" }, () => "ok"),
      h(NInput, { modelValue: "", label: "email" }),
      h(NCard),
      h(NBadge, { value: 3, type: "error" }),
      h(NTable, { data: [{ name: "a" }], columns }),
    ]);
  },
});
app.use(NexaUI);

const html = await renderToString(app);
if (!html.includes("ok")) {
  throw new Error("NButton slot content missing from rendered output");
}
if (!/n-?input|email|<input/i.test(html) && !html.includes("email")) {
  throw new Error("NInput not rendered");
}
console.log("[consumer] entry import OK · plugin install OK · SSR render OK");
