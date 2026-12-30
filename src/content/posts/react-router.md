---
author: Marshall
pubDatetime: 2026-04-12T13:28:00Z
title: "React Router"
slug: react-router
featured: false
draft: false
tags:
  - React
description: "SPA 里点链接不刷新整页、URL 还能分享和前进后退，靠的是客户端路由。React Router v6 的 createBrowserRouter 配置、动态片段、布局路由和嵌套路由怎么配。"
---

单页应用只有一个 HTML 文件，页面之间的切换全靠 JS 渲染。但是 URL 不能不变：用户要分享链接、要按后退按钮、刷新后要停在当前页面。客户端路由做的就是把 URL 和组件树同步起来，URL 变了换组件，页面不重新加载。React Router 是 React 上做这件事的库，下面按 v6 的写法讲。

## 四种 Router 怎么选

选哪种 Router 取决于 URL 存在哪。BrowserRouter 用 HTML5 history API，URL 是正常的 `/teams/real`，现代浏览器都支持，普通 Web 应用就用它。HashRouter 把路径放在 `#` 后面，`/#/teams/real`，好处是不需要服务端配合，静态托管或者 file 协议打开的页面只能用它，代价是 URL 难看、SEO 基本没法做。MemoryRouter 把历史存在内存里，地址栏不变，测试和 React Native 这类没有地址栏的环境用它。StaticRouter 给服务端渲染用，每个请求只有一个 URL，位置不需要变。

判断其实很简单：能控制服务端配置就用 BrowserRouter，控制不了、刷新会 404 又改不了配置的才退到 HashRouter。BrowserRouter 的坑也在这里，服务端必须把所有路径都回退到 index.html，不然用户在 `/teams/real` 刷新直接 404，这不是前端代码能修的。

## createBrowserRouter 配置路由

v6.4 之后推荐数据路由的写法：createBrowserRouter 接收路由配置数组，RouterProvider 把它挂到应用上。下面的代码是一个带子路由的最小配置：

```jsx
import * as React from "react";
import * as ReactDOM from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import Root, { rootLoader } from "./routes/root";
import Team, { teamLoader } from "./routes/team";

const router = createBrowserRouter([
  {
    path: "/",
    element: <Root />,
    loader: rootLoader,
    children: [
      {
        path: "team",
        element: <Team />,
        loader: teamLoader,
      },
    ],
  },
]);

ReactDOM.createRoot(document.getElementById("root")).render(
  <RouterProvider router={router} />
);
```

可以看出路由就是一棵配置树，每个节点有 path、element，还可以挂 loader 在渲染前拉数据、errorElement 兜底报错。旧写法是 `<BrowserRouter><Routes><Route /></Routes></BrowserRouter>` 的 JSX 配置，功能上少了 loader、action 这类数据 API。新项目用 createBrowserRouter，老项目没用到数据 API 的话 JSX 写法也能继续跑，不用为了换而换。

部署在子目录下的时候传 basename，比如应用托管在服务器的 `/my-app` 下：

```js
const router = createBrowserRouter(routes, { basename: "/my-app" });
```

设置之后所有链接自动带上这个前缀，路由匹配时也会先把前缀剥掉。basename 写错的表现是页面能打开但所有链接都跳错，排查时先看这个。

## path 的三种特殊片段

普通 path 是静态匹配，实际项目里有三种变形。

动态片段以 `:` 开头，匹配到的值作为参数传给 loader 和组件。下面的代码里 `/teams/hotspur` 和 `/teams/real` 都匹配同一条路由：

```jsx
<Route
  path="/teams/:teamId"
  loader={({ params }) => {
    console.log(params.teamId); // "hotspur"
  }}
  element={<Team />}
/>;

function Team() {
  let params = useParams();
  console.log(params.teamId); // "hotspur"
}
```

多个动态片段也可以，比如 `/c/:categoryId/p/:productId`，params 里两个都有。但是动态片段必须是完整的一段，不能和静态文本拼在一起：`/teams-:teamId` 不行，`/:category--:productId` 也不行，想表达这种 URL 只能用一个片段接住再自己拆字符串。

可选片段在段尾加 `?`，这一段可有可无。语言前缀是典型场景：

```jsx
<Route
  // 匹配 /categories、/en/categories、/fr/categories
  path="/:lang?/categories"
  element={<Categories />}
/>;
```

这个时候 params.lang 可能是 undefined，组件里取值要兜底，别直接拿去拼请求。

Splats 以 `/*` 结尾，匹配后面所有内容，包括斜杠，文件路径这种层级不定的 URL 用它：

```jsx
<Route
  // 匹配 /files、/files/one、/files/one/two/three
  path="/files/*"
  element={<Files />}
/>;

// 组件里 params["*"] 拿到 "one/two" 这样的剩余路径
```

Splats 也常用来做 404 兜底，`path="*"` 放在最后接住所有没匹配上的 URL。注意顺序不重要，React Router 按匹配程度排序，静态段优先于动态段，动态段优先于 splat，不像 v5 那样谁先写谁赢。

## 布局路由和索引路由

很多页面共享同一套外壳：顶栏、侧边栏不变，中间内容换。布局路由就是干这个的，省略 path，它只参与 UI 嵌套，不往 URL 里加段，子路由渲染在它的 Outlet 里：

```jsx
<Route
  element={
    <div>
      <h1>Layout</h1>
      <Outlet />
    </div>
  }
>
  <Route path="/" element={<h2>Home</h2>} />
  <Route path="/about" element={<h2>About</h2>} />
</Route>
```

访问 `/about` 时 Layout 和 About 一起渲染，About 出现在 Outlet 的位置。忘了写 Outlet 是常见坑：路由匹配上了、URL 也对，页面就是一片空白，因为子路由没地方渲染。

索引路由解决的是父路径本身显示什么。下面的配置里访问 `/teams/firebirds` 渲染 Team，访问 `/teams` 时没有子路由匹配，Outlet 本来是空的，index 路由就是填这个空的默认子路由：

```jsx
<Route path="teams" element={<Teams />}>
  <Route path=":teamId" element={<Team />} />
  <Route path="new" element={<NewTeamForm />} />
  <Route index element={<LeagueStandings />} />
</Route>
```

父级有持久导航、内容区不能空着的页面都需要 index 路由；父路径直接重定向到某个子页面的场景也可以不写 index，改用 Navigate 跳转，看产品想要 URL 停在 `/teams` 还是 `/teams/new`。

## 嵌套路由

children 把 URL 的层级和布局层级对齐，URL 的每一段决定一层布局和它的数据依赖。下面的代码里 login、logout 共用 AuthLayout，dashboard 有自己的 loader：

```js
createBrowserRouter([
  {
    path: "/",
    element: <Root />,
    children: [
      { path: "contact", element: <Contact /> },
      {
        path: "dashboard",
        element: <Dashboard />,
        loader: ({ request }) =>
          fetch("/api/dashboard.json", { signal: request.signal }),
      },
      {
        element: <AuthLayout />,
        children: [
          { path: "login", element: <Login />, loader: redirectIfUser },
          { path: "logout", action: logoutUser },
        ],
      },
    ],
  },
]);
```

子路由的 path 不带开头斜杠，是相对父路径拼的。写成 `/login` 就变成绝对路径，嵌套关系还在但是 URL 对不上，这个错误很隐蔽，页面空白时先检查子 path 有没有多写斜杠。loader 里的 request.signal 值得用上，导航切换时上一个请求自动取消，不会回来覆盖新页面的数据。

## 导航：Link 和 navigate

导航有两种方式。Link 是主要方式，点击时 React Router 阻止浏览器默认跳转，往历史栈里推一条新记录，重新匹配渲染。它渲染出来还是一个 `<a href>`，键盘聚焦、右键新标签打开这些默认行为都保留。嵌套路由里 Link 支持相对路径，`to=".."` 回上一级，`to="edit"` 在当前路径下拼，不用手写完整 URL。

编程式导航用 useNavigate，签名有两种：传路径，或者传数字在历史栈里移动。

```js
const navigate = useNavigate();

navigate("/teams/real"); // 跳到指定路径
navigate("/login", { replace: true }); // 替换当前记录，后退回不来
navigate(-1); // 等同于按后退按钮
```

怎么选其实看触发方式：用户点得着的入口用 Link，语义对、无障碍也对；提交表单成功后跳转、登录过期踢回登录页这种逻辑触发的用 navigate。把按钮的 onClick 里写 navigate 去模拟链接是反模式，右键新开、复制链接全失效。

replace 这个选项容易漏：登录成功后跳首页如果不用 replace，用户按后退又回到登录页，再点登录又跳走，历史栈里来回打转。凡是「这个页面不该再回来」的跳转都加 replace。

最后是边界：React Router 管的是 URL 到组件的映射和导航时的数据加载，页面内部的状态、表单校验、权限判断的业务逻辑它不管。loader 里做登录检查和重定向是合适的，但是把整个应用的状态都塞进路由参数就是另一回事了，刷新能恢复不等于应该全放 URL，能分享的放 URL，其余的放状态管理。
