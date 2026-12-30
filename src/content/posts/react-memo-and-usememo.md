---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "memo & useMemo"
slug: react-memo-and-usememo
featured: false
draft: false
tags:
  - React
description: "父组件改个地址输入框，没变的子组件也跟着重渲染。memo 跳过子组件渲染，useMemo 缓存值和计算，两个要配合着用才有效。"
---

父组件有两个输入框，一个改名字，一个改地址。子组件只显示名字，但是改地址的时候它也跟着重新渲染。React 默认就是这样：父组件重渲染，子组件跟着重渲染，不管 props 变没变。

子组件渲染便宜的时候无所谓，贵的时候就得想办法跳过。`memo` 和 `useMemo` 是干这个的两个工具，一个管组件，一个管值，其实经常要配合着用。

## memo 跳过子组件重渲染

`memo(Component, arePropsEqual?)` 把组件包一层，返回一个新组件。props 没变的话，父组件重渲染时它就跳过。下面的代码用 `Math.random()` 当探针，值变了就说明渲染了：

```jsx
import { memo, useState } from "react";

function App() {
  const [name, setName] = useState("jack");
  const [address, setAddress] = useState("Route 66");
  return (
    <div>
      <input value={name} onChange={(e) => setName(e.target.value)} />
      <input value={address} onChange={(e) => setAddress(e.target.value)} />
      <Greeting name={name} />
      <MemoGreeting name={name} />
    </div>
  );
}

function Greeting({ name }) {
  return <p>Hello, {name}（无 memo，{Math.random()}）</p>;
}

const MemoGreeting = memo(function MemoGreeting({ name }) {
  return <p>Hello, {name}（有 memo，{Math.random()}）</p>;
});
```

改名字时两个都更新，改地址时只有没包 `memo` 的那个随机数在变。可以看出 `memo` 只认 props，`address` 跟 `MemoGreeting` 没关系，就不陪跑了。

比较方式默认用 `Object.is` 逐个比每个 prop。第二个参数 `arePropsEqual(prevProps, nextProps)` 可以自己写，返回 `true` 表示相等、跳过渲染。但是这个函数里做深比较要小心，比较本身的开销可能比渲染还贵，漏比一个字段还会让界面停在旧值上。通常不需要写，默认的浅比较够用。

## useMemo 缓存贵计算

`useMemo(calculateValue, dependencies)` 缓存一次计算的结果，依赖没变就直接返回上次的值。假设待办列表有一万条，每次渲染都要按 tab 过滤一遍，这个时候过滤就值得缓存。下面的代码对比两种写法：

```jsx
function TodoList({ todos, tab, theme }) {
  // 每次渲染都重新过滤一万条
  const visibleTodos = filterTodos(todos, tab);
  return <div className={theme}>{/* ... */}</div>;
}

function TodoList({ todos, tab, theme }) {
  // todos 和 tab 没变时，复用上次的过滤结果
  const visibleTodos = useMemo(
    () => filterTodos(todos, tab),
    [todos, tab]
  );
  return <div className={theme}>{/* ... */}</div>;
}
```

`calculateValue` 应该是个纯函数，依赖数组里放它用到的响应式变量，React 用 `Object.is` 逐个比依赖。但是计算本身很快的话，缓存没有意义，过滤十条数据还套 `useMemo`，纯属给代码加噪音。

## 缓存 props 配合 memo

`useMemo` 的第二个用处是稳住传给子组件的 props。`visibleTodos` 是数组，不缓存的话每次渲染都是新引用，子组件哪怕包了 `memo`，看到 `items` 变了还是得重渲染。下面的代码把两边接上：

```jsx
const List = memo(function List({ items }) {
  // 渲染很贵
  return <ul>{/* ... */}</ul>;
});

function TodoList({ todos, tab, theme }) {
  const visibleTodos = useMemo(
    () => filterTodos(todos, tab),
    [todos, tab]
  );
  return (
    <div className={theme}>
      <List items={visibleTodos} />
    </div>
  );
}
```

这个时候主题切换只改 `theme`，`visibleTodos` 引用不变，`List` 就跳过了。其实这里有个前提经常被忽略：缓存 props 只有在子组件被 `memo` 包住、并且每个 prop 都稳住的时候才有意义。漏一个内联对象 `{}` 或者内联函数，`memo` 当场失效，前面缓存的全白费。

## 函数 prop 用 useCallback

函数也一样，每次渲染都是新引用。`Form` 包了 `memo`，但是 `onSubmit` 每次都换，照样重渲染。下面的代码先看用 `useMemo` 包函数的写法：

```jsx
function Page({ productId, referrer }) {
  const handleSubmit = useMemo(() => {
    return (orderDetails) => {
      post("/product/" + productId + "/buy", { referrer, orderDetails });
    };
  }, [productId, referrer]);

  return <Form onSubmit={handleSubmit} />;
}
```

能用，但是绕。如果用 `useCallback` 的话，少一层 return，意思也更直白：

```jsx
function Page({ productId, referrer }) {
  const handleSubmit = useCallback(
    (orderDetails) => {
      post("/product/" + productId + "/buy", { referrer, orderDetails });
    },
    [productId, referrer]
  );

  return <Form onSubmit={handleSubmit} />;
}
```

判断很简单：缓存值用 `useMemo`，缓存函数用 `useCallback`。两个本质上是同一个机制，`useCallback(fn, deps)` 就等于 `useMemo(() => fn, deps)`。

## 返回对象时少一对括号

这里有个踩过的坑。下面的代码想缓存一个搜索配置对象，结果 `searchOptions` 是 `undefined`：

```jsx
const searchOptions = useMemo(() => {
  matchMode: "whole-word",
  text: text
}, [text]);
```

原因其实在 JavaScript 本身：`() => {` 里的 `{` 是函数体的开始，不是对象。函数体里没有 return，自然返回 `undefined`，`matchMode:` 还被当成了标签。修法是给对象加括号 `() => ({ ... })`，但是这种写法读着别扭，直接写 return 最清楚：

```jsx
const searchOptions = useMemo(() => {
  return {
    matchMode: "whole-word",
    text: text,
  };
}, [text]);
```

## 先想想能不能不用

再来看看替代方案。很多重渲染其实不用 `memo` 也能躲：把状态往下挪到真正用它的组件里，或者把不依赖状态的部分用 `children` 传进来，父组件状态变化时这部分根本不参与。结构上躲开，比到处包 `memo` 维护成本低。

真要包的时候记住边界：`memo` 和 `useMemo` 都只是性能优化，不是保证，React 仍然可能重渲染。组件自己 state 变了、读的 Context 变了，包了 `memo` 也照样渲染。

还有一个代价在首次渲染上。这个时候缓存还没派上用场，React 却要多做一轮依赖比较和存储，首屏反而稍慢。一个应用里散布几百个 `useMemo` 和 `useCallback`，这个开销就看得出来了。所以只在确认贵的地方用，不要见组件就包。
