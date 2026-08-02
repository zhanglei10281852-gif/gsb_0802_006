# Nexa UI

## 环境要求

- Node.js 20+（`node -v` 确认）
- npm 10+（随 Node 20 自带）
- 全部开发、测试、构建均在本机完成，不依赖 Docker 或远程构建服务

## 快速开始

```bash
npm ci               # 严格按 package-lock.json 安装依赖（干净目录复现的唯一推荐方式）
npm run dev          # 组件预览
npm run docs:dev     # 文档站点
```

## Services

| 服务     | 地址                  | 说明                 |
| -------- | --------------------- | -------------------- |
| 组件预览 | http://localhost:3000 | Nexa UI 组件演示页面 |
| 文档站点 | http://localhost:3001 | VitePress 组件文档   |

## 脚本命令

```bash
npm run dev          # 启动组件预览（Vite，端口 3000）
npm run test         # 运行全部测试（Vitest + Testing Library，jsdom）
npm run test:watch   # 监听模式跑测试
npm run typecheck    # TypeScript 类型检查（vue-tsc --noEmit）
npm run build        # 构建组件库到 dist/（ES + UMD + style.css + .d.ts）
npm run preview      # 本地预览组件库构建产物
npm run docs:dev     # 启动文档站点（VitePress，端口 3001）
npm run docs:build   # 构建文档到 docs/.vitepress/dist/
npm run docs:preview # 预览文档构建产物
npm run test:package # 本地消费者验证：用真实打包产物检查安装/类型/运行时/边界
npm run verify       # 一键全量校验：typecheck + test + build + docs:build + test:package
```

提交组件改动前，请运行 `npm run verify`，五步全绿再交付。

## 发布边界与本地消费者验证

接入方只允许使用正式入口，私有路径会被 `package.json` 的 `exports` 拦截：

```ts
import NexaUI, { NButton } from "nexa-ui"; // ✅ 插件安装 / 按需引入
import type { Size, Variant, Status, Column } from "nexa-ui"; // ✅ 公开类型
import "nexa-ui/style.css"; // ✅ 唯一样式入口
import NButton from "nexa-ui/src/components/Button/NButton.vue"; // ❌ 解析与类型层面均被拒绝
```

发布物由 `files: ["dist"]` 白名单控制：只含 `dist/`（ES/UMD 产物、`.d.ts`、`style.css`）、`package.json`、`README.md`。`src/`、`docs/`、演示页（App.vue/main.ts/index.html）、工程配置均不会进入 tarball；库构建已关闭 `copyPublicDir`，`public/` 下的演示资产也不会混入 `dist/`。

`npm run test:package` 在不发布 npm 的前提下完成端到端验证（脚本见 `scripts/verify-package.mjs`）：

1. 重新构建并 `npm pack` 出本地 tgz；
2. 断言 tarball 必需文件齐全、无私有内容；
3. 在临时目录 `.package-test/consumer` 中按锁定版本安装该 tgz（vue 3.4.38、typescript 5.3.3、vite 5.4.21、vue-tsc 1.8.27、@vitejs/plugin-vue 5.2.4，与根 lockfile 一致）；
4. 检查 `nexa-ui`、`nexa-ui/style.css` 解析指向 `dist/`，私有路径被拒绝；
5. `vue-tsc` 验证类型与 SFC 用法，并以负向用例确认 `nexa-ui/src/*` 无法通过类型检查；
6. Node SSR 渲染验证插件安装与组件运行时，再用 Vite 构建消费者应用确认样式生效。

验证通过后临时目录自动清理；失败时保留在 `.package-test/` 供排查。

## 质量门禁

仓库内置 CI 门禁（`.github/workflows/ci.yml`，Windows runner）。门禁不持有任何发布凭据、不发布 npm、不上传构建产物，只做检查；所有步骤命令与本地 npm scripts **完全同源**，不存在 CI 一套、本地一套。

每个检查独立成步，任一失败即整体变红并阻断后续步骤：

| 门禁步骤 | 本地复现命令（Windows 同样适用） |
| -------- | -------------------------------- |
| 锁定依赖安装 | `npm ci` |
| 类型检查 | `npm run typecheck` |
| 组件测试 | `npm run test` |
| 组件库构建 | `npm run build` |
| 文档构建 | `npm run docs:build` |
| 打包后消费验证 | `npm run test:package` |

贡献者在本地复现门禁失败的方式：

```bash
npm ci            # 与门禁第一步一致：严格按 package-lock.json 重建 node_modules
npm run verify    # 依次执行上表全部 5 项检查，第一步失败即停止，与门禁行为一致
```

若只需复现某一步（例如 CI 红在"文档构建"），直接单独运行上表对应命令即可；`test:package` 失败时现场保留在 `.package-test/`。

防缓存事故约定：

- 依赖只通过 `npm ci` 安装；`.npmrc` 设置 `engine-strict=true`，Node 版本不满足 `engines`（>=20）时安装立即失败，不会带病继续；
- CI 仅缓存 npm 下载缓存（键为 `package-lock.json` 哈希），`node_modules` 每次由 `npm ci` 全量重建；
- 构建输出（`dist/`、`docs/.vitepress/dist/`、`.package-test/`、`*.tgz`）全部在 `.gitignore` 中，门禁只验证当前源码实时产出的结果，不存在把旧构建输出混入源码的路径。

## 依赖版本说明

版本由 `package.json` 的版本范围 + `package-lock.json` 共同锁定，使用 `npm ci` 保证任何机器安装结果一致。关键版本：

| 依赖 | 版本 | 说明 |
| ---- | ---- | ---- |
| vue | ~3.4.21 | 运行时（peerDependency ~3.4.0），不要升到 3.5+，见下方排错 |
| vite | ^5.4 | 开发与库构建 |
| typescript | ~5.3.3 | 与 vue-tsc@1.8 配套 |
| vitest | ^1.6 | 测试框架 |
| @testing-library/vue | ~8.0.3 | 必须 8.0.x；8.1+ 依赖的 @vue/test-utils 2.5 需要 Vue 3.5 |
| @vue/test-utils | 2.4.5（精确锁定） | 2.4.6+ 会调用 Vue 3.5 才有的 `app.onUnmount` |
| unocss | ^0.62 | 原子化 CSS（含 mdi/carbon 图标集） |
| vitepress | ^1.6 | 文档系统（其内部使用 Vue 3.5，与组件库的 3.4 互不干扰） |
| vite-plugin-dts | ^3.9 | 生成 .d.ts 类型产物 |

## 失败时的定位方式

- **测试报 `app.onUnmount is not a function`**：依赖被装错。`npm ls @vue/test-utils vue` 确认 test-utils 为 2.4.5、vue 为 3.4.x；不一致则删掉 `node_modules` 和 `package-lock.json` 之外的缓存后重跑 `npm ci`。
- **测试报 "Found multiple elements"**：`vitest.config.ts` 里 `globals: true` 被关掉，导致 Testing Library 自动清理失效。
- **构建报 `[unocss] failed to load icon`**：图标集未安装或 `uno.config.ts` 的 `presetIcons.collections` 配置被改。确认 `@iconify-json/mdi`、`@iconify-json/carbon` 在 devDependencies 中。注意：某些终端（如 VS Code 系）会注入 `VSCODE_CWD` 环境变量使 unocss 自动图标加载失效，因此本仓库固定使用显式 collections 配置，请勿改回自动加载。
- **类型检查报错但与组件无关**：`npm run typecheck` 只检查 `tsconfig.json` 的 include 范围（src + 各配置文件），报错信息中的文件路径即为定位点。
- **端口被占用**：dev（3000）与 docs（3001）均设置了 `strictPort`，占用时会直接报错退出；先释放端口再启动，不要靠改端口绕过。
- **构建产物缺少样式**：`dist/style.css` 由 `src/index.ts` 中的 `import "virtual:uno.css"` 与 `./styles/index.css` 共同生成，移除任一导入都会导致产物缺样式。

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
