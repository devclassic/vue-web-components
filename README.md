# vue-web-components

基于 **Vue 3 + Vite** 的通用 Web Components 模板项目。核心思路是：用 Vue 单文件组件开发界面，再通过 `defineCustomElement` 把组件注册成浏览器原生自定义元素（Custom Element），最终打包成一个可被任意页面引入的 ES Module 产物。

开发时是一条带路由的普通 Vue SPA（方便本地预览、调试）；构建时切换为库模式（lib mode），只输出可复用的 Web Component（样式随组件自动注入 Shadow DOM）。

## 技术栈

- Vue 3（`defineCustomElement`）
- Vue Router（Hash 模式）
- Vite（开发服务器 + 库模式构建）
- Terser（JS 压缩）、esbuild（CSS 压缩）
- Prettier（代码格式化）

## 目录结构

```text
vue-web-components/
├── index.html              # 开发入口（仅本地预览用）
├── demo.html               # 构建产物演示页（引用 dist/index.js）
├── vite.config.js          # Vite 配置：插件、base、环境变量、lib 构建
├── .prettierrc             # Prettier 代码格式化规则
├── pnpm-workspace.yaml     # 允许 esbuild 执行构建脚本
└── src/
    ├── main.js             # 开发入口：以普通 SPA 方式挂载 App
    ├── components.js       # 构建入口：注册 <x-app>、<x-hello> 自定义元素
    ├── App.vue             # 根组件：导航 + RouterView + 全局样式
    ├── components/
    │   └── hello/Hello.vue # 独立组件示例（注册为 <x-hello>）
    ├── router/
    │   └── index.js        # 路由配置（hash 模式，路由组件懒加载）
    └── views/
        ├── home/Home.vue   # 首页示例视图
        └── about/About.vue # 关于页示例视图
```

## 快速开始

```bash
# 安装依赖
pnpm install

# 启动开发服务器
pnpm dev

# 构建 Web Components 产物（输出到 dist/）
pnpm build

# 用 Prettier 格式化整个项目
pnpm format
```

> 模板未内置 `preview` 脚本，如需预览构建产物，可在本地静态服务器中打开 `dist/`，或临时执行 `pnpm exec vite preview`。

## 工作原理

### 开发模式

`index.html` 加载 `src/main.js`，用常规方式 `createApp(App).use(router).mount('#app')` 挂载，得到一个可热更新的 SPA 环境。

### 构建模式

`vite.config.js` 中 `build.lib.entry` 指向 `src/components.js`：

1. `components.js` 引入 `App.vue` 与 `Hello.vue`；
2. 用 `defineCustomElement(App, { configureApp })` 创建自定义元素类，并通过 `configureApp` 把 `vue-router` 注入到每个组件实例；
3. 调用 `customElements.define('x-app', XApp)` 和 `customElements.define('x-hello', XHello)` 完成注册。

由于 `@vitejs/plugin-vue` 开启了 `customElement: true`，`.vue` 中的 `<style>` 会编译成 CSS 字符串随组件打包，由 Vue 在创建 Shadow Root 时注入，不再产出独立的 `index.css`。

构建产物位于 `dist/`：

| 文件                             | 说明                                                       |
| -------------------------------- | ---------------------------------------------------------- |
| `index.js`                       | ES Module 入口，包含组件注册代码、样式及运行时代码         |
| `_plugin-vue_export-helper-*.js` | Vue 运行时等公共依赖，被入口 chunk 引用                    |
| `Home-*.js` / `About-*.js`       | 懒加载路由组件对应的异步 chunk                             |

## 在宿主页面中使用

构建完成后，把整个 `dist/` 目录部署到静态服务器（或 CDN），在任意 HTML 页面中引入：

```html
<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
  </head>
  <body>
    <x-hello></x-hello>
    <x-app></x-app>
    <script type="module" src="./dist/index.js"></script>
  </body>
</html>
```

项目根目录的 `demo.html` 就是一份可直接打开的示例（需通过 HTTP 服务访问，不能直接 `file://` 打开）。

注意事项：

- 组件默认渲染在 Shadow DOM 中，样式随组件内联注入，**不需要再单独引入 CSS 文件**（构建产物中也已没有 `index.css`）。也正因如此，宿主页面的全局样式不会穿透进组件内部，组件样式需写在各自的 `.vue` 中。
- 自定义元素标签不要写成自闭合形式，应写 `<x-hello></x-hello>`，避免 HTML 解析异常。
- `vite.config.js` 设置了 `base: './'`，产物内部使用相对路径引用异步 chunk，因此 `dist/` 整体部署即可，放在子路径下也能正常工作；但宿主页面引入 `index.js` 的路径需要按实际部署位置调整。
- 路由使用 `createWebHashHistory`，切换的是地址栏 hash，不会干扰宿主页面的路径路由。
- 页面中如需插入多个实例，直接重复写 `<x-app></x-app>` 即可（它们共享同一份模块与路由实例）。
- `dist/` 会在每次构建前被清空，不要把 Demo 页面放在 `dist/` 里，建议使用根目录的 `demo.html` 或另行部署。

## 扩展新的 Web Component

有两种常见做法：

**1. 继续扩展 `<x-app>` 内部页面（推荐用于整站挂件）**

在 `src/views/` 下新增 `.vue` 视图，并在 `src/router/index.js` 的 `routes` 中登记；`components.js` 无需改动。

**2. 注册独立的自定义元素（推荐用于零散 UI 组件）**

在 `src/components.js` 中新增注册：

```js
import { defineCustomElement } from 'vue'
import MyWidget from './components/MyWidget.vue'

customElements.define('my-widget', defineCustomElement(MyWidget))
```

之后宿主页面就可以直接使用 `<my-widget></my-widget>`。

## 配置说明

`vite.config.js` 关键项：

- **`base: './'`**：构建产物使用相对路径，便于部署到任意目录。
- **`define`**：把 `process.env.NODE_ENV` 固定为 `'production'`，并用 `process.env` 空对象兜底，避免浏览器环境访问 `process` 报错。
- **`plugins: [vue({ customElement: true })]`**：让所有 `.vue` 以自定义元素模式编译，样式内联进组件并在 Shadow Root 中注入。
- **`build.minify: 'terser'`**：JS 使用 Terser 压缩并移除注释；`cssMinify: 'esbuild'` 压缩 CSS。
- **`build.lib`**：入口 `src/components.js`，仅输出 `es` 格式，文件名 `index`。
- **`build.rolldownOptions.external: []`**：不把任何依赖标记为 external，Vue 运行时等一并打入产物，宿主页面无需额外安装依赖。

代码风格由 `.prettierrc` 统一约定：单引号、无分号、打印宽度 100、Arrow 函数省略单参数括号、`.vue` 的 `<script>`/`<style>` 内容缩进等，提交前可执行 `pnpm format` 一键格式化。

## 许可

内部模板项目，未指定开源协议。
