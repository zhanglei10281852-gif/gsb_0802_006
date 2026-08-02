// Consumer TYPE-CHECK target — imports ONLY via the formal package entry
// (`nexa-ui`), never a deep `nexa-ui/src/...` path. vue-tsc compiles this inside
// the throwaway consumer project to prove the published type surface is usable.
import { defineComponent, h, type App } from "vue";

// 1. Named component imports from the public entry.
import { NButton, NInput, NCard, NBadge, NTable } from "nexa-ui";

// 2. Default export is the installable Vue plugin (usable as app.use).
import NexaUI from "nexa-ui";

// 3. Public types resolve from the entry (no deep import).
import type { Size, Variant, Status, Position, Column } from "nexa-ui";

// 4. Style subpath export is reachable and typed (see css.d.ts shim).
import "nexa-ui/style.css";

// Exercise the exported types so the check fails if the surface changed.
const size: Size = "md";
const variant: Variant = "outline";
const status: Status = "error";
const position: Position = "top-right";
const columns: Column<{ name: string }>[] = [{ key: "name", label: "Name" }];
// Non-generic view of the same config for use through `h()` (generic component
// inference via h() differs from template usage — this is a Vue/h limitation,
// not part of Nexa UI's API).
const tableRows: Record<string, unknown>[] = [{ name: "a" }];
const tableCols: Column[] = columns.map((c) => ({ ...c, key: c.key as string }));

export const Demo = defineComponent({
  setup() {
    return () =>
      h("div", { "data-pos": position }, [
        h(NButton, { variant, size }, () => "ok"),
        h(NInput, { modelValue: "", label: "email" }),
        h(NCard),
        h(NBadge, { value: 3, type: status }),
        h(NTable, { data: tableRows, columns: tableCols }),
      ]);
  },
});

export function install(app: App): void {
  app.use(NexaUI);
}
