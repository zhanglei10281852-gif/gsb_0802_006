<script setup lang="ts">
import { ref } from "vue";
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
import type { Size, Variant, Status, Position } from "nexa-ui";

const count = ref(0);
const name = ref("");
const modalOpen = ref(false);
const showToast = ref(false);

const size: Size = "md";
const variant: Variant = "solid";
const status: Status = "success";
const toastPosition: Position = "top-right";

const breadcrumbs = [
  { label: "Home", href: "#" },
  { label: "Components" },
];

const tableData = [
  { id: 1, name: "Ada", amount: "¥100" },
  { id: 2, name: "Linus", amount: "¥200" },
];

const tableColumns = [
  { key: "id" as const, label: "ID" },
  { key: "name" as const, label: "Name", sortable: true },
  { key: "amount" as const, label: "Amount" },
];

void size;
void variant;
void status;
void toastPosition;
</script>

<template>
  <main class="page">
    <h1>Nexa UI consumer check</h1>
    <p>Imported via the public entry <code>nexa-ui</code> and installed as a plugin.</p>

    <NCard class="card">
      <template #header>
        <h2>Interactions</h2>
      </template>

      <NBadge :value="count" type="error">
        <NButton variant="outline" @click="count++">Clicks: {{ count }}</NButton>
      </NBadge>

      <NInput
        v-model="name"
        label="Your name"
        placeholder="Type here"
        help-text="Type-only check"
        class="mt"
      />

      <NButton class="mt" @click="modalOpen = true">Open modal</NButton>
      <NButton class="mt" variant="outline" @click="showToast = !showToast">
        Toggle toast
      </NButton>
    </NCard>

    <NCard class="card">
      <template #header><h2>Avatar & Tabs</h2></template>
      <NAvatar name="Ada Lovelace" size="lg" online />
      <NTabs
        :tabs="[
          { key: 'a', label: 'Tab A' },
          { key: 'b', label: 'Tab B' },
        ]"
      >
        <template #default="{ activeKey }">
          <p>Active: {{ activeKey }}</p>
          <NSkeleton :rows="2" />
        </template>
      </NTabs>
      <NBreadcrumb :items="breadcrumbs" />
    </NCard>

    <NCard class="card">
      <template #header><h2>Table</h2></template>
      <NTable :data="tableData" :columns="tableColumns" striped />
    </NCard>

    <NModal v-model="modalOpen" title="Verification" size="sm">
      <p>If this dialog renders with motion, the plugin registration works.</p>
      <template #footer>
        <NButton @click="modalOpen = false">Close</NButton>
      </template>
    </NModal>

    <NToast
      v-if="showToast"
      message="Consumer verification toast"
      type="success"
      :duration="0"
      :show-progress="false"
      @close="showToast = false"
    />
  </main>
</template>

<style>
.page {
  font-family: system-ui, sans-serif;
  max-width: 720px;
  margin: 2rem auto;
  padding: 0 1rem;
}
.card {
  margin: 1rem 0;
}
.mt {
  margin-top: 0.75rem;
}
</style>
