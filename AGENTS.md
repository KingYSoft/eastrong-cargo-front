# eBooking 前端

先遵循全局 AGENTS.md。若父目录 AGENTS.md 的项目映射明确包含本仓库，读取 `../AGENTS.md` 及其按需引用，复用已加载内容。独立检出且无匹配父入口时，遵循全局及本文件，不套用其他工作区规则。专项技能只补专业检查，不重启工程流程。

Vue 3、Vuetify 3、Vite、Pinia，业务以实际 JS/TS 文件为准。页面在 `src/pages`，组件在 `src/components`，状态在 `src/stores`，组合逻辑在 `src/composables`，接口在 `src/api`，多语言在 `src/i18n`，样式在 `src/styles`。

Node 版本遵循 package.json engines（当前 >=22.22.3），使用 Yarn。`yarn dev` 启动，`yarn test` 运行 Vitest，`yarn lint:check` 无自动修复检查，`yarn build` 包含类型检查与构建。`yarn lint` 带 --fix，仅在允许自动修复时使用并复核额外差异。环境构建按 package.json 的 `build:*` 脚本选择。行为改动运行相关测试，路由、类型、构建配置变更运行测试和构建，交付运行 lint:check 与构建及相关测试。

遵循相邻 Vue 文件和 ESLint/Prettier 配置，2 空格、单引号、无分号。组件 PascalCase，组合逻辑 useXxx，映射 mapXxx。新增非平凡行为沿用 Vitest、happy-dom、@vue/test-utils。

页面、表单、组件、状态或前后端契约任务按需读 [前端专项技能](.agents/skills/sjc-vue3-vuetify3-frontend-architect/SKILL.md)。配置使用 `.env*`，浏览器暴露字段以 `VITE_` 开头，新增配置同步无敏感值的示例。提交使用 fix:/feature: 等前缀，PR 附范围与验证，UI 改动附可用视觉证据，说明配置或部署影响。
