---
author: Marshall
pubDatetime: 2026-04-12T13:27:19Z
title: "Suspense"
slug: react-suspense
featured: false
draft: false
tags:
  - React
description: "组件数据还没回来，先显示什么？Suspense 用 fallback 占位，嵌套边界控制加载顺序，transition 避免已显示内容被 loading 顶掉。"
---

一个组件要等数据回来才能渲染，等待期间页面上显示什么？以前的做法是每个组件自己管 loading 状态，数据没回来 return 一个 Spinner，回来再 return 内容。组件多了，loading 状态散得到处都是。

Suspense 把这件事收拢到边界上：子组件还没准备好，就先显示 fallback，准备好了自动切换。

```jsx
<Suspense fallback={<Loading />}>
  <Albums />
</Suspense>
```

但是有个前提容易踩坑：只有启用了 Suspense 的数据源才能触发它，包括 Relay、Next.js 这类框架，`lazy` 懒加载的组件代码，还有 `use` 读取 Promise。在 Effect 或事件处理里自己 fetch 数据，Suspense 是检测不到的，该手写 loading 还得手写。

## 边界划在哪，fallback 就盖到哪

默认情况下，Suspense 里面整棵树是一个单元。哪怕只有一个组件在等数据，边界内所有组件都会被换成 fallback。

所以边界的位置要想清楚。下面的代码把 Albums 单独包了一层：

```jsx
<Suspense fallback={<BigSpinner />}>
  <Biography />
  <Suspense fallback={<AlbumsGlimmer />}>
    <Panel>
      <Albums />
    </Panel>
  </Suspense>
</Suspense>
```

加载顺序是这样的：Biography 没回来，整个区域显示 BigSpinner；Biography 回来了，内容显示出来，Albums 还在等就只在它那块显示 AlbumsGlimmer；Albums 回来了再替换掉。嵌套边界就是用来做这种逐步加载的，先出框架和主要内容，慢的部分后填。

反过来，如果只在根上包一个 Suspense，任何一个子组件挂起，整个页面都会变成一个大 Spinner。边界划得越细，加载体验越好，但是 fallback 也越多，要自己权衡。

## 已显示的内容不要被顶掉

还有一个场景：内容已经显示出来了，用户点了个按钮切换页面，新页面数据还没回来。这时候如果 fallback 直接顶上去，整个布局变成 loading，体验很差。

下面的代码是出问题的写法，Router 外面包了一层 Suspense：

```jsx
export default function App() {
  return (
    <Suspense fallback={<BigSpinner />}>
      <Router />
    </Suspense>
  );
}
```

导航到新页面时，新页面的组件挂起，最近的边界在根上，于是整个站点布局被 BigSpinner 取代。

解决办法是把导航更新标记成 transition：

```js
function navigate(url) {
  startTransition(() => {
    setPage(url);
  });
}
```

transition 不会等所有内容加载完，它只等到足够避免隐藏已显示内容为止。已经显示的 Layout 不会被藏起来，新出现的嵌套边界该显示 fallback 还是显示。启用了 Suspense 的路由库默认就会把导航包进 transition，不用手动加。

搜索框那种场景用 useDeferredValue 更合适：输入框保持最新值，结果列表用延迟的值，落后期间把旧结果调淡表示过期，而不是闪一下 loading。

```jsx
const deferredQuery = useDeferredValue(query);
const isStale = query !== deferredQuery;

<Suspense fallback={<h2>Loading...</h2>}>
  <div style={{ opacity: isStale ? 0.5 : 1 }}>
    <SearchResults query={deferredQuery} />
  </div>
</Suspense>
```

## 几个边界情况

组件首次挂载前就挂起的话，React 不保留它的任何状态，加载完从头重新渲染整棵被挂起的树。所以别指望挂起前的 state 还在。

已经显示的内容再次挂起时，默认会切回 fallback，除非这次更新是 startTransition 或 useDeferredValue 引起的。内容被隐藏时，React 会清理里面的 layout effect，重新显示时再触发，这样测 DOM 布局的 effect 不会在不可见的时候跑。

fallback 自己挂起了怎么办？会自动激活更外层的 Suspense 边界。所以 fallback 要写得足够轻，别在里面再放需要加载数据的东西。
