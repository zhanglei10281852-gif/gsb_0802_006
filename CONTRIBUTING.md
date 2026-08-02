# 贡献者指南（Nexa UI）

本指南面向在 Windows 上用 Node.js 20+ / npm 本地开发、验证和准备发布 Nexa UI 的贡献者。所有检查均可离线本地完成，**不依赖 Docker、远程构建或发布凭据**；CI 与本地运行同一条门禁命令。

## 1. 环境准备

| 工具 | 要求 |
| --- | --- |
| Node.js | `>= 20.0.0`（推荐 20 LTS 或 22 LTS） |
| npm | 随 Node 自带（>= 10） |
| 操作系统 | Windows（PowerShell 5+），CI 同样使用 `windows-latest` |

```powershell
node --version   # v20.x.x 或更高
npm --version
```

仓库根目录的 `.npmrc` 设置了 `engine-strict=true`，Node 版本不达标时 `npm ci` / `npm install` 会直接失败。

## 2. 日常开发

```powershell
# 首次或切换分支后：按 lockfile 严格安装
npm ci

# 组件预览（HMR，http://localhost:3000）
npm run dev

# 文档站点（HMR，http://localhost:3001）
npm run docs:dev
```

- 组件源码位于 `src/components/<Name>/`，每个组件包含 `N<Name>.vue`、`index.ts`、`N<Name>.test.ts`。
- 公共类型放在 `src/types/`，设计令牌（CSS 变量）放在 `src/styles/variables.css`。
- 路径别名 `@/*` 指向 `src/*`，由 `tsconfig.json`、`vite.config.ts`、`vitest.config.ts` 共同维护。
- UnoCSS 主题、颜色、图标与自定义工具类（`nexa-transition`、`nexa-focus-ring`）统一在 `uno.config.ts` 配置；新增图标集需同时加入 `devDependencies` 和 `presetIcons` 的 `collections`。

### 组件 API 约定

- 组件名以 `N` 开头（`NButton`、`NInput` ……），通过 `src/index.ts` 具名导出并由默认插件注册。
- **不要新增、删除或改名公开组件与 props**，除非是有意的破坏性变更并同步更新文档、类型和测试。本工程的目标是恢复与守护既有 API，而不是借机扩展功能。
- 内部实现（`src/composables/`、`src/utils/`、各组件内部接口）不属于公开面，禁止被接入方直接引用。

## 3. 质量检查

开发过程中可单独运行各阶段，快速定位：

| 命令 | 作用 |
| --- | --- |
| `npm run typecheck` | `vue-tsc` 全量类型检查 |
| `npm run test` | 一次性运行全部 Vitest 单测（112 个用例） |
| `npm run test:watch` | 监听模式 |
| `npm run test -- NButton` | 只跑匹配的测试文件 |
| `npm run build` | 构建演示应用（`dist-app/`） |
| `npm run build:lib` | 构建组件库产物（`dist/`） |
| `npm run docs:build` | 构建 VitePress 文档 |

### 统一门禁

提交前必须运行：

```powershell
npm run quality-gate
```

它从锁定依赖开始，依次执行并在任一阶段失败时立即终止（非零退出码）：

1. `npm ci` —— 锁定依赖安装
2. `npm run typecheck` —— 类型检查
3. `npm run test` —— 组件测试
4. `npm run build:lib` —— 组件库构建
5. `npm run docs:build` —— 文档构建
6. `npm pack` + 隔离消费者验证 —— 见第 4 节

> 想从干净状态复现 CI：`Remove-Item -Recurse -Force node_modules, dist, dist-app -ErrorAction SilentlyContinue; npm run quality-gate`。
> 依赖已就绪时可跳过第 1 步：`npm run quality-gate -- -SkipInstall`，其余检查完全一致。

CI（`.github/workflows/quality-gate.yml`，Windows + Node 20/22 矩阵）调用的就是上述同一条命令，因此本地绿即 CI 绿，不会出现两套检查。

## 4. 发布前验证（离线消费者验证）

「演示页能跑」不等于「接入方能用」。门禁第 6 阶段会真正打包并在一个隔离工程中消费：

1. `npm run build:lib` 产出 `dist/`（ESM `nexa-ui.js`、UMD `nexa-ui.umd.cjs`、`style.css`、`.d.ts`）；
2. `npm pack --ignore-scripts` 在仓库根生成 `nexa-ui-0.1.0.tgz`（**不发布到 npm**）；
3. 在 `examples/consumer/`（`private: true` 的最小 Vue + TS 工程）中通过 `file:../../nexa-ui-0.1.0.tgz` 安装该 tarball；
4. 对消费者工程做 `vue-tsc --noEmit` 与 `vite build`；
5. 运行 `verify.mjs` 断言公开能力一致：
   - 默认导出含 `install()` 插件，11 个具名组件可导入；
   - `nexa-ui/style.css` 存在、非空，含设计令牌与 UnoCSS 原子输出；
   - `dist/index.d.ts` 声明全部组件，`Size/Variant/Status/Position` 类型导出；
   - `files` 白名单仅 `dist`，`exports` 只暴露 `.` 与 `./style.css`；
   - `nexa-ui/src/...`、深层 `nexa-ui/dist/components/...` 等私有路径被拒绝解析；
   - 产物中不含测试、演示页等私有文件。

单独运行这条验证（不跑整个门禁）：

```powershell
npm run verify:consumer
```

### 公开边界（必须保持）

发布包 `package.json` 中：

- `"files": ["dist"]` —— tarball 只含 `dist/`，不含 `src/`、`docs/`、`examples/`、测试或演示页；
- `exports` 只暴露：
  - `nexa-ui`（ESM/UMD/types）
  - `nexa-ui/style.css`
- 接入方唯一受支持的用法：

  ```ts
  import NexaUI, { NButton, NInput } from "nexa-ui";
  import "nexa-ui/style.css";
  import type { Size, Variant, Status, Position } from "nexa-ui";

  app.use(NexaUI); // 自动注册全部组件与 motion 指令
  ```

  不支持 `nexa-ui/src/...` 或 `nexa-ui/dist/components/...` 等深层/私有路径，CI 会主动断言其不可达。

## 5. 依赖与版本锁定

- 依赖版本固定在 `package.json` 与 `package-lock.json`；**提交时必须同时提交 lockfile 变更**。
- 新增运行时依赖需加入 `dependencies`（会随包安装）；构建/测试/文档工具加入 `devDependencies`。
- Vue 是 peerDependency，不打入产物；`@vueuse/motion` 由默认插件自动注册，也在构建中 external。
- 升级依赖后必须重跑 `npm run quality-gate`，确认类型、测试、构建、文档、消费者验证全部通过。

## 6. 本题未实际发布的边界

本工程只做**本地可复现的构建与发布前验证**，不包含真实发布动作：

- 没有配置 `npm publish`，也没有任何 npm token / 发布凭据；CI 仅授予 `contents: read`。
- `npm pack` 生成的 `*.tgz` 是本地验证产物，已被 `.gitignore` 忽略，不会提交、不会上传。
- `examples/consumer/` 是 `private: true` 的验证工程，不是真实接入项目，其 `node_modules/`、`dist-consumer/`、`package-lock.json` 均不入库。
- 文档站点可本地构建预览，但未配置任何部署/托管步骤。

真正发布时，由发布负责人在本地 `npm run quality-gate` 通过后，使用其自有凭据执行 `npm publish`（或在受控发布流水线中完成）；该步骤超出本仓库工程链路的范围。

## 7. 失败定位

| 现象 | 定位 |
| --- | --- |
| `npm ci` 失败 / engine 不满足 | 检查 `node --version`；删除 `node_modules` 后重试；PowerShell 用 `npm.cmd` |
| `typecheck` 报错 | `vue-tsc` 输出带文件行号；检查 `tsconfig.json` 的 `@/*` 别名与 props 类型 |
| 测试失败 | 配置见 `vitest.config.ts`、setup 见 `src/test-setup.ts`；用 `npm run test -- <名>` 缩小范围 |
| `build:lib` 报 d.ts 错误（如 TS4082） | 组件内被 props 引用的 interface 需 `export`；不要把 `main.ts`/`App.vue`/测试打入产物 |
| 文档构建报 `theme/index` 缺失 | 必须存在 `docs/.vitepress/theme/index.ts` |
| 消费者验证失败 | tarball 内容、`exports`/`files`、公开导出或类型与消费者用法不一致；在 `examples/consumer/` 内复现 |
| UnoCSS 图标缺失 | 在 `uno.config.ts` 的 `collections`/`safelist` 与对应 `@iconify-json/*` 依赖中补齐 |
