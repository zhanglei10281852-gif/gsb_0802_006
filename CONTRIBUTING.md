# 贡献者手册（CONTRIBUTING）

面向发布负责人与贡献者的**可执行**交接说明。所有命令均可在 Windows 上用 Node.js 20+ 与 npm 本地跑通，不依赖 Docker、发布凭据或外部托管构建。工程约定与目录见 [README.md](README.md)。

## 0. 起步：从干净安装开始

```bash
node -v      # 需 >= 20（package.json engines 已声明）
npm ci       # 严格按 package-lock.json 还原依赖，得到与 CI 一致的依赖树
```

- **务必用 `npm ci` 而非 `npm install`**：`ci` 从锁文件全新安装，杜绝「缓存假绿」（本项目曾因依赖缓存让未真正验证的改动显示为绿）。
- 依赖版本在 `package.json` 中固定（不使用 `^`/`~`，`peerDependencies` 除外）；不要手动升级依赖来绕过失败。

## 1. 日常开发

| 场景            | 命令                | 说明                                   |
| --------------- | ------------------- | -------------------------------------- |
| 组件预览        | `npm run dev`       | Vite 预览页 http://localhost:3000      |
| 文档站点        | `npm run docs:dev`  | VitePress http://localhost:5173        |
| 监听测试        | `npm run test:watch`| 改代码即时跑相关用例                   |
| 单个用例        | `npx vitest run src/components/Button/NButton.test.ts` | 只跑指定文件 |

约定：

- **不改已有组件 API、不借机扩功能**。组件名、库入口 `src/index.ts`、文档示例 `import { NButton } from "nexa-ui"` 的用法保持稳定。
- 组件私有实现放在 `src/`；公开面只通过 `src/index.ts` 暴露（具名组件 + `export * from "./types"` + 默认插件）。
- 样式工具类由 UnoCSS 生成；库入口需 `import "virtual:uno.css"`，否则产物无样式。

### 新增/调整一个公开组件时（保持四方一致）

公开能力面的唯一事实源是 [verify/public-api.json](verify/public-api.json)。它记录当前公开的 **11 个组件 + 5 个类型 + 样式入口**，并被消费者验证用来跨四个观察点核对。若确有公开面变化，需**同一改动内**同步全部四处，否则门禁会失败：

1. `src/index.ts`：具名导出 + 插件 `components` 映射；类型加到 `src/types/index.ts`。
2. 文档：`docs/components/<slug>.md` 新增页面，并在 `docs/.vitepress/config.ts` 侧边栏加链接。
3. 消费者样例：`verify/fixture/src/smoke.ts`（类型面）与 `verify/fixture/runtime.mjs`（运行面）引用该组件/类型。
4. `verify/public-api.json`：更新 `components` / `types` / `componentDocPages`。

> 本手册与 `public-api.json` 都不定义 API——它们只记录「已经公开的东西」。

## 2. 质量检查（与 CI 同源）

单一入口，CI 与本地跑的是**同一条链路**（见 [scripts/gate.mjs](scripts/gate.mjs)、[.github/workflows/ci.yml](.github/workflows/ci.yml)）：

```bash
npm run gate              # 从 npm ci 起：typecheck → test → build → docs:build → verify:pack
npm run gate:no-install   # 依赖已就绪时的快速复跑（跳过重装）
```

- 任一阶段失败即阻断，并打印**失败阶段名 + 可直接粘贴复现该阶段的命令**（如 `npm.cmd run docs:build`）。
- 跑完断言**无构建产物混入源码**（`dist/`、`dist-preview/`、`docs/.vitepress/dist/`、`*.tgz` 必须仍被忽略）。
- 提交前本地跑一次 `npm run gate`，得到的成功/失败与门禁一致。

各阶段单独命令与失败定位见 [README.md](README.md) 的「固定命令」与「失败时如何定位」。

## 3. 发布前验证（打包后的消费者视角）

`npm run verify:pack`（也是门禁最后一步）用**真实打包产物**验证接入方看到的公开能力，全程本地、不发布：

1. `npm run build` 构建库并 `npm pack` 出真实 tarball。
2. 断言 tarball **只含**公开产物：`package.json`、`README.md`、`dist/nexa-ui.js`、`dist/nexa-ui.umd.cjs`、`dist/nexa-ui.css`、`dist/index.d.ts`（`src/`/`docs/`/预览资源泄漏即失败）。
3. **四方一致性核对**（对照 `public-api.json`）：
   - 产物类型声明 `dist/index.d.ts` 导出每个组件与类型；
   - 样式入口 `dist/nexa-ui.css`（即 `nexa-ui/style.css`）存在且非空；
   - 文档为每个组件提供页面 + 侧边栏链接；
   - 消费者样例引用全部组件与类型。
4. 在系统临时目录建一次性消费者工程，用 `file:` 安装该 tarball（`vue`/`typescript`/`vue-tsc`/`@vueuse/motion` 版本沿用根 `package.json`）。
5. 用 `vue-tsc` 类型检查消费者：正向验证入口具名导入、默认插件、全部类型可用；反向用 [verify/fixture/deep-import.negative.ts](verify/fixture/deep-import.negative.ts) 断言 `nexa-ui/src/...` 深路径**无法解析**。
6. 用 Node 实际执行 [verify/fixture/runtime.mjs](verify/fixture/runtime.mjs)：`app.use(NexaUI)` 后 SSR 渲染**全部 11 个组件**。
7. 结束后自动清理临时工程与 tarball。

**任一环节失效，本地与门禁得到一致的失败结果**，无需通读日志即可定位到具体观察点。

## 4. 边界：本题不实际发布

- **不发布到 npm**：仓库内没有、也不应加入发布凭据（npm token）。CI 的 `permissions: contents: read`，只做校验，从不 `npm publish`。
- **不依赖外部托管构建**：所有阶段在本机 / CI runner 上完成，不调用远程构建服务。
- **发布物只读校验**：`verify:pack` 用 `npm pack` 生成临时 tarball 做本地消费验证，跑完即删；正式发布动作（版本号、tag、`npm publish`）不在本题范围内。
- **公开边界收紧**：接入方只能经 `nexa-ui`、`nexa-ui/style.css` 消费，`exports` 封装拒绝 `nexa-ui/src/...` 深路径（详见 README「发布边界」）。

## 5. 提交前自检清单

- [ ] `npm ci` 从干净状态可复现依赖。
- [ ] `npm run gate` 全绿。
- [ ] 若动了公开面：`src/index.ts`、`src/types`、文档页面+侧边栏、`verify/fixture/*`、`verify/public-api.json` 五处同步。
- [ ] 未改已有组件 API、未扩大组件功能。
- [ ] 工作树无构建产物（`git status` 干净，`dist/` 等仍被忽略）。
