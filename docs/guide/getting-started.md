# 快速开始

## 安装

```bash
npm install nexa-ui
```

## 全局注册

```ts
import { createApp } from "vue";
import { MotionPlugin } from "@vueuse/motion";
import NexaUI from "nexa-ui";
import "nexa-ui/style.css";

const app = createApp(App);
app.use(MotionPlugin);
app.use(NexaUI);
app.mount("#app");
```

> **动画依赖**：NModal 和 NToast 组件使用 `v-motion` 指令实现过渡动画，需要消费者额外安装并注册 `@vueuse/motion`（已列为 peer dependency）。如果不注册，组件仍可渲染，但动画效果不会生效。

## 按需引入

```vue
<script setup>
import { NButton, NInput } from "nexa-ui";
import "nexa-ui/style.css";
</script>

<template>
  <NButton>点击我</NButton>
  <NInput placeholder="请输入" />
</template>
```

## TypeScript 支持

Nexa UI 使用 TypeScript 编写，提供完整的类型定义：

```ts
import type { Size, Variant, Status, Position, Column } from "nexa-ui";
```
