---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "memo & useMemo"
slug: react-memo-and-usememo
featured: false
draft: false
tags:
  - React
description: "使用 memo 将组件包装起来，以获得该组件的一个 记忆化 版本。通常情况下，只要该组件的 props 没有改变，这个记忆化版本就不会在其父组件重新渲染时重新渲染。但 React 仍可能会重新渲染它："
---

## memo

> `memo` 允许你的组件在 props 没有改变的情况下跳过重新渲染。

**`memo(Component, arePropsEqual?)`**

使用 memo 将组件包装起来，以获得该组件的一个 记忆化 版本。通常情况下，只要该组件的 props 没有改变，这个记忆化版本就不会在其父组件重新渲染时重新渲染。但 React 仍可能会重新渲染它：记忆化是一种性能优化，而非保证。

**参数**

-   `Component`：要进行记忆化的组件。`memo` 不会修改该组件，而是返回一个新的、记忆化的组件。它接受任何有效的 React 组件，包括函数组件和 `forwardRef` 组件。
-   **可选参数** `arePropsEqual`：一个函数，接受两个参数：组件的前一个 props 和新的 props。如果旧的和新的 props 相等，即组件使用新的 props 渲染的输出和表现与旧的 props 完全相同，则它应该返回 `true`。否则返回 `false`。通常情况下，不需要指定此函数。默认情况下，React 将使用 `[Object.is](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/Object/is)` 比较每个 prop。

**返回值**

`memo` 返回一个新的 React 组件。它的行为与提供给 `memo` 的组件相同，只是当它的父组件重新渲染时 React 不会总是重新渲染它，除非它的 props 发生了变化。

在 React 中，父组件的重渲染会导致子组件也触发重渲染，因此可以通过某些手段去跳过重渲染，这里讲其中一种，就是 memo。通过 memo 包裹创建的组件只有在其 props 发生变化时才会重新渲染。

这里展示一下之前的例子，观察 Math.random 的值就可以看出组件是否重新渲染:

```JSX
const { createRoot } = ReactDOM;
const { memo, useState } = React;

const App = () => {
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
};

const Greeting = ({ name }) => {
  return (
    <p>
      Hello,{name}(without memo,Math.random: {Math.random()})
    </p>
  );
};

const MemoGreeting = memo(({ name }) => {
  return (
    <p>
      Hello,{name}(with memo,Math.random: {Math.random()})
    </p>
  );
});
const root = createRoot(document.getElementById("root"));

root.render(<App />);
```

运行该例子，可以发现：当 name 被改变的时候，两个 Greeting 组件都被更新了；但当 address 被改变的时候，只有没有 memo 的 Greeting 被更新了。很直观的体现出了 memo 包裹组件的作用。

## useMemo

> `useMemo` 是一个 React Hook，它在每次重新渲染的时候能够缓存计算的结果。

**参数**

-   `calculateValue`：要缓存计算值的函数。它应该是一个没有任何参数的纯函数，并且可以返回任意类型。React 将会在首次渲染时调用该函数；在之后的渲染中，如果 `dependencies` 没有发生变化，React 将直接返回相同值。否则，将会再次调用 `calculateValue` 并返回最新结果，然后缓存该结果以便下次重复使用。
-   `dependencies`：所有在 `calculateValue` 函数中使用的响应式变量组成的数组。响应式变量包括 props、state 和所有你直接在组件中定义的变量和函数。React 使用 `Object.is` 将每个依赖项与其之前的值进行浅比较。

**返回值**

在初次渲染时，`useMemo` 返回不带参数调用 `calculateValue` 的结果。

在接下来的渲染中，如果依赖项没有发生改变，它将返回上次缓存的值；否则将再次调用 `calculateValue`，并返回最新结果。

### 为什么要使用 useMemo？

使用 useMemo 的原因有两个：

-   缓存 props，从而防止组件重渲染
-   缓存某些值，从而避免在每次重渲染时执行开销昂贵的计算任务

这里先看官方文档给的一些例子：

**缓存 props，从而防止组件重渲染**

假设 `TodoList` 组件将 `visibleTodos` 作为 props 传递给子 `List` 组件

```JavaScript
function TodoList({ todos, tab, theme }) {
  // …
  return (
    <div className={theme}>
      <List items={visibleTodos} />
    </div>
  );
}
```

如果当 theme 发生变化时，theme 也会跟着重新渲染，如果 List 渲染是一个非常耗时的组件，那么 theme 的变化导致 List 组件重渲染是非常没有必要的，因此，可以通过 memo 来创建 List 组件，并且 visibleTodos 是非原始类型的话就要用 useMemo 去缓存，这样在 List 的 props 没有发生变化时，而它的父组件重渲染不会导致 List 重渲染。

**对 useMemo 的思考**：

其实通过这个例子可以看出，只有一种情况下，缓存 props 是有意义的。那就是在每个 prop 都被缓存的情况下，并且组件本身是被记忆化的时候，使用 useMemo 去缓存 props 才是有效的优化手段。

**缓存某些值，从而避免在每次重渲染时执行开销昂贵的计算任务**

默认情况下，React 会在每次重新渲染时重新运行整个组件。例如，如果 `TodoList` 更新了 state 或从父组件接收到新的 props，`filterTodos` 函数将会重新运行：

```JavaScript
function TodoList({ todos, tab, theme }) {
  const visibleTodos = filterTodos(todos, tab); // ❌ Bad
  // …
}

function TodoList({ todos, tab, theme }) {
  const visibleTodos = useMemo(() => filterTodos(todos, tab), [todos, tab]); // ✔ Good
  // …
}
```

如果计算速度很快，这将不会产生问题。但是，当正在过滤转换一个大型数组，或者进行一些昂贵的计算，而数据没有改变，那么可能希望跳过这些重复计算。如果 `todos` 与 `tab` 都与上次渲染时相同，那么像之前那样将计算函数包装在 `useMemo` 中，便可以重用已经计算过的 `visibleTodos`。

**在子组件的 props 接收函数时，记忆传递给子组件的函数**

假设 `Form` 组件被包裹在 `memo` 中，你想将一个函数作为 props 传递给它：

```JavaScript
function ProductPage({ productId, referrer }) {
  function handleSubmit(orderDetails) {
    post('/product/' + productId + '/buy', {
      referrer,
      orderDetails
    });
  }

  return <Form onSubmit={handleSubmit} />;
}
```

正如 `{}` 每次都会创建不同的对象一样，像 `function() {}` 这样的函数声明和像 `() => {}` 这样的表达式在每次重新渲染时都会产生一个 **不同** 的函数。就其本身而言，创建一个新函数不是问题。这不是可以避免的事情！但是，如果 `Form` 组件被记忆了，大概你想在没有 props 改变时跳过它的重新渲染。**总是** 不同的 props 会破坏 `Form`的记忆化。

因此，需要通过记忆这个函数去避免破坏组件的记忆化：

```JavaScript
function Page({ productId, referrer }) {
  const handleSubmit = useMemo(() => {
    return (orderDetails) => {
      post('/product/' + productId + '/buy', {
        referrer,
        orderDetails
      });
    };
  }, [productId, referrer]);

  return <Form onSubmit={handleSubmit} />;
}
```

`useMemo`去记忆函数的写法不太优雅，因此，还有一个 hook `useCallback`可以更优雅的去实现：

```JavaScript
function Page({ productId, referrer }) {
  const handleSubmit = useCallback((orderDetails) => {
    post('/product/' + productId + '/buy', {
      referrer,
      orderDetails
    });
  }, [productId, referrer]);

  return <Form onSubmit={handleSubmit} />;
}
```

这里再提一个我曾经踩过的坑

> const searchOptions = useMemo(() => {
>
> matchMode: 'whole-word',
>
> text: text
>
> }, [text]);

这个写法是错误的，searchOptions 是 undefined！

因为 在 JavaScript 中，`() => {` 是箭头函数体的开始标志，因此 `{` 大括号不是对象的一部分。这就是它不返回对象并导致错误的原因。所以需要通过添加像 `({` 与 `})` 这样的括号来修复它：

> const searchOptions = useMemo(() => ({
>
> matchMode: 'whole-word',
>
> text: text
>
> }), [text]);

但是这种写法还是不太优雅，最好还是用 return 去返回对象。

总结一下：如果一个值或一个函数被包装在这些钩子之一中，React 将在初始渲染期间缓存它，并在连续渲染期间返回对该保存值的引用。如果没有它，数组、对象或函数等非原始值将在每次重新渲染时从头开始重新创建。当重渲染需要比较这些值时，缓存是非常有用的。

但是也要意识到一点，`useMemo` 和 `useCallback` 只有在**重渲染的过程中**才有用。在初始渲染过程中，它们不仅是无用的，甚至是有害的：它们会让 React 做很多额外的工作。这意味着你的应用在初始渲染过程中会**稍稍更慢**一些。并且，如果你的应用有数百个这些 hooks 分布在各处，那么这些轻微的影响初始渲染的作用就可以被观察到。
