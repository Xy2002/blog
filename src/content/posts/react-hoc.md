---
author: Marshall
pubDatetime: 2026-04-12T13:26:57Z
title: "HOC 高阶组件"
slug: react-hoc
featured: false
draft: false
tags:
  - React
description: "HOC 是接收组件、返回新组件的函数，靠组合注入 props 复用逻辑。以 withAuth 为例看它怎么拦截渲染，以及命名冲突、ref 阻断、类型推断这几个坑。"
---

十个页面有八个要登录才能看。每个页面开头写一遍判断：没登录跳登录页，加载中显示 loading，登录了才渲染内容。写到第三个页面就该抽出来了。HOC（Higher-Order Component）就是干这个的：一个函数，接收组件，返回增强过的组件。

```js
const EnhancedComponent = higherOrderComponent(WrappedComponent);
```

HOC 不是 React API，是组合模式。它不修改传入的组件，也不靠继承复制行为，而是在内部渲染被包裹的组件，把额外的逻辑和数据通过 props 传进去。认证、数据获取、日志、权限校验这类横切逻辑，都适合这样抽。

## withAuth：拦截渲染的例子

```tsx
import React, { ComponentType } from "react";
import { useAuth } from "../hooks/useAuth";
import { Navigate } from "react-router-dom";

interface WithAuthProps {
  currentUser: { name: string };
}

export function withAuth<P extends object>(
  WrappedComponent: ComponentType<P & WithAuthProps>
) {
  const ComponentWithAuth = (props: P) => {
    const { currentUser, isLoading } = useAuth();

    if (isLoading) {
      return <div>Loading…</div>;
    }
    if (!currentUser) {
      return <Navigate to="/login" />;
    }
    return <WrappedComponent {...props} currentUser={currentUser} />;
  };

  return ComponentWithAuth;
}
```

使用时把页面包一层：

```tsx
interface DashboardProps {
  extraProp: string;
}

const Dashboard: React.FC<DashboardProps & WithAuthProps> = ({
  currentUser,
  extraProp,
}) => (
  <div>
    <h1>Welcome to Dashboard, {currentUser.name}!</h1>
    <p>{extraProp}</p>
  </div>
);

export const AuthenticatedDashboard = withAuth(Dashboard);
// 渲染：<AuthenticatedDashboard extraProp="some value" />
```

可以看出 `Dashboard` 只关心展示，认证检查、加载状态、重定向全在 HOC 里。八个页面各包一层，判断逻辑只有一份。HOC 还能带配置参数，`connect(mapStateToProps, mapDispatchToProps)(MyComponent)` 就是两段式调用：先传配置返回一个 HOC，再传组件。这种柯里化写法让同一个 HOC 能配出不同行为。

这个例子里 HOC 内部用了 hook，说明 HOC 和 hook 不是互斥的。hook 负责拿状态，HOC 负责决定渲染什么。纯 hook 方案每个页面要自己写 `if (!currentUser) return <Navigate ... />`，八个页面写八遍；HOC 把这段判断收走，页面只剩业务内容。需要拦截渲染时，HOC 仍然比 hook 顺手。

## 坑一：props 命名冲突和来源不明

HOC 注入的 prop 和组件自己的 prop 重名，后写的覆盖先写的。上面代码里 `{...props} currentUser={currentUser}`，注入的 `currentUser` 在后面，外部传同名 prop 会被盖掉；顺序反过来，外部的又会盖掉注入的，认证信息就可能被伪造。顺序怎么写都要想清楚，注入的认证类 prop 应该放后面保底。

多层 HOC 嵌套时问题放大。`withRouter(withRedux(withAuth(Page)))`，Page 收到十几个 props，哪个是哪层给的，光看 Page 定义完全看不出来，要逐层翻 HOC 源码。DevTools 里组件层级也深，定位问题多绕几层，这就是 Wrapper Hell。缓解办法是给 HOC 返回的组件设 `displayName`，比如 `ComponentWithAuth.displayName = "withAuth(Dashboard)"`，DevTools 里至少能认出每一层是谁。层数控制在两三层以内，再多就该拆逻辑了。

## 坑二：ref 被挡住，静态方法丢失

外部给增强后的组件传 ref，拿到的是 HOC 那层组件的实例，不是被包裹组件的。想调用被包裹组件的方法比如 `focusInput()`，直接就断了。解法是 `forwardRef` 把 ref 透传下去：

```tsx
const ComponentWithAuth = forwardRef((props: P, ref) => {
  const { currentUser, isLoading } = useAuth();
  if (isLoading) return <div>Loading…</div>;
  if (!currentUser) return <Navigate to="/login" />;
  return <WrappedComponent {...props} ref={ref} currentUser={currentUser} />;
});
```

静态方法同理。被包裹组件上挂了 `Dashboard.fetchData` 这类静态属性，包完 HOC 就没了，要手动拷贝过去。老库里常用 `hoist-non-react-statics` 干这件事，自己写 HOC 时容易漏，漏了不报错，调用时才发现 undefined。

还有一个隐蔽的坑：在 render 里调用 HOC。`const Enhanced = withAuth(Dashboard)` 如果写在组件函数内部，每次渲染都生成一个新组件类型，React 会把旧的整棵卸载、新的重新挂载，状态全丢、输入框失焦。HOC 调用必须放在组件外部，只执行一次。

## 坑三：TypeScript 类型推断

上面 `withAuth<P extends object>` 的写法，被包裹组件的 props 是 `P & WithAuthProps`，返回组件只暴露 `P`，使用方不用传 `currentUser`，类型是对的。但是泛型组件套 HOC 时推断容易断：`GenericList<T>` 包一层，`T` 的信息在 HOC 的泛型签名里传不下去，使用处只能手动断言。ref 转发加泛型一起上，类型定义会迅速变复杂。这是 HOC 在 TS 项目里被嫌弃的主要原因之一，自定义 hook 的类型推断就直白得多，返回值类型直接跟着函数走。

## 和 hook、Render Props 对比

三者都是逻辑复用，交付方式不同。hook 通过返回值交付，结构最扁平，数据来源最清楚，复用状态逻辑优先选它。Render Props 通过函数参数交付，渲染控制权在使用方手里，适合组件库提供扩展点。HOC 通过包装注入交付，调用处最干净，还能拦截渲染，适合守卫、埋点这类增强方式固定、页面不需要感知的场景。

判断标准可以很具体：逻辑只是给组件提供数据和函数，用 hook；逻辑要决定组件渲不渲染、渲染成什么，用 HOC；逻辑提供数据但展示千变万化，用 Render Props。老库的 API 是 HOC 形态时，比如 Redux 的 `connect`、React Router v5 的 `withRouter`，该用就用，不用为了统一风格硬包一层 hook。

适用边界最后收一下。HOC 层数超过三层、props 来源说不清、或者只是为了复用一段状态逻辑，这三种情况都说明选错了工具，换 hook。反过来，八个页面都要登录守卫这种拦截渲染的需求，硬用 hook 只会把判断复制八遍。工具本身没有过时，用错场景才有问题。
