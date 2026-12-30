---
author: Marshall
pubDatetime: 2026-04-12T13:27:19Z
title: "Suspense"
slug: react-suspense
featured: false
draft: false
tags:
  - React
description: "作为面试者，我将回答关于 zustand 的优势和选择理由的问题。 <Suspense> 允许在子组件完成加载前展示一个 fallback。"
---

`<Suspense>` 允许在子组件完成加载前展示一个 fallback。

React 将展示 fallback 直到 children 需要的所有代码和数据都加载完成。

```JavaScript
<Suspense fallback={<Loading />}>
  <SomeComponent />
</Suspense>
```

## Reference

### **参数**

-   `children`：真正的 UI 渲染内容。如果 `children` 在渲染中被挂起，Suspense 边界将会渲染 `fallback`。
-   `fallback`：真正的 UI 未渲染完成时代替其渲染的备用 UI，它可以是任何有效的 React 节点。fallback 通常是一个轻量的占位符，例如表示加载中的图标或者骨架屏。当 `children` 被挂起时，Suspense 将自动切换至渲染 `fallback`；当数据准备好时，又会自动切换至渲染 `children`。如果 `fallback` 在渲染中被挂起，那么将自动激活最近的 Suspense 边界。
-   在组件首次挂载前，如果组件被挂起，那么 React 将不会保留其任何状态。当组件完成加载后，React 将从头开始重新尝试渲染被挂起的组件树。
-   如果 Suspense 正在展示 React 组件树中的内容，那么当再次被挂起时，除非导致此处更新是由 `[startTransition](https://zh-hans.react.dev/reference/react/startTransition)` 或 `[useDeferredValue](https://zh-hans.react.dev/reference/react/useDeferredValue)` 引起，否则 Suspense 将展示 `fallback`。
-   如果 React 需要隐藏被再次挂起的可见内容，它将清理内容树中的 [layout effect](https://zh-hans.react.dev/reference/react/useLayoutEffect)。当内容可以被再次展示时，React 将重新触发 layout effect。这确保了测量 DOM 布局的 effect 不会在内容不可见时运行。

## 用法

### **当内容正在加载时显示** **fallback**

```JavaScript
<Suspense fallback={<Loading />}>
  <Albums />
</Suspense>
```

> **只有启用了 Suspense 的数据源才会激活 Suspense 组件，它们包括：**
>
> -   支持 Suspense 的框架如 [Relay](https://relay.dev/docs/guided-tour/rendering/loading-states/) 和 [Next.js](https://nextjs.org/docs/getting-started/react-essentials)。
> -   使用 `[lazy](https://zh-hans.react.dev/reference/react/lazy)` 懒加载组件代码。
> -   使用 `[use](https://zh-hans.react.dev/reference/react/use)` 读取 Promise 的值。
> 
> Suspense **无法** 检测在 Effect 或事件处理程序中获取数据的情况。

### **同时展示内容**

默认情况下，Suspense 内部的整棵组件树都被视为一个单独的单元。例如，即使 **只有一个** 组件因等待数据而被挂起，Suspense 内部的整棵组件树中的 **所有** 的组件都将被替换为 fallback：

### **逐步加载内容**

当一个组件被挂起时，最近的父级 `Suspense` 组件会展示 fallback。这允许你嵌套多个 `Suspense` 组件创建一个加载序列。每个 `Suspense` 边界的 fallback 都会在下一级内容可用时填充。

```JavaScript
<Suspense fallback={<BigSpinner />}>
  <Biography />
  <Suspense fallback={<AlbumsGlimmer />}>
    <Panel>
      <Albums />
    </Panel>
  </Suspense>
</Suspense>
```

加载序列将会是：

1. 如果 `Biography` 没有加载完成，`BigSpinner` 会显示在整个内容区域的位置。
2. 一旦 `Biography` 加载完成，`BigSpinner` 会被内容替换。
3. 如果 `Albums` 没有加载完成，`AlbumsGlimmer` 会显示在 `Albums` 和它的父级 `Panel` 的位置。
4. 最后，一旦 `Albums` 加载完成，它会替换 `AlbumsGlimmer`。

### **在新内容加载时展示过时内容**

使用 deferredValue 和 transition 都可以避免显示 Suspense fallback，而是使用内联指示器。transition 将整个更新标记为非紧急的，因此它们通常由框架和路由库用于导航。另一方面，deferredValue 在你希望将 UI 的一部分标记为非紧急，并让它"落后于" UI 的其余部分时非常有用。

```JavaScript
import { Suspense, useState, useDeferredValue } from 'react';
import SearchResults from './SearchResults.js';

export default function App() {
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const isStale = query !== deferredQuery;
  return (
    <>
      <label>
        Search albums:
        <input value={query} onChange={e => setQuery(e.target.value)} />
      </label>
      <Suspense fallback={<h2>Loading...</h2>}>
        <div style={{ opacity: isStale ? 0.5 : 1 }}>
          <SearchResults query={deferredQuery} />
        </div>
      </Suspense>
    </>
  );
}
```

### 防止隐藏已显示的内容

例子：<https://codesandbox.io/s/m6wzq3>

当组件 suspends 时，最近的父 Suspense 边界将切换为显示 fallback。如果已经显示某些内容，这可能会导致不和谐的用户体验。

例如该例子：

```JavaScript
export default function App() {
  return (
    <Suspense fallback={<BigSpinner />}>
      <Router />
    </Suspense>
  );
}

function Router() {
  ...
  function navigate(url) {
    setPage(url);
  }
  if (page === '/') {
    content = (
      <IndexPage navigate={navigate} />
    );
  } else if (page === '/the-beatles') {
    content = (
      <ArtistPage
        artist={{
          id: 'the-beatles',
          name: 'The Beatles',
        }}
      />
    );
  }
   return (
    <Layout>
      {content}
    </Layout>
  );
}
```

当按下按钮时，Router 组件呈现 ArtistPage 而不是 IndexPage。 ArtistPage 内的组件已 suspended，因此最近的 Suspense 边界开始显示回退。最近的 Suspense 边界位于根附近，因此整个站点布局被 BigSpinner 取代。

为了防止这种情况，可以使用 startTransition 将导航状态更新标记为*transition*：

```JavaScript
function Router() {
  const [page, setPage] = useState('/');

  function navigate(url) {
  + startTransition(() => {
      setPage(url);
  + });
  }
  // ...
```

transition 并不会等待 **所有** 内容加载完成。它只会等待足够长的时间，以避免隐藏已经显示的内容。例如，网站 `Layout` 已经显示，所以将其隐藏在加载中指示器后面是不好的。然而，`Albums` 周围的嵌套 `Suspense` 边界是新出现的，所以 transition 不会等待它。

启用了 Suspense 的路由在默认情况下会将导航更新包装至 transition 中。
