---
author: Marshall
pubDatetime: 2026-04-12T13:27:18Z
title: "useImperativeHandle"
slug: react-useimperativehandle
featured: false
draft: false
tags:
  - React
description: "父组件要调用子组件的 focus、scrollTo 这类动作时，用 useImperativeHandle 只暴露几个方法，不把整个 DOM 节点交出去。"
---

表单提交校验没通过，要把光标移回第一个出错的输入框。这个时候父组件手里只有子组件的 ref，ref.current 拿到的是什么，取决于子组件愿意暴露什么。

如果直接把内部 input 的 DOM 节点透传出去，父组件能调 focus，也能改 value、改样式、绑事件，子组件的封装就只剩一层壳。useImperativeHandle 解决的就是这个取舍：ref 还在，但是暴露出去的对象由子组件自己定义，只放父组件真正要调的那几个方法。

## 只暴露 focus 和 select

思路很简单，子组件内部照常持有 input 的 ref，对外只给一个 { focus, select } 对象。下面的代码是一个搜索框组件：

```tsx
import { useImperativeHandle, useRef } from "react";

type SearchInputHandle = {
  focus: () => void;
  select: () => void;
};

function SearchInput({ ref }: { ref?: React.Ref<SearchInputHandle> }) {
  const inputRef = useRef<HTMLInputElement>(null);

  useImperativeHandle(ref, () => ({
    focus() {
      inputRef.current?.focus();
    },
    select() {
      inputRef.current?.select();
    },
  }));

  return <input ref={inputRef} placeholder="搜索" />;
}
```

父组件这边拿到的就是 SearchInputHandle，调法和调 DOM 方法长得差不多：

```tsx
function Page() {
  const searchRef = useRef<SearchInputHandle>(null);

  return (
    <>
      <SearchInput ref={searchRef} />
      <button onClick={() => searchRef.current?.focus()}>去搜索</button>
    </>
  );
}
```

可以看出，父组件其实不知道里面是 input 还是 textarea，也摸不到 value。以后子组件内部换成带清除按钮的组合结构，父组件的代码一行都不用改，只要 focus 和 select 还在。

React 19 之前函数组件拿不到 ref prop，要用 forwardRef 包一层，useImperativeHandle 的写法不变。老代码里看到 forwardRef 就是这个原因，不用急着改，但是新写的组件直接用 ref prop 就行。

## 暴露方法还是暴露状态

再来看看另一种常见写法，暴露一个计数器的 increment 和当前值：

```tsx
type CounterHandle = {
  increment: () => void;
  count: number;
};

function Counter({ ref }: { ref?: React.Ref<CounterHandle> }) {
  const [count, setCount] = useState(0);

  useImperativeHandle(ref, () => ({
    increment: () => setCount(c => c + 1),
    count,
  }), [count]);

  return <div>{count}</div>;
}
```

这里有个细节，count 是普通属性，父组件读到的值靠 dependencies 里带上 count 才能保持最新。省略 dependencies 的话，每次渲染都会重新生成 handle 对象，值也是新的，只是对象引用一直在变。如果写成空数组，handle 只生成一次，count 就永远停在第一次渲染的 0，increment 倒是能用，因为它走的是函数式更新。

但是话说回来，父组件要读 count，说明这个状态其实已经被两边共用了。这个时候更合适的办法是把 count 提升到父组件，通过 props 传下来，increment 变成回调。useImperativeHandle 适合的是动作，不是数据：focus、scrollTo、play、pause、打开关闭这类没法用 props 表达的命令式操作。数据走 props，动作走 ref，这个分工想清楚了，很多纠结就没了。

## 和直接透传 DOM 对比

如果用直接透传 ref 的话，代码更短，父组件拿到 input 节点想干什么干什么。代价是子组件的内部结构变成了对外契约，换个标签、加个包裹层都可能把调用方弄坏。

判断标准其实看组件的定位。通用基础组件，比如设计系统里的 Input，透传 DOM 是惯例，调用方需要测尺寸、绑原生事件，拦着反而碍事。业务组件，比如上面那个 SearchInput，内部结构随时会改，只暴露方法更稳。暴露得越少，以后改内部实现越自由。

还有一种替代方案是受控 props，比如传一个 autoFocus 布尔值，子组件用 effect 监听变化再调 focus。偶尔触发一次还行，但是触发时机和渲染绑在一起，父组件想在点击、校验失败、快捷键这三个时机都聚焦，就得维护一个计数器 prop 去骗 effect，比直接调方法绕得多。命令式动作就用命令式接口，不用硬掰成声明式。

## 几个坑

ref 在渲染期间是 null，提交阶段之后才赋值。所以在父组件的渲染函数里读 ref.current 拿不到东西，要放在事件处理或者 effect 里调，上面按钮 onClick 的写法就是这个原因。

子组件卸载时 ref 会被置为 null，异步回调里调方法之前先判空，`searchRef.current?.focus()` 里的问号别省。弹窗关掉之后定时器才触发，是这类报错的常见来源。

handle 对象每次渲染都可能是新引用，父组件如果把 ref.current 存进 state 或者拿它做 effect 依赖，行为会变得很难预测。ref 就当成一个随时可调的句柄用，不要把它当数据存。

最后是克制。暴露的方法超过三四个，或者开始暴露内部状态的 getter，基本就是在用 ref 绕开 props 了。这个时候停下来想想，状态是不是该提升，动作是不是该改成回调。useImperativeHandle 用在 focus、滚动、播放这类真命令式场景里很顺手，拿它当父子通信的主通道，组件之间的关系很快就理不清了。
