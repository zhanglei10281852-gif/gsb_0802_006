# Nexa UI

Nexa UI 是一个现代化的 Vue 3 组件库，采用原子设计理念，注重设计系统、开发者体验和可访问性。

> **贡献者请先阅读** [CONTRIBUTING.md](file:///e:/newGsb/questions/GSB-006/Steve/CONTRIBUTING.md)，了解日常开发流程、质量门禁和发布边界。

## 环境要求

| 工具    | 最低版本 | 推荐版本         |
| ------- | -------- | ---------------- |
| Node.js | 20.0.0   | 20.x LTS 或 22.x |
| npm     | 10.0.0   | 10.x             |

> 本项目不依赖 Docker 或远程构建服务，所有操作均在本地完成。
> 仓库根目录包含 `.nvmrc` 文件，使用 nvm 时可通过 `nvm use` 切换到正确版本。

## 快速开始

```bash
# 1. 安装依赖（使用 lock 文件保证版本一致）
npm ci

# 2. 启动组件预览开发服务器
npm run dev
# → http://127.0.0.1:3000

# 3. 启动文档站点（另开终端）
npm run docs:dev
# → http://127.0.0.1:3001
```

## 固定命令

所有命令均在仓库根目录执行，使用 npm scripts 统一入口。

| 命令                      | 说明                                                                                               |
| ------------------------- | -------------------------------------------------------------------------------------------------- |
| `npm run dev`             | 启动 Vite 开发服务器（组件预览），端口 3000，支持 HMR                                              |
| `npm run build`           | 类型检查 + 构建组件库产物到 `dist/`（ESM + CJS + 类型声明 + CSS）                                  |
| `npm run build:only`      | 仅构建组件库，跳过类型检查                                                                         |
| `npm run preview`         | 本地预览构建产物                                                                                   |
| `npm run typecheck`       | 使用 vue-tsc 进行 TypeScript 类型检查                                                              |
| `npm test`                | 运行全部单元测试（单次，CI 模式）                                                                  |
| `npm run test:watch`      | 以监听模式运行测试                                                                                 |
| `npm run test:coverage`   | 运行测试并生成覆盖率报告（`coverage/` 目录）                                                       |
| `npm run docs:dev`        | 启动 VitePress 文档开发服务器，端口 3001                                                           |
| `npm run docs:build`      | 构建静态文档站点到 `docs/.vitepress/dist/`                                                         |
| `npm run docs:preview`    | 预览构建后的文档站点                                                                               |
| `npm run verify`          | **质量门禁入口**：依次执行类型检查、组件测试、组件构建、文档构建、打包后消费者验证，任一失败即中断 |
| `npm run verify:consumer` | 打包并在临时消费者项目中安装，验证类型、导入和产物边界                                             |

## 技术栈与锁定版本

| 依赖                      | 版本   | 用途                                  |
| ------------------------- | ------ | ------------------------------------- |
| vue                       | 3.4.38 | 前端框架（peerDependency）            |
| @vueuse/motion            | 2.2.6  | 动画指令 `v-motion`（peerDependency） |
| vite                      | 5.4.14 | 开发服务器与构建工具                  |
| @vitejs/plugin-vue        | 5.2.1  | Vite 的 Vue SFC 支持                  |
| typescript                | 5.3.3  | TypeScript 编译器                     |
| vue-tsc                   | 2.1.10 | Vue SFC 类型检查                      |
| unocss                    | 0.62.4 | 原子化 CSS 引擎                       |
| @iconify-json/mdi         | 1.2.1  | Material Design Icons 图标集          |
| @iconify-json/carbon      | 1.2.1  | Carbon Icons 图标集                   |
| vitest                    | 2.1.8  | 单元测试框架                          |
| @testing-library/vue      | 8.1.0  | Vue 组件测试工具                      |
| @testing-library/jest-dom | 6.6.3  | DOM 断言匹配器                        |
| jsdom                     | 25.0.1 | 测试用 DOM 环境                       |
| vite-plugin-dts           | 4.3.0  | 生成 TypeScript 类型声明文件          |
| vitepress                 | 1.5.0  | 文档站点生成器                        |

> 完整依赖树锁定在 `package-lock.json` 中。**提交代码时必须同时提交 `package-lock.json`**，以确保团队成员和 CI 环境安装完全一致的依赖。

## 构建产物

`npm run build` 会在 `dist/` 目录生成以下文件：

```
dist/
├── nexa-ui.js       # ES Module 产物
├── nexa-ui.cjs      # CommonJS 产物
├── nexa-ui.js.map   # Source Map
├── nexa-ui.cjs.map
├── style.css        # 全部样式（含 UnoCSS 工具类、图标、设计变量）
└── index.d.ts       # TypeScript 类型声明
```

### 作为组件库使用

```ts
// 全局注册
import { createApp } from "vue";
import NexaUI from "nexa-ui";
import "nexa-ui/style.css";

const app = createApp(App);
app.use(NexaUI);
```

```ts
// 按需引入
import { NButton, NInput } from "nexa-ui";
import "nexa-ui/style.css";
```

> 动画功能需要消费者额外安装并注册 `@vueuse/motion`：
>
> ```ts
> import { MotionPlugin } from "@vueuse/motion";
> app.use(MotionPlugin);
> ```

## 包公开边界

发布物（`npm pack` 生成的 tarball）只包含以下内容，**不包含 `src/`、`docs/`、构建脚本或演示页面**：

```
package.json
README.md
dist/
├── index.d.ts        # 类型声明
├── nexa-ui.js        # ESM
├── nexa-ui.cjs       # CJS
├── nexa-ui.js.map
├── nexa-ui.cjs.map
└── style.css
```

通过 `package.json` 的 `exports` 字段强制限定可导入路径：

| 导入路径               | 说明                                                  |
| ---------------------- | ----------------------------------------------------- |
| `nexa-ui`              | 组件库主入口（默认导出插件 + 命名导出全部组件和类型） |
| `nexa-ui/style.css`    | 完整样式表                                            |
| `nexa-ui/package.json` | 包元数据（供工具链使用）                              |

任何深路径导入（如 `nexa-ui/src/components/Button`、`nexa-ui/dist/nexa-ui.js`）都会被 Node.js / 打包工具拒绝。`src/` 下的文件是私有实现，不属于公开 API。

## 质量门禁

仓库内置一条由五个检查串联的质量门禁，CI 与本地执行**完全相同的命令**，不会出现"CI 绿、本地红"或反之的情况。门禁不使用任何发布凭据、Docker 或外部托管构建服务。

### 门禁组成

`npm run verify` 按顺序执行以下五步，前一步失败则立即中断，不会继续执行后续步骤：

| 顺序 | 命令                                      | 阻断内容                                     |
| ---- | ----------------------------------------- | -------------------------------------------- |
| 1    | `npm run typecheck`                       | TypeScript 类型错误（vue-tsc）               |
| 2    | `npm test`                                | 单元测试失败（112 个用例）                   |
| 3    | `npm run build`                           | 组件库构建失败或类型声明生成失败             |
| 4    | `npm run docs:build`                      | VitePress 文档构建失败                       |
| 5    | `npm run verify:consumer -- --skip-build` | 打包后消费者安装、类型解析、公开边界检查失败 |

第 5 步使用 `--skip-build` 复用第 3 步已生成的 `dist/`，避免重复构建；它会将产物打包为 `.tgz`，在临时目录创建干净的消费者项目并安装，验证真实消费路径。

### CI 配置

CI 工作流定义在 [.github/workflows/ci.yml](file:///e:/newGsb/questions/GSB-006/Steve/.github/workflows/ci.yml)，在每次 push 和 pull request 时运行：

1. `actions/checkout@v4` 拉取源码
2. `actions/setup-node@v4` 安装 Node.js 20（与 `.nvmrc`、`engines` 一致），启用 npm 缓存
3. `npm ci` 从 `package-lock.json` 安装锁定依赖
4. `npm run verify` 执行完整门禁

矩阵在 `ubuntu-latest` 和 `windows-latest` 上各跑一次，确保跨平台一致。工作流不包含任何 `secrets`、发布步骤或外部服务调用。

### 在 Windows 上本地复现

贡献者在提交 PR 前应在本地执行同一条命令，与 CI 完全一致：

```powershell
# 1. 确认 Node 版本 >= 20
node --version

# 2. 从锁定依赖安装（不要用 npm install，避免意外更新 lock 文件）
npm ci

# 3. 运行完整质量门禁
npm run verify
```

如果只想复现其中某一步的失败，可以单独运行对应的脚本：

```powershell
npm run typecheck          # 只跑类型检查
npm test                   # 只跑组件测试
npm run build              # 只跑组件构建
npm run docs:build         # 只跑文档构建
npm run verify:consumer    # 只跑打包后消费者验证（会自行构建）
```

### 构建产物不进源码

以下路径均在 [.gitignore](file:///e:/newGsb/questions/GSB-006/Steve/.gitignore) 中，不会被提交：

- `dist/` — 组件库构建产物
- `coverage/` — 测试覆盖率报告
- `*.tgz` — `npm pack` 生成的 tarball
- `docs/.vite/dist/`、`docs/.vitepress/cache/` — 文档构建产物和缓存
- `node_modules/` — 依赖

`npm run verify` 产生的临时消费者项目位于系统临时目录，脚本结束后自动清理。

## 消费者验证（完全本地）

`npm run verify:consumer` 提供一条不依赖 npm registry 的端到端验证路径，模拟接入方拿到 tarball 后的真实安装和使用流程：

1. 执行 `npm run build` 构建组件库
2. 执行 `npm pack` 生成与发布完全一致的 `.tgz`
3. 在系统临时目录创建一个干净的消费者项目
4. 通过 `npm install <tarball>` 安装本地包及 peer dependencies（vue、@vueuse/motion）
5. 写入消费者入口，覆盖全部公开导入方式（默认导入、命名导入、类型导入、CSS 导入）
6. 用 `tsc --noEmit` 验证类型声明可被消费者项目正确解析
7. 检查 10 项产物与边界条件：
   - 默认导出是带 `install` 方法的插件对象
   - CSS 包含设计令牌、UnoCSS 工具类和内联图标
   - 发布物不含 `src/`、`docs/`、`App.vue`
   - 深路径 `nexa-ui/src/*` 被 `exports` 阻断
   - 类型声明导出全部 11 个组件和公共类型
   - `exports` 字段仅暴露 `.` 和 `./style.css`
8. 清理临时目录和 tarball

```bash
npm run verify:consumer
# → 结果: 10/10 通过
```

该脚本位于 [scripts/verify-consumer.mjs](file:///e:/newGsb/questions/GSB-006/Steve/scripts/verify-consumer.mjs)，无需 Docker 或网络连接（除首次安装依赖外）。

## 项目结构

```
.
├── docs/                        # VitePress 文档
│   ├── .vitepress/
│   │   ├── config.ts            # VitePress 配置（含 UnoCSS 插件）
│   │   └── theme/index.ts       # 自定义主题入口
│   ├── components/              # 组件文档（.md）
│   └── guide/                   # 指南文档
├── src/
│   ├── components/              # 组件源码（每个组件独立目录）
│   │   └── <Component>/
│   │       ├── N<Name>.vue      # 组件实现
│   │       ├── N<Name>.test.ts  # 单元测试
│   │       ├── index.ts         # 组件导出
│   │       └── types.ts         # 组件类型（如有）
│   ├── composables/             # 组合式函数
│   ├── styles/                  # 全局样式与 CSS 变量
│   │   ├── index.css            # CSS Reset
│   │   └── variables.css        # 设计令牌（颜色、排版、间距等）
│   ├── types/                   # 公共类型定义
│   ├── utils/                   # 工具函数
│   ├── App.vue                  # 组件预览页面
│   ├── main.ts                  # 开发服务器入口
│   └── index.ts                 # 组件库打包入口
├── index.html                   # Vite 开发服务器 HTML
├── uno.config.ts                # UnoCSS 配置（主题色、快捷类）
├── vite.config.ts               # Vite 开发/测试配置（含 Vitest）
├── vite.lib.config.ts           # Vite 组件库构建配置
├── scripts/
│   └── verify-consumer.mjs      # 本地消费者验证脚本
├── .github/
│   └── workflows/
│       └── ci.yml               # CI 质量门禁工作流
├── tsconfig.json                # TypeScript 配置
├── tsconfig.node.json           # 构建脚本的 TS 配置
├── env.d.ts                     # 环境类型声明（.vue、virtual:uno.css）
├── .nvmrc                       # Node.js 版本
└── package.json
```

## 干净目录复现步骤

在全新克隆的目录中，一条命令即可复现与 CI 完全一致的质量门禁：

```bash
# 1. 确认 Node 版本 >= 20
node --version   # 应输出 v20.x 或 v22.x

# 2. 从锁定依赖安装（必须使用 npm ci 而非 npm install）
npm ci

# 3. 运行完整质量门禁（类型检查 + 测试 + 构建 + 文档 + 消费者验证）
npm run verify
```

如需分步排查，可单独运行每一道门禁：

```bash
npm run typecheck       # 类型检查（应无错误退出）
npm test                # 运行测试（应全部通过，112 tests passed）
npm run build           # 构建组件库（应在 dist/ 生成全部产物）
npm run docs:build      # 构建文档（应在 docs/.vitepress/dist/ 生成静态站点）
npm run verify:consumer # 打包后消费者验证（应 10/10 通过）

npm run dev             # 可选：启动开发服务器手动验证
```

## 失败定位指南

### `npm ci` 失败

- **现象**：`npm ci` 报错或安装结果与他人不一致。
- **排查**：
  1. 确认 `package-lock.json` 存在且未被修改（`git status` 应无变更）。
  2. 删除 `node_modules` 后重试：`rm -r node_modules; npm ci`。
  3. 确认 npm 版本 >= 10：`npm --version`。
  4. 确认 Node 版本：`node --version`，版本不满足时使用 `nvm use` 或安装 Node 20+。

### 质量门禁失败（`npm run verify`）

- **现象**：`npm run verify` 在某一步中断并返回非零退出码。
- **定位**：终端输出会显示是哪一道门禁失败（typecheck / test / build / docs:build / verify:consumer）。`&&` 链式调用确保前一步失败后不会执行后续步骤，因此**最后一条错误输出就是失败原因**。
- **排查**：
  1. 根据失败的门禁名称，单独运行对应命令查看完整错误（如 `npm run typecheck`）。
  2. 若 typecheck 和 test 均通过但 build 失败，说明是打包阶段问题，运行 `npm run build:only` 跳过类型检查查看 Vite 错误。
  3. 若 verify:consumer 失败，说明公开边界或打包产物有问题，参见下方"消费者验证失败"小节。
  4. 在 Windows 上如果 `&&` 行为异常，确认使用的是 npm 10+（npm 通过 cmd.exe 执行脚本，原生支持 `&&`）。
- **CI 与本地一致**：CI 只执行 `npm ci && npm run verify`，不会运行任何本地没有的额外检查。如果 CI 红而本地绿，先执行 `npm ci` 清除可能的本地依赖漂移，再重跑 `npm run verify`。

### 类型检查失败（`npm run typecheck`）

- **现象**：`vue-tsc` 报告类型错误。
- **定位文件**：错误信息中包含文件路径和行号，例如 `src/components/Input/NInput.vue:42:5`。
- **常见原因**：
  - Props/Emits 类型不匹配：检查组件的 `interface Props` 和 `defineEmits` 定义。
  - 路径别名 `@/` 未解析：确认 `tsconfig.json` 中 `paths` 配置正确。
  - 第三方模块类型缺失：确认对应 `@types/*` 包已安装。
- **配置文件**：[tsconfig.json](file:///e:/newGsb/questions/GSB-006/Steve/tsconfig.json)

### 测试失败（`npm test`）

- **现象**：Vitest 报告用例失败。
- **定位**：错误输出会显示测试文件、用例名称和断言差异。
- **调试单个文件**：`npx vitest run src/components/Button/NButton.test.ts`
- **监听模式**：`npm run test:watch`
- **jsdom navigation 警告**：测试 Breadcrumb 中 `<a>` 标签点击时可能出现 `Not implemented: navigation` 警告，这是 jsdom 的已知限制，不影响测试结果。
- **配置文件**：[vite.config.ts](file:///e:/newGsb/questions/GSB-006/Steve/vite.config.ts) 中的 `test` 字段，测试初始化文件为 [src/test-setup.ts](file:///e:/newGsb/questions/GSB-006/Steve/src/test-setup.ts)。

### 构建失败（`npm run build`）

- **现象**：Vite 构建报错。
- **排查**：
  1. 先单独运行 `npm run typecheck` 排除类型错误。
  2. 再运行 `npm run build:only` 查看是否为打包阶段错误。
  3. UnoCSS 图标加载失败：检查 `uno.config.ts` 中 `collections` 配置，确认 `@iconify-json/mdi` 和 `@iconify-json/carbon` 已安装。
- **构建配置**：[vite.lib.config.ts](file:///e:/newGsb/questions/GSB-006/Steve/vite.lib.config.ts)

### 文档构建失败（`npm run docs:build`）

- **现象**：VitePress 构建报错。
- **排查**：
  1. 确认 `docs/.vitepress/config.ts` 中的导入路径正确。
  2. 确认 `docs/.vitepress/theme/index.ts` 存在且正确继承默认主题。
  3. UnoCSS 图标警告（如 `failed to load icon "-"`）来自 Markdown 文本扫描，不影响构建结果。
- **配置文件**：[docs/.vitepress/config.ts](file:///e:/newGsb/questions/GSB-006/Steve/docs/.vitepress/config.ts)

### 消费者验证失败（`npm run verify:consumer`）

- **现象**：10 项检查中有失败项。
- **排查**：
  1. **TypeScript 类型检查失败**：通常说明 `src/index.ts` 导出了类型但 `vite-plugin-dts` 未正确生成，或组件内部引用了未导出的类型。先运行 `npm run build` 检查 d.ts 生成是否有警告。
  2. **深路径导入未阻断**：检查 `package.json` 的 `exports` 字段是否被意外修改，确认没有使用通配符导出。
  3. **CSS 缺少图标/工具类**：检查 `uno.config.ts` 的 `collections` 配置和 `src/index.ts` 中是否导入了 `virtual:uno.css`。
  4. **安装失败**：确认 `npm pack` 生成的 tarball 存在且未被杀毒软件锁定；删除根目录 `*.tgz` 后重试。
- **脚本文件**：[scripts/verify-consumer.mjs](file:///e:/newGsb/questions/GSB-006/Steve/scripts/verify-consumer.mjs)

### 开发服务器启动失败

- **端口被占用**：Vite 默认使用 3000 端口。若被占用，Vite 会自动尝试下一个可用端口，注意查看终端输出中的实际地址。
- **模块找不到**：运行 `npm ci` 重新安装依赖。
- **HMR 不生效**：确认文件保存在 `src/` 目录内，检查 `vite.config.ts` 中的 `server.watch` 配置。

## 组件清单

| 分类 | 组件        | 说明                                              |
| ---- | ----------- | ------------------------------------------------- |
| 基础 | NButton     | 按钮：4 种变体、5 种尺寸、加载/禁用状态、图标支持 |
| 基础 | NInput      | 输入框：标签、帮助文本、验证状态、密码切换        |
| 基础 | NCard       | 卡片：头部/内容/底部插槽、悬停效果、可点击        |
| 基础 | NAvatar     | 头像：图片/字母/图标、圆形/方形、在线状态         |
| 导航 | NTabs       | 标签页：水平布局、下划线指示器、键盘导航、可关闭  |
| 导航 | NBreadcrumb | 面包屑：可点击路径、分隔符、响应式折叠            |
| 反馈 | NToast      | 轻提示：4 种位置、4 种类型、自动关闭、进度条      |
| 反馈 | NModal      | 模态框：多种尺寸、拖拽、ESC 关闭、动画效果        |
| 反馈 | NSkeleton   | 骨架屏：文本/图片/卡片骨架、pulse/wave 动画       |
| 数据 | NTable      | 表格：排序、筛选、分页、斑马纹、虚拟滚动          |
| 数据 | NBadge      | 徽标：数字/点状、颜色变体、位置配置               |

## 设计系统

- 设计令牌定义在 [src/styles/variables.css](file:///e:/newGsb/questions/GSB-006/Steve/src/styles/variables.css)，通过 UnoCSS 主题映射为工具类。
- 主色系：蓝紫色渐变（`--nexa-primary-500: #8b5cf6`）。
- 动画时长：100ms（快速）、250ms（标准）、500ms（舒缓）。
- 所有组件支持 ARIA 标签和键盘导航。

## License

MIT
