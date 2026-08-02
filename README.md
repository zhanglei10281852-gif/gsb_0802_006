# Nexa UI

现代化 Vue 3 组件库，采用原子设计理念，注重设计系统、开发者体验和可访问性。

## 环境要求

| 工具 | 版本要求 | 说明 |
| --- | --- | --- |
| Node.js | `>= 20.0.0`（推荐 20 LTS 或 22 LTS） | 不依赖 Docker，全部本地完成 |
| npm | `>= 10`（随 Node 20+ 自带） | 使用仓库内 `package-lock.json` 锁定依赖 |

确认本地版本：

```powershell
node --version   # 应输出 v20.x.x 或更高
npm --version
```

> Windows 环境使用 PowerShell。若执行策略阻止 `npm.ps1`，请改用 `npm.cmd`，
> 或在当前会话执行 `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass`。

## 快速开始（干净目录复现）

```powershell
# 1. 安装依赖（严格按 lockfile 安装，保证可复现）
npm ci

# 2. 类型检查
npm run typecheck

# 3. 运行单元测试
npm run test

# 4. 启动组件预览（http://localhost:3000）
npm run dev
```

## 脚本命令

所有命令均在仓库根目录执行，且已在 `package.json` 中固定：

| 命令 | 作用 | 产物 / 地址 |
| --- | --- | --- |
| `npm run dev` | 启动组件预览开发服务器（Vite，HMR） | http://localhost:3000 |
| `npm run build` | 类型检查 + 构建演示应用 | `dist-app/` |
| `npm run build:lib` | 类型检查 + 构建组件库产物 | `dist/`（ESM / UMD / d.ts / style.css） |
| `npm run preview` | 本地预览演示应用构建产物 | http://localhost:4173 |
| `npm run typecheck` | 使用 `vue-tsc` 做全量类型检查 | 无产物，非零退出码即失败 |
| `npm run test` | 一次性运行全部单元测试（Vitest + Testing Library） | 终端报告 |
| `npm run test:watch` | 监听模式运行测试 | — |
| `npm run test:coverage` | 运行测试并生成覆盖率报告 | `coverage/` |
| `npm run docs:dev` | 启动文档站点开发服务器（VitePress） | http://localhost:3001 |
| `npm run docs:build` | 构建文档静态站点 | `docs/.vitepress/dist/` |
| `npm run docs:preview` | 预览文档构建产物 | http://localhost:3001 |

### 推荐的提交流程

```powershell
npm run typecheck   # 类型必须通过
npm run test        # 112 个用例必须全绿
npm run build:lib   # 组件库产物必须能生成
npm run docs:build  # 文档必须能构建
```

## 技术栈与锁定版本

核心依赖（详见 `package.json`，精确版本以 `package-lock.json` 为准）：

- Vue `~3.4.26` + Composition API + TypeScript `~5.3.3`
- Vite `^5.2.10` 构建工具
- UnoCSS `^0.59.4` 原子化 CSS（含 `@iconify-json/mdi`、`@iconify-json/carbon` 图标集）
- `@vueuse/motion` 动画指令
- VitePress `^1.1.4` 文档系统
- Vitest `^1.5.0` + `@testing-library/vue` + jsdom 测试框架
- `vue-tsc` 类型检查，`vite-plugin-dts` 生成 `.d.ts`

## 工程结构

```
.
├── index.html              # 组件预览入口（npm run dev）
├── vite.config.ts          # 演示应用 / dev server 配置
├── vite.lib.config.ts      # 组件库构建配置（library mode）
├── vitest.config.ts        # 单元测试配置
├── uno.config.ts           # UnoCSS 主题、颜色、图标、自定义工具类
├── tsconfig.json           # TypeScript 配置（含 @/* 路径别名）
├── src/
│   ├── index.ts            # 组件库公共入口（具名导出 + install 插件）
│   ├── lib-entry.ts        # 库构建入口（注入 UnoCSS 样式）
│   ├── main.ts / App.vue   # 演示应用入口
│   ├── components/         # 11 个组件，每个含 .vue / index.ts / .test.ts
│   ├── composables/        # useId 等组合式函数
│   ├── styles/             # 设计令牌（CSS 变量）与 reset
│   ├── types/              # 公共类型（Size / Variant / Status 等）
│   └── utils/              # cn 等工具函数
└── docs/                   # VitePress 文档
    ├── .vitepress/config.ts
    ├── .vitepress/theme/index.ts
    ├── guide/
    └── components/
```

## 组件库产物说明

执行 `npm run build:lib` 后，`dist/` 目录包含：

- `nexa-ui.js` —— ESM 产物
- `nexa-ui.umd.cjs` —— UMD 产物（全局变量名 `NexaUI`）
- `style.css` —— 全量样式（含 UnoCSS 原子类与设计令牌）
- `index.d.ts` 及 `components/**/*.d.ts` —— TypeScript 类型声明

`package.json` 的 `exports` 字段已配置：

```ts
import NexaUI, { NButton, NInput } from "nexa-ui";
import "nexa-ui/style.css";
```

Vue 与 `@vueuse/motion` 作为 peer / external，不会被打进产物。

## 失败排查

### `npm ci` 失败 / 依赖版本不一致

- 删除 `node_modules` 后重跑 `npm ci`（不要用 `npm install`，它可能改写 lockfile）。
- 确认 Node 版本 `>= 20`：`node --version`。
- PowerShell 下若提示 `npm.ps1` 无法加载，改用 `npm.cmd ci`。

### `npm run typecheck` 报错

- 错误来自 `vue-tsc`，输出会标注文件与行号。配置见 `tsconfig.json`，路径别名 `@/*` 指向 `src/*`。
- 若是 `.vue` 文件类型报错，确认使用 `<script setup lang="ts">` 且 props 有完整类型。

### 测试失败

- 单测位于各组件目录下的 `*.test.ts`，运行配置见 `vitest.config.ts`（jsdom 环境 + `src/test-setup.ts`）。
- 用 `npm run test -- <组件名>` 只跑某个组件，例如 `npm run test -- NButton`。
- 控制台出现 `[Vue warn]: Failed to resolve directive: motion` 说明测试 setup 未加载，检查 `vitest.config.ts` 的 `setupFiles`。
- `Not implemented: navigation (except hash changes)` 是 jsdom 对 `<a href="#">` 的已知提示，非测试失败。

### 组件库构建异常

- 库构建使用 `vite.lib.config.ts`，独立于演示应用配置。
- 若报类型声明相关错误（`TS4082` 等），通常是组件内 `interface` 未导出却被 props 引用；将其 `export` 即可。
- UnoCSS 图标缺失会在构建时提示 `failed to load icon`；在 `uno.config.ts` 的 `safelist` 或对应 `@iconify-json/*` 依赖中补齐图标集。

### 文档构建失败

- 文档使用 VitePress，配置在 `docs/.vitepress/config.ts`，主题入口为 `docs/.vitepress/theme/index.ts`（必须存在，否则报 `Could not load .../theme/index`）。
- 文档端口固定为 `3001`，组件预览端口固定为 `3000`，可同时启动。

## 组件清单

基础组件：Button、Input、Card、Avatar
导航组件：Tabs、Breadcrumb
反馈组件：Toast、Modal、Skeleton
数据展示：Table、Badge

组件名称、具名导出（`NButton` 等）和文档示例用法均保持不变，本次仅恢复工程工具链。

## 许可

MIT
