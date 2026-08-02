# Nexa UI 贡献者交接说明

本文是可执行的交接文档：所有命令在 Windows（PowerShell / pwsh）与 CI 门禁中行为一致，任何一步失败都会以相同方式在本地和门禁中变红。环境要求与排错细节见 [README.md](./README.md)，本文聚焦流程与边界。

## 0. 一次性准备

```bash
node -v      # 必须 >= 20（.npmrc engine-strict 会强制拦截）
npm ci       # 唯一的依赖安装方式；不要用 npm install 替代
```

依赖完全由 `package-lock.json` 锁定。`npm ci` 会删除并重建 `node_modules`，任何机器得到同一结果。

## 1. 日常开发

| 目的 | 命令 | 产物/地址 |
| ---- | ---- | --------- |
| 组件开发预览 | `npm run dev` | http://localhost:3000 |
| 文档站点 | `npm run docs:dev` | http://localhost:3001 |
| 改动时跑测试 | `npm run test:watch` | — |

约束：

- 新组件放在 `src/components/<Name>/`，沿用 `N<Name>.vue` + `index.ts` + `N<Name>.test.ts` 结构，并在 `src/index.ts` 注册导出；不要改变现有 11 个组件的名称与 props/emits 约定。
- 代码中只允许使用 `uno.config.ts` 已声明的设计色板（primary/surface/success/warning/error/info）与 `nexa-*` 快捷类；新增设计 token 时同步更新 `src/styles/variables.css` 和 `uno.config.ts` 两处，二者必须保持一致。

## 2. 提交前质量检查

```bash
npm run verify
```

依次执行 5 项检查，首败即停——这与 CI 门禁（`.github/workflows/ci.yml`）的步骤和命令逐字相同：

| 顺序 | 命令 | 阻断的失败 |
| ---- | ---- | ---------- |
| 1 | `npm run typecheck` | 类型错误（vue-tsc，含 SFC） |
| 2 | `npm run test` | 组件行为回归（112 个用例） |
| 3 | `npm run build` | 组件库构建失败（ES/UMD/.d.ts/style.css） |
| 4 | `npm run docs:build` | 文档构建失败 |
| 5 | `npm run test:package` | 打包后消费失败（见下节） |

CI 红在哪一步，本地就跑同一条命令复现；不要只跑 `test` 就提交。

## 3. 发布前验证（交给发布负责人前必做）

`npm run test:package` 是发布物质量的最终守门，全程本地、不发布 npm：

1. 重新构建并 `npm pack` 出 tgz，断言发布物只含 `dist/` + `package.json` + `README.md`（无 src/、docs/、演示页、工程配置）；
2. 断言 `dist/style.css` 同时包含设计变量、UnoCSS 工具类、`nexa-*` 快捷类与图标（样式入口完整）；
3. 在临时消费者项目中按锁定版本安装该 tgz，验证：
   - `nexa-ui` / `nexa-ui/style.css` 解析到 `dist/`，`nexa-ui/src/*` 等私有路径被拒绝；
   - 正式入口的类型导入、插件 `app.use(NexaUI)`、SFC 用法通过 vue-tsc，私有路径的类型导入被拒绝；
   - Node SSR 真实渲染组件成功，消费者 Vite 构建通过且样式进入产物。

失败时现场保留在 `.package-test/`，可直接进入该目录复现消费者视角的问题。

## 4. 发布边界（本题范围内未实际发布）

- **Nexa UI 没有发布到 npm registry**，仓库中不存在、也不应加入任何 npm token / 发布凭据 / publish 工作流。
- 当前分发方式：`npm run build && npm pack` 生成 `nexa-ui-0.1.0.tgz`，接入方以 `npm install <路径>.tgz` 安装。文档站点的「快速开始」页面对此有明确提示。
- 公开入口只有三个，由 `package.json` 的 `exports` 强制：
  - `nexa-ui`（ES/UMD + 类型，含默认插件导出与 11 个命名组件导出、公开类型 Size/Variant/Status/Position/Column）
  - `nexa-ui/style.css`
  - `nexa-ui/package.json`
- 若未来要真正发布：先在 registry 确认包名可用、补版本号与 changelog，再由有权限的负责人执行发布——这不属于本仓库当前门禁的职责范围。

## 5. 已知警告（非失败，无需处理）

- 测试中 `[Vue warn]: Failed to resolve directive: motion`：测试环境未注册 `@vueuse/motion` 指令，不影响断言结果。
- 测试中 jsdom `Not implemented: navigation`：jsdom 不支持真实跳转，面包屑链接触发，属预期。
- `npm ci` 的 deprecated 警告来自传递依赖，待上游修复。
