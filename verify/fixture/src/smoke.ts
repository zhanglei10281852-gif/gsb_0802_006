// Consumer TYPE-CHECK target — imports ONLY via the formal package entry
// (`nexa-ui`), never a deep `nexa-ui/src/...` path. vue-tsc compiles this inside
// the throwaway consumer project to prove the published type surface is usable.
//
// It exercises the FULL public surface (all 11 components + all 5 exported
// types) so the release owner's "what the consumer sees" matches docs and the
// built artifact. It only uses props that already exist — it does not change or
// extend any component API.
import { defineComponent, h, ref, type App } from "vue";

// 1. Every named component import from the public entry.
import {
  NButton,
  NInput,
  NCard,
  NAvatar,
  NTabs,
  NBreadcrumb,
  NToast,
  NModal,
  NSkeleton,
  NTable,
  NBadge,
} from "nexa-ui";

// 2. Default export is the installable Vue plugin (usable as app.use).
import NexaUI from "nexa-ui";

// 3. All public types resolve from the entry (no deep import).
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
    const activeTab = ref("one");
    const modalOpen = ref(false);
    return () =>
      h("div", { "data-pos": position }, [
        h(NButton, { variant, size }, () => "ok"),
        h(NInput, { modelValue: "", label: "email", status }),
        h(NCard, null, { default: () => "card" }),
        h(NAvatar, { name: "Nexa", size }),
        h(NTabs, {
          modelValue: activeTab.value,
          tabs: [
            { key: "one", label: "One" },
            { key: "two", label: "Two" },
          ],
        }),
        h(NBreadcrumb, {
          items: [{ label: "Home", href: "#" }, { label: "Here" }],
        }),
        h(NToast, { message: "hi", type: status, position }),
        h(NModal, { modelValue: modalOpen.value, title: "Title", size }),
        h(NSkeleton, { variant: "text", rows: 3 }),
        h(NTable, { data: tableRows, columns: tableCols }),
        h(NBadge, { value: 3, type: status }),
      ]);
  },
});

export function install(app: App): void {
  app.use(NexaUI);
}
