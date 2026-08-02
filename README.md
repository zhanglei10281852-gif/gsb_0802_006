# Nexa UI

现代化 Vue 3 组件库，采用原子设计理念，注重设计系统、开发者体验和可访问性。

> 贡献与发布前验证流程见 [CONTRIBUTING.md](CONTRIBUTING.md)。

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
| `npm run pack:local` | 将组件库打包为本地 tarball（不发布到 npm） | `nexa-ui-0.1.0.tgz` |
| `npm run verify:consumer` | 完整的消费者验证：构建 → pack → 在隔离工程中安装 → 类型检查 → 构建 → 边界校验 | 见下文「消费者验证」 |
| `npm run quality-gate` | **仓库质量门禁（本地与 CI 唯一入口）**：从锁定依赖开始依次运行全部阻断检查 | 见下文「质量门禁」 |

## 质量门禁

提交 / PR 必须通过一条端到端门禁，它从锁定依赖开始，逐阶段阻断失败，且**本地和 CI 执行的是同一套命令**（不会出现 CI 绿、本地红或反过来）：

```powershell
npm run quality-gate
```

由 [scripts/quality-gate.ps1](scripts/quality-gate.ps1) 编排，依次执行（任一阶段非零退出码即终止）：

| 阶段 | 命令 | 阻断内容 |
| --- | --- | --- |
| 1. 锁定依赖 | `npm ci` | 与 `package-lock.json` 不一致、Node 版本低于 20（`.npmrc` 中 `engine-strict=true`） |
| 2. 类型检查 | `npm run typecheck` | `vue-tsc` 类型错误 |
| 3. 组件测试 | `npm run test` | Vitest 单测失败（112 个用例） |
| 4. 组件构建 | `npm run build:lib` | ESM/UMD/d.ts/style.css 产物生成失败 |
| 5. 文档构建 | `npm run docs:build` | VitePress 文档构建失败 |
| 6. 打包后消费 | `npm pack` + `verify-consumer.ps1 -SkipBuild` | 产物无法被真实项目安装、类型/构建/公开边界校验失败 |

阶段 6 复用阶段 4 的 `dist/` 重新打 tarball，并在隔离工程 [examples/consumer/](examples/consumer/) 中安装该 tarball 验证，确保「未真正打包消费」的改动无法混过门禁。第二轮确定的公开边界（`files: ["dist"]`、`exports` 只暴露 `.` 与 `./style.css`）在该阶段被断言守护。

### 在 Windows 上复现 CI 的同一问题

```powershell
# 干净复现：删除依赖与构建产物后，从锁定依赖跑完整门禁
Remove-Item -Recurse -Force node_modules, dist, dist-app -ErrorAction SilentlyContinue
npm run quality-gate
```

若依赖已准备好（如 CI 缓存后），可跳过安装阶段，但其余检查不变：

```powershell
npm run quality-gate -- -SkipInstall
```

### 持续集成

[.github/workflows/quality-gate.yml](.github/workflows/quality-gate.yml) 在 `windows-latest` + Node 20 / 22 两个版本矩阵上运行，仅授予 `contents: read` 权限，**不配置任何发布凭据、Docker 或远程构建服务**。CI 先 `npm ci`，再调用同一个 `npm run quality-gate -- -SkipInstall`，因此与本地命令完全一致。

构建产物（`dist/`、`dist-app/`、`coverage/`、`docs/.vitepress/dist/`、`*.tgz`、消费者工程的 `node_modules/` 等）均在 `.gitignore` 中，门禁不会把一时的构建输出混进源码。

### 推荐的提交流程

```powershell
npm run typecheck        # 类型必须通过
npm run test             # 112 个用例必须全绿
npm run build:lib        # 组件库产物必须能生成
npm run docs:build       # 文档必须能构建
npm run verify:consumer  # 打包产物必须能被真实项目安装和使用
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

`@vueuse/motion` 会被默认插件自动注册；Vue 作为 peerDependency，不会被打进产物。

## 公开边界（接入方式）

发布包通过 `package.json` 的 `"files": ["dist"]` 与 `exports` 字段收紧，**接入方只能使用正式入口**：

```ts
// 正式入口：具名导入 + 默认插件
import NexaUI, { NButton, NInput } from "nexa-ui";
import "nexa-ui/style.css";

const app = createApp(App);
app.use(NexaUI); // 自动注册全部组件及 motion 指令
```

类型同样从正式入口导入：

```ts
import type { Size, Variant, Status, Position } from "nexa-ui";
```

以下路径**不对外公开**，包管理器与构建工具会拒绝解析：

- `nexa-ui/src/...`（仓库源码，包含演示页、测试、私有模块）
- `nexa-ui/dist/components/...`、`nexa-ui/dist/composables/...` 等深层路径（内部实现，可能随版本变动）
- 演示页面（`src/App.vue`、`src/main.ts`）和 `docs/` 不会进入 tarball

如需引入单个组件，使用具名导入 `import { NButton } from "nexa-ui"`；现代打包工具可对 ESM 产物做 tree-shaking。

## 消费者验证（完全本地）

为确认「打包出的产物」真的能被外部项目安装和使用，仓库内置了一条不发布到 npm、不需要网络的验证路径：

```powershell
npm run verify:consumer
```

该命令由 [scripts/verify-consumer.ps1](scripts/verify-consumer.ps1) 编排，依次执行：

1. `npm run build:lib` 构建组件库；
2. `npm pack --ignore-scripts` 在仓库根生成 `nexa-ui-0.1.0.tgz`；
3. 在隔离工程 [examples/consumer/](examples/consumer/) 中通过 `file:../../nexa-ui-0.1.0.tgz` 安装该 tarball（而非引用 `src` 源码）；
4. 对消费者工程做 `vue-tsc --noEmit` 类型检查与 `vite build` 构建；
5. 运行 [verify.mjs](examples/consumer/verify.mjs) 校验：
   - 默认导出含 `install()` 插件，全部 11 个具名组件可导入；
   - `nexa-ui/style.css` 存在且非空；
   - `files` 白名单仅为 `dist`，`exports['.'].import` 指向 `dist/`；
   - `nexa-ui/src/...`、深层 `dist` 路径被拒绝解析；
   - 发布产物中不含测试、演示页等私有文件。

全部检查通过会输出 `Consumer verification PASSED.`，非零退出码即表示发布物不可交付。

> 该验证工程是 `private: true` 的临时工程，仅用于本地校验，不会被发布，其 `node_modules/`、`dist-consumer/` 和根目录的 `*.tgz` 均已在 `.gitignore` 中忽略。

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
