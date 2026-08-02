# Nexa UI

现代化 Vue 3 组件库，采用原子设计理念。本仓库是一个**可复现的本地工程**：在干净目录里用 Node.js 20+ 与 npm 即可完成开发预览、测试、类型检查、组件库构建和文档构建，无需 Docker 或远程构建服务。

> 贡献者与发布负责人请先读 [CONTRIBUTING.md](CONTRIBUTING.md)——一份可执行的交接说明，覆盖日常开发、质量检查、发布前验证与「本题不实际发布」的边界。

## 环境要求

| 工具    | 版本         | 说明                                   |
| ------- | ------------ | -------------------------------------- |
| Node.js | `>=20.0.0`   | 建议 20 LTS 或更高（已在 20/22 验证）  |
| npm     | `>=10.0.0`   | 随 Node 20+ 附带                       |

`package.json` 的 `engines` 字段已声明上述版本；依赖版本已在 `package.json` 中锁定，并由 `package-lock.json` 固定。

首次进入仓库：

```bash
node -v        # 确认 >= 20
npm ci         # 干净安装，严格按 package-lock.json 还原依赖（推荐）
# 或 npm install（无 lock 变更时结果一致）
```

> 用 `npm ci` 而非 `npm install` 可保证新同事在干净目录还原出**完全相同**的依赖树。

## 固定命令

| 命令                 | 作用                          | 产物 / 地址                     |
| -------------------- | ----------------------------- | ------------------------------- |
| `npm run dev`        | 启动组件预览（Vite）          | http://localhost:3000           |
| `npm run docs:dev`   | 启动文档站点（VitePress）     | http://localhost:5173           |
| `npm test`           | 运行测试（Vitest，单次）      | 控制台报告                      |
| `npm run test:watch` | 监听模式运行测试              | —                               |
| `npm run typecheck`  | 类型检查（vue-tsc，不产出）   | 仅报错，无文件                  |
| `npm run build`      | 构建组件库（ES/UMD + 类型）   | `dist/`                         |
| `npm run verify:pack` | 本地消费者验证（打包→安装→类型→运行）| 临时目录，自动清理        |
| `npm run gate`       | **质量门禁**：锁定依赖起，串行全量检查 | 无（失败即阻断）           |
| `npm run gate:no-install` | 同上但跳过重装，仅本地快速复跑 | 无                          |
| `npm run docs:build` | 构建文档站点                  | `docs/.vitepress/dist/`         |
| `npm run docs:preview` | 预览已构建的文档            | 本地静态服务                    |
| `npm run preview`    | 预览组件预览的生产构建        | 本地静态服务                    |

组件名称、库入口（`src/index.ts`）和文档示例（`import { NButton } from "nexa-ui"`）的用法保持不变；本工程只恢复工具链，未改写组件库。

### 构建产物（`npm run build`）

| 文件                   | 用途                              |
| ---------------------- | --------------------------------- |
| `dist/nexa-ui.js`      | ES module 入口（`module`/`import`）|
| `dist/nexa-ui.umd.cjs` | UMD/CommonJS 入口（`require`）     |
| `dist/nexa-ui.css`     | 组件样式（含 UnoCSS 生成的工具类）|
| `dist/index.d.ts`      | 类型定义（`types`）               |

`vue` 与 `@vueuse/motion` 作为外部依赖不打入产物，由使用方提供。

## 质量门禁（`npm run gate`）

**动机**：曾发生一次依赖缓存事故——一个从未真正跑过文档构建与消费者验证的改动，因缓存显示为「绿」。门禁把前几轮形成的检查固化为**一条串行链路**，从锁定依赖开始，任一阶段失败即阻断后续：

| 顺序 | 阶段            | 命令                  | 阻断的失败       |
| ---- | --------------- | --------------------- | ---------------- |
| 1    | 锁定依赖        | `npm ci`              | 依赖不可复现     |
| 2    | 类型            | `npm run typecheck`   | 类型错误         |
| 3    | 组件测试        | `npm run test`        | 单测失败         |
| 4    | 组件构建        | `npm run build`       | 库构建失败       |
| 5    | 文档构建        | `npm run docs:build`  | 文档构建失败     |
| 6    | 打包后消费      | `npm run verify:pack` | 安装/类型/运行/边界 |

跑完后还会断言**没有构建产物混入源码**（`dist/`、`dist-preview/`、`docs/.vitepress/dist/`、`*.tgz` 必须仍被 `.gitignore` 忽略）。

- **唯一入口，CI 与本地同源**：CI（[.github/workflows/ci.yml](.github/workflows/ci.yml)）只调用 `npm run gate`，不另写一套检查，避免 CI 与本地各跑一套而漂移。
- **不用发布凭据、不依赖外部托管构建**：门禁只做校验，从不发布；CI 用 `permissions: contents: read`、无 npm token、无外部构建服务。
- **不缓存依赖**：CI 的 `setup-node` 刻意不开启依赖缓存，每次 `npm ci` 从锁文件全新安装，正是为了杜绝「缓存假绿」。
- **Windows 优先**：CI 运行于 `windows-latest`，与贡献者本机一致。

**贡献者在 Windows 上先复现同一问题**：

```bash
npm run gate              # 从 npm ci 开始，完整复现 CI 的门禁
npm run gate:no-install   # 依赖已就绪时的快速复跑（跳过重装）
```

门禁失败时会打印失败**阶段名**与可直接粘贴复现该阶段的命令（如 `npm.cmd run docs:build`），无需通读全部日志即可定位。编排脚本见 [scripts/gate.mjs](scripts/gate.mjs)。

## 发布边界（公开 API）

接入方只能通过**正式入口**消费本包，不能引用 `src/` 下的私有路径：

- **入口**：`import { NButton, ... } from "nexa-ui"`（具名组件与类型）
- **插件安装**：`import NexaUI from "nexa-ui"; app.use(NexaUI)`（默认导出）
- **样式**：`import "nexa-ui/style.css"`
- **类型**：`import type { Size, Variant, Status, Position, Column } from "nexa-ui"`

边界由三层收紧，互为保险：

1. `package.json > exports` 只暴露 `.`、`./style.css`、`./package.json`。Node 的 exports 封装会**拒绝** `nexa-ui/src/...` 这类深路径导入。
2. `package.json > files` 只允许打包 `dist/` 下的 4 个产物；`src/`、`docs/`、`index.html`、预览页面不会进入发布物。
3. 库构建关闭 `publicDir`，预览用的 `public/vite.svg` 不会被拷进 `dist/`。

`npm pack --dry-run` 应始终只列出：`package.json`、`README.md`、`dist/nexa-ui.js`、`dist/nexa-ui.umd.cjs`、`dist/nexa-ui.css`、`dist/index.d.ts`。

## 本地消费者验证（`npm run verify:pack`）

一条**完全本地**、不发布到 npm 的验证链路，用真实打包产物证明「装得上、类型对、能用」，并确保**文档、组件产物、样式入口、打包后消费者**看到的是同一组公开能力：

1. `npm run build` 构建库并 `npm pack` 出真实 tarball；
2. 断言 tarball **只含**上述公开产物（`src/`/`docs/`/预览资源泄漏即失败）；
3. **四方一致性核对**（对照唯一事实源 [verify/public-api.json](verify/public-api.json)）：产物类型声明 `dist/index.d.ts` 导出每个组件与类型、样式入口 `dist/nexa-ui.css` 存在且非空、文档为每个组件提供页面 + 侧边栏链接、消费者样例引用全部组件与类型——任一处不一致即失败；
4. 在系统临时目录建一个一次性消费者工程，用 `file:` 安装该 tarball（依赖版本沿用根 `package.json` 固定的 `vue`/`typescript`/`vue-tsc`/`@vueuse/motion`）；
5. 用 `vue-tsc` 对消费者做类型检查：正向验证入口具名导入、默认插件、全部类型可用；反向用 [deep-import.negative.ts](verify/fixture/deep-import.negative.ts) 断言 `nexa-ui/src/...` 深路径**无法解析**；
6. 用 Node 实际执行 [runtime.mjs](verify/fixture/runtime.mjs)：`app.use(NexaUI)` 后 SSR 渲染**全部 11 个组件**，校验产物在运行期可用；
7. 结束后自动清理临时工程与 tarball。

固定验证资产在 [verify/](verify/) 目录：`run.mjs`（编排）、`public-api.json`（公开能力面事实源）与 `fixture/`（消费者样例）。整条链路不修改任何组件 API。

## 技术栈与关键版本

依赖版本均在 `package.json` 中固定（不使用 `^`/`~` 浮动，`peerDependencies` 除外）：

- Vue `3.4.38` + Composition API + TypeScript `5.4.5`
- Vite `5.4.11` + `@vitejs/plugin-vue` `5.1.4`（预览与库构建）
- `vite-plugin-dts` `4.2.4`（生成 `.d.ts`）
- UnoCSS `0.62.4`（原子化 CSS，配 `@iconify-json/mdi`、`@iconify-json/carbon` 图标）
- `@vueuse/motion` `2.2.6`（Modal/Toast 动画）
- VitePress `1.4.1`（文档）
- Vitest `2.1.4` + `@testing-library/vue` `8.1.0` + jsdom `24.1.3`（测试）
- `vue-tsc` `2.1.10`（类型检查）

## 工程配置一览

| 文件                    | 职责                                                             |
| ----------------------- | ---------------------------------------------------------------- |
| `vite.config.ts`        | 预览开发服务 + 组件库构建（`@` 别名、库入口、外部依赖）          |
| `uno.config.ts`         | UnoCSS：颜色令牌、`nexa-transition`/`nexa-focus-ring` 快捷类、图标 |
| `tsconfig.json`         | 类型检查配置（`@/*` 别名、严格模式）                            |
| `vitest.config.ts`      | 测试配置（jsdom 环境、`@` 别名）                                |
| `vitest.setup.ts`       | 全局注册 `v-motion` 指令，避免测试告警                          |
| `env.d.ts`              | `*.vue`、`virtual:uno.css` 等类型声明                           |
| `index.html`            | 组件预览入口                                                    |
| `docs/.vitepress/config.ts` | 文档站点配置                                                |
| `verify/run.mjs`        | 消费者验证编排：打包→断言产物边界→四方一致性核对→安装→类型检查→运行 |
| `verify/public-api.json` | 公开能力面的唯一事实源（11 组件 + 5 类型 + 样式入口）           |
| `verify/fixture/`       | 一次性消费者样例（`smoke.ts` 类型面、`runtime.mjs` 运行面、负例）|
| `scripts/gate.mjs`      | 质量门禁编排：锁定依赖起串行全量检查 + 构建产物泄漏断言           |
| `.github/workflows/ci.yml` | CI：Windows 上仅调用 `npm run gate`，无凭据/外部构建/依赖缓存 |
| `CONTRIBUTING.md`       | 贡献者手册：日常开发、质量检查、发布前验证、不发布边界           |

## 失败时如何定位

- **`npm ci` 报 engine 不满足**：`node -v` 低于 20，升级 Node 后重试。
- **依赖装不上 / 结果不一致**：删除 `node_modules` 后 `npm ci`，严格按 lock 还原。
- **`npm run dev` 端口被占**：3000 被占用时 Vite 会自动切换到下一个可用端口，看终端输出的实际地址即可。
- **类型报错 `Cannot find module '@/...'`**：`@/*` 别名同时在 `tsconfig.json`、`vite.config.ts`、`vitest.config.ts` 中声明，三处需一致。
- **测试报 `Failed to resolve directive: motion`**：确认 `vitest.setup.ts` 已在 `vitest.config.ts` 的 `setupFiles` 中注册。
- **`npm run build` 后组件无样式**：库入口 `src/index.ts` 需 `import "virtual:uno.css"`，否则 UnoCSS 工具类不会进入 `dist/nexa-ui.css`。
- **`npm run typecheck` 报 `Cannot find name 'process'`/`node:url`**：确认 `@types/node` 已安装且 `tsconfig.json` 的 `types` 含 `node`。
- **定位测试单个用例**：`npx vitest run src/components/Button/NButton.test.ts` 只跑指定文件。
- **`npm run verify:pack` 报「Unexpected files in package」**：有非公开文件进入了 tarball，检查 `package.json > files` 与库构建的 `publicDir`。
- **`verify:pack` 类型检查失败于负例**：说明 `nexa-ui/src/...` 深路径变得可解析（`exports` 边界被放开），需收回 `exports`。
- **`verify:pack` 报「Public surface drift detected」**：文档 / 产物类型 / 样式入口 / 消费者样例与 [verify/public-api.json](verify/public-api.json) 不一致；按提示的具体条目在五处（`src/index.ts`、`src/types`、文档、`verify/fixture/*`、`public-api.json`）同步。
- **`npm run gate` 在某阶段中断**：读末尾打印的失败阶段名与复现命令，单独跑该命令定位；修复后重跑 `npm run gate`。
- **`gate` 报「构建产物混入源码」**：`.gitignore` 丢了对 `dist/`、`dist-preview/`、`docs/.vitepress/dist/` 或 `*.tgz` 的忽略，或某阶段把产物写到了错误目录。

## 测试账号

本项目为前端组件库，无需登录账号。

## 题目内容

项目概述开发名为「Nexa UI」的现代化Vue3组件库，采用原子设计理念，注重设计系统、开发者体验和可访问性。技术栈Vue 3.4 + Composition API + TypeScript 5.3Vite 5.x 构建工具UnoCSS 原子化CSS引擎Framer Motion 风格的动画系统Iconify 图标体系Vitepress 文档系统Vitest + Testing Library 测试框架设计系统规范设计原则现代极简主义，采用毛玻璃效果、微圆角组件状态完整：default, hover, focus, active, disabled交互动画时长：100ms（快速），250ms（标准），500ms（舒缓）无障碍访问支持（ARIA标签、键盘导航）色彩系统主色系：蓝紫色渐变（现代科技感）css:root {--primary-50: #f5f3ff;--primary-500: #8b5cf6;--primary-600: #7c3aed;--surface-0: #ffffff;--surface-50: #f8fafc;--surface-900: #0f172a;}排版系统css:root {--font-sans: 'Inter', -apple-system, sans-serif;--font-mono: 'JetBrains Mono', monospace;--text-xs: 0.75rem; /_ 12px _/--text-sm: 0.875rem; /_ 14px _/--text-base: 1rem; /_ 16px _/--text-lg: 1.125rem; /_ 18px _/--text-xl: 1.25rem; /_ 20px _/}组件清单（第一期）基础组件Button - 按钮组件变体：solid, outline, ghost, text尺寸：xs, sm, md, lg, xl图标支持：左图标、右图标、纯图标加载状态、禁用状态Input - 输入框标签、占位符、帮助文本前缀/后缀内容验证状态：success, warning, error密码显示切换、搜索框变体Card - 卡片容器头部、内容区、底部操作区悬停效果、可点击卡片边框、阴影变体Avatar - 头像图片、字母、图标类型圆形/方形、尺寸预设组合头像、在线状态指示器导航组件Tabs - 标签页水平/垂直布局带下划线指示器可关闭标签、图标支持Breadcrumb - 面包屑可点击路径、分隔符自定义响应式折叠反馈组件Toast - 轻提示位置：top-left, top-right, bottom-left, bottom-right类型：success, error, warning, info自动关闭、手动关闭进度条显示Modal - 模态框大小：sm, md, lg, xl头部、底部操作区拖拽、点击外部关闭动画效果：fade, slide, scaleSkeleton - 骨架屏文本、图片、卡片骨架动画效果：pulse, wave自定义行列配置数据展示Table - 表格固定表头、列宽调整排序、筛选、分页斑马纹、紧凑模式虚拟滚动（大数据量）Badge - 徽标数字、点状、文字徽标颜色变体位置：右上角、右下角等

**技术栈：**

- Vue 3.4 + Composition API + TypeScript 5.3
- Vite 5.x 构建工具
- UnoCSS 原子化 CSS 引擎
- Framer Motion 风格的动画系统
- Iconify 图标体系
- Vitepress 文档系统
- Vitest + Testing Library 测试框架

**设计系统规范：**

- 现代极简主义，采用毛玻璃效果、微圆角
- 组件状态完整：default, hover, focus, active, disabled
- 交互动画时长：100ms（快速），250ms（标准），500ms（舒缓）
- 无障碍访问支持（ARIA 标签、键盘导航）
- 主色系：蓝紫色渐变（现代科技感）

**组件清单（第一期）：**

基础组件：

- Button 按钮 - 变体(solid/outline/ghost/text)、尺寸(xs/sm/md/lg/xl)、图标支持、加载/禁用状态
- Input 输入框 - 标签、占位符、帮助文本、验证状态、密码切换
- Card 卡片 - 头部/内容/底部、悬停效果、可点击
- Avatar 头像 - 图片/字母/图标、圆形/方形、在线状态

导航组件：

- Tabs 标签页 - 水平/垂直布局、下划线指示器
- Breadcrumb 面包屑 - 可点击路径、分隔符自定义

反馈组件：

- Toast 轻提示 - 4种位置、4种类型、自动关闭、进度条
- Modal 模态框 - 多种尺寸、动画效果(fade/slide/scale)
- Skeleton 骨架屏 - 文本/图片/卡片骨架、pulse/wave动画

数据展示：

- Table 表格 - 排序、斑马纹、紧凑模式
- Badge 徽标 - 数字/点状、颜色变体、位置配置

---

## 项目介绍

Nexa UI 是一个现代化的 Vue 3 组件库，专注于：

- 🎨 **设计系统** - 完整的色彩、排版、间距规范
- ♿ **无障碍** - WCAG 兼容，支持键盘导航和屏幕阅读器
- ⚡ **高性能** - Tree-shakeable，UnoCSS 原子化样式
- 🔧 **开发体验** - 完整的 TypeScript 支持

## 脚本命令

```bash
npm run dev          # 启动组件预览
npm run build        # 构建生产版本
npm run test         # 运行测试
npm run docs:dev     # 启动文档站点
npm run docs:build   # 构建文档
```
