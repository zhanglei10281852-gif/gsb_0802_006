export type Size = "xs" | "sm" | "md" | "lg" | "xl";
export type Variant = "solid" | "outline" | "ghost" | "text";
export type Status = "success" | "warning" | "error" | "info";
export type Position =
  | "top-left"
  | "top-right"
  | "bottom-left"
  | "bottom-right";

// Column config for NTable. Exported so it ships in the library's public types
// (consumers use `import type { Column } from "nexa-ui"`) and so the generated
// .d.ts for NTable does not reference a private name.
export interface Column<T = Record<string, unknown>> {
  key: keyof T;
  label: string;
  sortable?: boolean;
  filterable?: boolean;
  resizable?: boolean;
  width?: string;
}
