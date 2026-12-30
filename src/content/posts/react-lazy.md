---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "lazy"
slug: react-lazy
featured: false
draft: false
tags:
  - React
description: "Markdown 预览组件带着一整个解析库，却只有点开预览 tab 时才用。lazy 把它的代码拆出去，第一次渲染时才加载，配合 Suspense 显示等待状态。"
---

编辑器页面有个 Markdown 预览功能，预览组件带着一整个解析库，体积不小。但是大多数用户进来只是写字，根本不点预览 tab，静态 import 的话，这份代码还是会进主包，所有人首屏都要为它买单。

`lazy` 的思路其实很直接：组件的代码先不加载，等它第一次要渲染的时候再去拿。没点开预览的用户，永远不会下载那份代码。

## lazy 声明懒加载组件

`lazy(load)` 接收一个返回 Promise 的函数，通常就是动态 `import()`。下面的代码把静态导入换成懒加载声明：

```jsx
// 静态导入：代码进主包，首屏就加载
import MarkdownPreview from "./MarkdownPreview.js";

// lazy：第一次渲染时才加载
import { lazy } from "react";

const MarkdownPreview = lazy(() => import("./MarkdownPreview.js"));
```

React 不会在声明时就调用 `load`，等组件第一次被渲染才调用，然后等 Promise 解析，把解析值的 `default` 当组件渲染。可以看出被懒加载的模块必须有默认导出，这是个硬性要求。

Promise 和解析结果都会被缓存，所以 `load` 只会执行一次。之后再渲染这个组件，直接用已经加载好的代码，不会重复请求。

## 配合 Suspense 显示等待状态

代码还在下载的时候，渲染懒加载组件会进入暂停（suspend）状态。这个时候外面要包一层 `Suspense`，用 `fallback` 显示等待提示。下面的代码是编辑器里切换预览的写法：

```jsx
import { lazy, Suspense, useState } from "react";

const MarkdownPreview = lazy(() => import("./MarkdownPreview.js"));

function Editor() {
  const [showPreview, setShowPreview] = useState(false);
  return (
    <div>
      <button onClick={() => setShowPreview(!showPreview)}>
        切换预览
      </button>
      {showPreview && (
        <Suspense fallback={<p>预览加载中…</p>}>
          <MarkdownPreview />
        </Suspense>
      )}
    </div>
  );
}
```

第一次点开预览，先看到 fallback，代码下完自动换成真组件。第二次点开就直接显示了，因为模块已经缓存。其实 `Suspense` 的边界放多高也有讲究：包得太高，加载一个小组件会把整块区域换成 loading；贴着懒加载组件包，影响范围最小。

## 声明位置不能写错

`lazy` 必须声明在组件外部。下面的代码把声明写进了组件里面，是个常见错误：

```jsx
function Editor() {
  // 坑：每次渲染都创建一个新的懒加载组件
  const MarkdownPreview = lazy(() => import("./MarkdownPreview.js"));
  return <MarkdownPreview />;
}
```

每次渲染创建的都是一个新组件类型，React 会把旧的卸载、新的重新挂载，组件内部状态全部重置，输入到一半的内容直接没了。这个时候现象是状态莫名其妙丢失，排查方向还容易跑偏到状态管理上。

## 命名导出和手动加载怎么选

模块只有命名导出、没有 default 的话，要自己转一手。下面的代码把命名导出包装成 `default`：

```jsx
const MarkdownPreview = lazy(() =>
  import("./MarkdownPreview.js").then((module) => ({
    default: module.MarkdownPreview,
  }))
);
```

再来看看手动动态加载的写法：在事件回调里 `import()`，拿到组件存进 state，自己管 loading 和 error。能用，但是每个懒加载点都要重复写一遍状态处理。`lazy` 加 `Suspense` 是声明式的，等待状态交给 `fallback`，出错交给错误边界，代码少很多。手动写法只在需要精确控制加载时机、比如 hover 时预加载的时候才值得。

切分粒度上判断也简单：先按路由切，页面级代码天然独立；再切页面里的大块功能，比如编辑器、图表、地图。切得太碎，请求数上去，瀑布加载反而更慢。

最后一个坑在加载失败上。`load` 的 Promise 被拒绝时，React 会把错误抛给最近的错误边界，没有边界就还是白屏。更麻烦的是发版之后旧页面请求旧 chunk 文件，文件已经被删了，加载直接 404。这个时候错误边界的 fallback 里最好给一个刷新按钮，让用户能靠刷新拿到新版本，而不是卡在错误提示上出不去。
