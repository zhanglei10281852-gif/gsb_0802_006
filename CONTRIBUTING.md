# 贡献指南

本文档面向 Nexa UI 的开发者和发布负责人，说明日常开发、质量检查、发布前验证的完整流程，以及本仓库当前的发布边界。

## 前置条件

| 工具 | 版本 | 说明 |
| ---- | ---- | ---- |
| Node.js | >= 20.0.0 | 推荐 20.x LTS；`.nvmrc` 锁定为 20 |
| npm | >= 10.0.0 | 必须使用 npm（不使用 yarn/pnpm），以保证 lock 文件一致 |
| 操作系统 | Windows / macOS / Linux | CI 在 ubuntu-latest 和 windows-latest 上运行 |

首次克隆仓库后：

```bash
npm ci
```

> **必须使用 `npm ci`**，不要使用 `npm install`。`npm ci` 会严格按照 `package-lock.json` 安装，删除任何不在 lock 文件中的包，保证团队和 CI 环境完全一致。

## 日常开发

### 启动开发预览

```bash
npm run dev
# → http://127.0.0.1:3000
```

开发服务器加载 [src/App.vue](file:///e:/newGsb/questions/GSB-006/Steve/src/App.vue)，该页面展示全部 11 个组件的实际使用效果。修改 `src/` 下的组件文件会自动热更新。

### 启动文档站点

```bash
npm run docs:dev
# → http://127.0.0.1:3001
```

修改 [docs/](file:///e:/newGsb/questions/GSB-006/Steve/docs) 下的 Markdown 文件会实时刷新。

### 添加或修改组件

每个组件位于 `src/components/<ComponentName>/` 目录，必须包含：

| 文件 | 作用 |
| ---- | ---- |
| `N<Name>.vue` | 组件实现（`<script setup lang="ts">`） |
| `N<Name>.test.ts` | Vitest + Testing Library 单元测试 |
| `index.ts` | 导出组件（`export { NXxx }` 和 `export default NXxx`） |
| `types.ts` | 组件专属类型（仅当类型需要被消费者导入时） |

修改组件后需要同步更新的地方：

1. **导出**：在 [src/index.ts](file:///e:/newGsb/questions/GSB-006/Steve/src/index.ts) 中添加 import 和命名导出，并注册到插件的 `components` 映射中。
2. **文档**：在 [docs/components/](file:///e:/newGsb/questions/GSB-006/Steve/docs/components) 下创建或更新对应 `.md` 文件，并在 [docs/.vitepress/config.ts](file:///e:/newGsb/questions/GSB-006/Steve/docs/.vitepress/config.ts) 的 sidebar 中添加链接。
3. **演示页**：在 [src/App.vue](file:///e:/newGsb/questions/GSB-006/Steve/src/App.vue) 中添加组件使用示例。
4. **类型**：如果组件需要被外部引用的公共类型，在组件目录的 `types.ts` 中定义并从 [src/index.ts](file:///e:/newGsb/questions/GSB-006/Steve/src/index.ts) 导出。

### 组件命名约定

- 组件文件和导出名使用 `N` 前缀：`NButton`、`NInput`、`NModal` 等。
- Props 使用 camelCase，事件使用 kebab-case（模板中）或 camelCase（JS 中）。
- 不修改已有组件的 Props/Events/Slots 签名以保证向后兼容。

## 质量检查

### 单次完整门禁

提交 PR 前，运行与 CI 完全相同的命令：

```bash
npm run verify
```

该命令按顺序执行以下五步，任一失败立即中断：

| 步骤 | 命令 | 检查内容 |
| ---- | ---- | -------- |
| 1 | `npm run typecheck` | TypeScript 类型检查（vue-tsc，strict 模式） |
| 2 | `npm test` | 112 个单元测试（Vitest + Testing Library + jsdom） |
| 3 | `npm run build` | 组件库构建（ESM + CJS + d.ts + CSS） |
| 4 | `npm run docs:build` | VitePress 文档静态构建 |
| 5 | `npm run verify:consumer -- --skip-build` | 打包并在临时消费者项目中安装验证 |

### 分步检查

开发过程中可以单独运行某一步以快速定位问题：

```bash
npm run typecheck       # 类型检查
npm test                # 全量测试
npm run test:watch      # 监听模式测试
npm run build           # 构建组件库
npm run docs:build      # 构建文档
npm run verify:consumer # 完整消费者验证（自行构建）
```

### 测试要求

- 每个组件必须有对应的 `.test.ts` 文件。
- 测试使用 `@testing-library/vue`，以用户视角查询元素（`getByRole`、`getByText` 等），不依赖内部实现细节。
- 测试文件中不要引入 UnoCSS 或 `@vueuse/motion`——测试初始化文件 [src/test-setup.ts](file:///e:/newGsb/questions/GSB-006/Steve/src/test-setup.ts) 已全局注册 MotionPlugin，Vitest 配置中 `css: false` 跳过样式处理。
- 运行测试时出现的 `Not implemented: navigation` 警告来自 jsdom 对 `<a>` 标签导航的限制，不影响测试结果。

## 发布前验证

发布负责人在执行任何发布操作前，必须从干净状态完成以下验证：

### 1. 干净安装

```bash
# 删除本地依赖和构建产物
rm -r node_modules
rm -r dist
del *.tgz

# 从 lock 文件重新安装
npm ci
```

### 2. 运行完整门禁

```bash
npm run verify
```

确认输出结尾为 `结果: 10/10 通过`。

### 3. 检查公开边界一致性

确认以下四项描述的是同一组公开能力：

| 检查项 | 文件/命令 | 应包含 |
| ------ | --------- | ------ |
| 源码导出 | [src/index.ts](file:///e:/newGsb/questions/GSB-006/Steve/src/index.ts) | 11 个组件 + 5 个公共类型 |
| 类型声明 | `dist/index.d.ts`（build 后） | 11 个 `export declare const` + 5 个 `export declare type/interface` |
| 文档侧边栏 | [docs/.vitepress/config.ts](file:///e:/newGsb/questions/GSB-006/Steve/docs/.vitepress/config.ts) | 11 个组件文档链接 |
| 发布物 | `npm pack --dry-run` | 仅含 `dist/`（6 文件）+ README.md + package.json，共 8 文件 |

快速核对命令：

```bash
# 检查类型声明中的组件数
findstr "export declare const" dist/index.d.ts

# 检查发布物内容
npm pack --dry-run
```

### 4. 检查样式入口

消费者通过 `import "nexa-ui/style.css"` 引入样式。确认：

- [package.json](file:///e:/newGsb/questions/GSB-006/Steve/package.json) 的 `exports["./style.css"]` 指向 `./dist/style.css`。
- `dist/style.css` 包含设计令牌（`--nexa-primary-500` 等）、UnoCSS 工具类（`.bg-primary-600` 等）和内联图标（`.i-mdi-*`）。

### 5. 检查依赖锁定

- `package.json` 中所有 `devDependencies` 使用精确版本（无 `^` 或 `~`，peerDependencies 除外）。
- `package-lock.json` 已提交且与 `package.json` 同步（`npm ci` 不报错即说明同步）。
- `.nvmrc`、`package.json` 的 `engines.node` 和 CI 的 `node-version` 均指向 Node 20。

## 发布边界（重要）

**本仓库当前未配置任何实际发布流程。** 具体来说：

- **没有 npm publish 步骤**：CI 工作流 [.github/workflows/ci.yml](file:///e:/newGsb/questions/GSB-006/Steve/.github/workflows/ci.yml) 只运行 `npm ci && npm run verify`，不执行 `npm publish`。
- **没有 npm token 或发布凭据**：CI 不使用任何 `secrets`，不配置 `NODE_AUTH_TOKEN`。
- **没有版本自动升级**：`package.json` 的 `version` 字段需手动修改，不使用 changesets 或 semantic-release。
- **`prepublishOnly` 脚本存在但仅执行构建**：它保证 `npm publish` 前产物是新鲜的，但不会自动触发发布。
- **`npm pack` 可在本地生成 tarball**：用于消费者验证和离线审查，但不会推送到任何 registry。

如需正式发布到 npm，发布负责人需要：

1. 手动更新 `package.json` 中的 `version`（遵循 semver）。
2. 本地运行 `npm run verify` 确认全部门禁通过。
3. 运行 `npm pack` 本地审查 tarball 内容。
4. 使用具备发布权限的 npm 账号执行 `npm publish`（此步骤不在本仓库自动化范围内）。

## CI 工作原理

CI 配置位于 [.github/workflows/ci.yml](file:///e:/newGsb/questions/GSB-006/Steve/.github/workflows/ci.yml)：

- 触发条件：push 到 main/master、向 main/master 发起 PR。
- 运行矩阵：`ubuntu-latest` 和 `windows-latest`，Node.js 20。
- 步骤：checkout → setup-node（含 npm 缓存）→ `npm ci` → `npm run verify`。
- 不使用 Docker、不调用外部服务、不发布产物。

CI 与本地执行的是**同一条命令**（`npm run verify`），不存在 CI 专属检查。如果 CI 失败但本地通过，先执行 `npm ci` 清除本地依赖漂移后重试。

## 目录结构速查

```
src/
├── components/          # 11 个组件（每个独立目录）
├── composables/         # 组合式函数（useId）
├── styles/
│   ├── index.css        # CSS Reset
│   └── variables.css    # 设计令牌（CSS 变量）
├── types/index.ts       # 公共类型（Size/Variant/Status/Position）
├── utils/index.ts       # 工具函数（cn）
├── App.vue              # 开发预览页（不发布）
├── main.ts              # 开发服务器入口（不发布）
├── test-setup.ts        # Vitest 全局初始化（不发布）
└── index.ts             # 组件库打包入口（公开 API）

docs/                    # VitePress 文档（不发布到 npm）
scripts/
└── verify-consumer.mjs  # 本地消费者验证脚本
.github/workflows/ci.yml # CI 门禁
```

## 常见问题

### 修改了组件但类型检查报错

- 检查 Props 接口是否与模板中使用的属性一致。
- 如果新增了需要导出的类型，确认已在 `src/index.ts` 中导出。
- 路径别名 `@/` 指向 `src/`，在 [tsconfig.json](file:///e:/newGsb/questions/GSB-006/Steve/tsconfig.json) 和 [vite.config.ts](file:///e:/newGsb/questions/GSB-006/Steve/vite.config.ts) 中均有配置。

### 新增图标不显示

- UnoCSS 图标通过 `presetIcons` 加载，图标集在 [uno.config.ts](file:///e:/newGsb/questions/GSB-006/Steve/uno.config.ts) 的 `collections` 中配置。
- 当前已配置 `mdi`（Material Design Icons）和 `carbon`（Carbon Icons）。
- 如需新图标集，安装对应的 `@iconify-json/<name>` 包并在 `collections` 中注册。

### 消费者验证失败

- 参见 [README.md](file:///e:/newGsb/questions/GSB-006/Steve/README.md) 的"消费者验证失败"排查章节。
- 最常见原因是 `dist/` 不完整或 `exports` 字段被意外修改。
