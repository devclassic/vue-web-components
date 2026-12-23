# vue-web-components

基于 **Vue 3 + Vite** 的通用 Web Components 模板项目：用 Vue 单文件组件开发界面，再通过 `defineCustomElement` 把组件注册成浏览器原生自定义元素，最终打包成一个可被任意页面引入的 ES Module 产物。

- **开发时**：`index.html` + `src/main.js` 是一条带路由的普通 Vue SPA，方便本地调试。
- **构建时**：切换到 Vite 库模式（lib mode），入口为 `src/components.js`，输出带内联样式、可独立部署的 Web Component 产物到 `dist/`。

## 技术栈

- Vue 3（`defineCustomElement`）
- Vue Router 5（Hash 模式，路由懒加载）
- Vite 8（开发服务器 + 库模式构建）
- Terser（JS 压缩）、esbuild（CSS 压缩）
- Prettier（代码格式化）

## 目录结构

```text
vue-web-components/
├── index.html                  # 开发入口（pnpm dev 时加载，仅本地 SPA 预览）
├── demo.html                   # 构建产物演示页，加载 dist/index.js
├── vite.config.js              # Vite 配置：插件、base、环境变量、lib 构建
├── .prettierrc                 # Prettier 格式化规则
├── pnpm-workspace.yaml         # 允许 esbuild 执行构建脚本
├── .gitignore                  # 忽略 .workbuddy / node_modules / dist / pnpm-lock.yaml
└── src/
    ├── main.js                 # 开发入口：以普通 SPA 方式挂载 App
    ├── components.js           # 构建入口：注册 <x-app> 与 <x-hello>
    ├── App.vue                 # 根组件：导航 + RouterView + 全局样式
    ├── components/
    │   └── hello/Hello.vue     # 独立组件示例（注册为 <x-hello>）
    ├── router/
    │   └── index.js            # 路由配置（hash 模式，视图懒加载）
    └── views/
        ├── home/Home.vue       # 首页示例视图
        └── about/About.vue     # 关于页示例视图
```

## 快速开始

```bash
# 安装依赖
pnpm install

# 启动开发服务器（浏览器打开 Vite 输出的地址，查看 SPA 形式的 <x-app> 页面）
pnpm dev

# 构建 Web Components 产物（输出到 dist/，构建前会清空 dist/）
pnpm build

# 用 Prettier 格式化整个项目
pnpm format
```

> 模板没有内置 `preview` 脚本。构建完成后如需查看产物效果，在**项目根目录**启动任意静态服务器（例如 `pnpm dlx serve .`），再访问 `demo.html`；直接用 `file://` 打开会因 ES Module 的 CORS 限制失败。

## 工作原理

### 开发模式

`index.html` 加载 `src/main.js`，以常规方式 `createApp(App).use(router).mount('#app')` 挂载，得到可热更新的 SPA 环境。

### 构建模式

`vite.config.js` 中 `build.lib.entry` 指向 `src/components.js`：

1. `components.js` 引入 `App.vue`、`Hello.vue` 以及路由实例；
2. `defineCustomElement(App, { configureApp })` 把 `vue-router` 注入 `<x-app>` 实例，`defineCustomElement(Hello)` 注册 `<x-hello>`；
3. 通过 `customElements.define('x-app', ...)`、`customElements.define('x-hello', ...)` 完成注册。

`@vitejs/plugin-vue` 开启了 `customElement: true`，所有 `.vue` 的 `<style>` 都会编译为 CSS 字符串随组件打包，由 Vue 在创建 Shadow Root 时注入。因此构建产物**只有 JS，没有独立的 `index.css`**。

构建产物位于 `dist/`：

| 文件                             | 说明                                           |
| -------------------------------- | ---------------------------------------------- |
| `index.js`                       | ES Module 入口：组件注册、内联样式、运行时代码 |
| `_plugin-vue_export-helper-*.js` | Vue 运行时等公共依赖，被入口 chunk 引用        |
| `Home-*.js` / `About-*.js`       | 懒加载路由视图对应的异步 chunk                 |

## 在宿主页面中使用

把整个 `dist/` 目录部署到静态服务器或 CDN，在任意 HTML 页面中引入 `index.js`：

```html
<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <script type="module" src="./dist/index.js"></script>
  </head>
  <body>
    <x-hello></x-hello>
    <x-app></x-app>
  </body>
</html>
```

项目根目录的 `demo.html` 就是一份可直接参考的示例。

使用注意：

- **不需要单独引入 CSS 文件**：样式已内联进组件并注入 Shadow DOM；但宿主页面的全局样式同样**不会**穿透进组件内部，组件样式应写在各 `.vue` 的 `<style>` 中。
- **自定义元素不能自闭合**：必须写 `<x-hello></x-hello>`、`<x-app></x-app>`。HTML 解析器不支持非 void 元素自闭合，写成 `<x-hello />` 会把后面的元素吞成它的 light DOM 子节点，而 Shadow DOM 没有 `<slot>`，导致画面上只显示第一个组件。
- **部署路径**：`base: './'` 让产物内部通过相对路径加载异步 chunk，`dist/` 整体放子路径也能工作；宿主页面引用 `index.js` 的路径按实际位置调整即可。
- **路由**：使用 `createWebHashHistory`，通过地址栏 hash 切换页面，不干扰宿主页面的路径路由。
- **多实例**：可重复写多个 `<x-app></x-app>`，但它们共享同一份模块与同一个 router 单例，路由状态会联动；如果需要彼此独立，应改成工厂函数为每个实例创建 router。
- **Demo 位置**：`dist/` 每次构建前会被清空，不要把测试页放进 `dist/`，留在根目录（如 `demo.html`）或部署到别处。

## 扩展新的 Web Component

**1. 扩展 `<x-app>` 内部页面**（适合整站挂件）

在 `src/views/` 下新增 `.vue` 视图，并在 `src/router/index.js` 的 `routes` 中登记；`components.js` 无需改动。

**2. 注册独立的自定义元素**（适合零散 UI 组件）

按 `src/components/<name>/<Name>.vue` 的约定新增组件，并在 `src/components.js` 注册：

```js
import { defineCustomElement } from 'vue'
import MyWidget from './components/widget/MyWidget.vue'

customElements.define('my-widget', defineCustomElement(MyWidget))
```

之后宿主页面即可使用 `<my-widget></my-widget>`。

**3. 仅部分组件走自定义元素模式**（可选）

当前 `customElement: true` 是全局开关；若希望普通 SPA 内某些组件仍把样式抽取为 CSS 文件，可改用：

```js
vue({ customElement: /\.ce\.vue$/ })
```

然后把自定义元素组件命名为 `Foo.ce.vue`。

## 配置说明

`vite.config.js` 关键项：

- **`plugins: [vue({ customElement: true })]`**：所有 `.vue` 以自定义元素模式编译，样式内联注入 Shadow Root。
- **`base: './'`**：产物使用相对路径，便于部署到任意目录。
- **`define`**：把 `process.env.NODE_ENV` 固定为 `'production'`，并用 `process.env` 空对象兜底，避免浏览器环境访问 `process` 报错。
- **`build.minify: 'terser'`**：JS 用 Terser 压缩并移除注释；`cssMinify: 'esbuild'` 压缩 CSS。
- **`build.lib`**：入口 `src/components.js`，仅输出 `es` 格式，文件名 `index`。
- **`build.rolldownOptions.external: []`**：不把任何依赖标为 external，Vue 运行时等一并打入产物，宿主页面无需额外安装依赖。

代码风格由 `.prettierrc` 约定：单引号、无分号、打印宽度 100、箭头函数单参数省略括号、`.vue` 的 `<script>`/`<style>` 内容缩进等。注意 `pnpm format` 执行 `prettier -w .`，Prettier 默认不读取 `.gitignore`，会连 `dist/` 一起格式化；如不想格式化产物，可添加 `.prettierignore` 写入 `dist`。

## 常见问题

**Q：样式不生效？**
检查 `vite.config.js` 是否保留了 `vue({ customElement: true })`，以及宿主页面是否错误地引用了早已不存在的 `index.css`（例如写成了 `type="style"` 的 `<link>`）。样式现在随 `index.js` 内联注入，无需外部 CSS。

**Q：写了两个自定义元素，只渲染第一个？**
几乎都是自闭合标签导致的，改成完整开闭标签即可（见上文“自定义元素不能自闭合”）。

**Q：构建后 `dist/` 里的 `index.html` 不见了？**
`vite build` 会清空输出目录，属正常行为；构建产物只包含 JS 与异步 chunk，Demo 页请放在根目录。

## 许可

内部模板项目，未指定开源协议。
