---
author: Marshall
pubDatetime: 2026-04-12T13:26:07Z
title: "错误边界"
slug: react-error-boundary
featured: false
draft: false
tags:
  - React
description: "一个小组件渲染时抛错，整页跟着白屏。错误边界把崩溃关在一块区域里，React Router 和 Remix 又各自提供了一套路由级的写法。"
---

页面上有个图表组件，接口少返回了一个字段，渲染时读了 `undefined` 的属性直接抛错。结果不是图表那一块空白，而是整个页面被 React 从屏幕上删掉，用户看到白屏。

错误边界（ErrorBoundary）的思路其实很直接：把一块 UI 包起来，里面崩了就换一块备用 UI 显示，外面的导航、侧栏照常能用。崩溃被关在出事的那块区域里。

## 类组件写一个错误边界

错误边界目前只能用类组件写，函数组件没有对应的写法。需要两个方法：`static getDerivedStateFromError` 负责切到备用 UI，`componentDidCatch` 负责把错误报出去。下面的代码是最小实现：

```jsx
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    logErrorToMyService(error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}
```

用的时候把可能崩的那块包进去，`fallback` 传备用 UI：

```jsx
<ErrorBoundary fallback={<p>图表加载失败</p>}>
  <Chart />
</ErrorBoundary>
```

可以看出两个方法的分工：`getDerivedStateFromError` 只管改 state，让下一次渲染显示 fallback；上报、打日志这类副作用放 `componentDidCatch`，它还能拿到 `info.componentStack`，知道是哪个组件崩的。

但是粒度要想清楚。包得太粗，一个小组件崩了整页换成错误提示；包得太细，每个组件都套一层，fallback 满天飞。实际一般按区域包：图表一块、列表一块、路由页面一块。

## 自己写还是用 react-error-boundary

上面的类组件能用，但是少了几个实际项目里马上会要的东西：fallback 里显示具体错误、点按钮重试恢复、某个 key 变了自动重置。这些自己补也能补，就是每个项目都要补一遍。

如果用 `react-error-boundary` 的话，这几样都是现成的：

```jsx
import { ErrorBoundary } from "react-error-boundary";

function Fallback({ error, resetErrorBoundary }) {
  return (
    <div role="alert">
      <p>出错了：{error.message}</p>
      <button onClick={resetErrorBoundary}>重试</button>
    </div>
  );
}

<ErrorBoundary FallbackComponent={Fallback} resetKeys={[userId]}>
  <Profile userId={userId} />
</ErrorBoundary>;
```

`resetKeys` 里 `userId` 变了，边界自动重置重新渲染子组件。这个时候用户切个账号就能恢复，不用刷新页面。判断很简单：练习和理解原理自己写，正式项目直接用这个包，没必要每个项目重写一遍带重试逻辑的类组件。

## React Router 里的 errorElement

路由级还有另一套。React Router 里 loader、action 或者组件渲染抛错，会渲染 `errorElement` 而不是正常的 `element`，错误通过 `useRouteError` 拿。下面的代码是路由配置和错误页：

```jsx
<Route
  path="/invoices/:id"
  loader={loadInvoice}
  action={updateInvoice}
  element={<Invoice />}
  errorElement={<InvoiceError />}
/>;

function InvoiceError() {
  const error = useRouteError();
  return <div>发票加载失败</div>;
}
```

再来看看和组件级边界的差别：`errorElement` 连 loader 里抛的错都能接住，因为数据加载在路由这一层。而组件级的错误边界只管渲染，不管数据请求。两个其实不冲突，路由层兜页面级错误，页面内部再按区域包组件级边界。

## Remix 里导出 ErrorBoundary

Remix 的写法更省事，在路由文件里实现一个 `ErrorBoundary` 并 export 出去就行，框架会自动用它。再来看看它怎么区分错误类型：

```jsx
import { isRouteErrorResponse, useRouteError } from "@remix-run/react";

export function ErrorBoundary() {
  const error = useRouteError();

  if (isRouteErrorResponse(error)) {
    return (
      <div>
        <h1>
          {error.status} {error.statusText}
        </h1>
        <p>{error.data}</p>
      </div>
    );
  }
  return <h1>出错了</h1>;
}
```

`isRouteErrorResponse` 分出来的是路由主动抛的响应，比如 404、403，这类要按状态码给提示；剩下的才是真崩溃，显示错误信息并上报。这个时候如果把两类混在一起处理，用户看到 404 页面上写着堆栈信息，就很离谱。

## 哪些错误抓不到

错误边界能抓的范围其实很窄：渲染期间、生命周期里同步抛的错，还有 `useEffect` 和它的 cleanup 里同步抛的错。下面的代码里，前两个能抓，后两个抓不到：

```jsx
function Bad() {
  // 能抓：渲染时同步抛错
  throw new Error("render error");
}

function AlsoBad() {
  useEffect(() => {
    throw new Error("effect error"); // 能抓
  }, []);
  return <div />;
}

function NotCaught() {
  useEffect(() => {
    setTimeout(() => {
      throw new Error("async error"); // 抓不到，已经脱离渲染流程
    }, 1000);
  }, []);
  // 抓不到：事件处理函数里的错
  return <button onClick={() => { throw new Error("event error"); }}>点</button>;
}
```

可以看出规律：只要错误是异步的，或者发生在事件回调里，错误边界就看不见。边界自身渲染 fallback 时抛的错同样抓不到，只会往上一层边界冒，没有上一层就还是白屏。

所以事件和异步代码里的错，老老实实用 `try/catch` 或者 Promise 的 `catch` 处理，处理完该提示提示、该上报上报。指望错误边界一网打尽，最后漏掉的全是这类。

最后一个坑是恢复。手写的边界一旦 `hasError` 变成 `true`，不重置就永远显示 fallback，子组件修好了也回不来。要么给边界加 `key` 靠外部强制重挂，要么用带 `resetErrorBoundary` 的现成包，这个细节上线前就得想好。
