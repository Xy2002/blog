---
author: Marshall
pubDatetime: 2026-04-12T13:27:39Z
title: "useReducer"
slug: react-usereducer
featured: false
draft: false
tags:
  - React
description: "几个 state 总是一起变、下一个值依赖上一个值时，useState 会写出一堆互相牵扯的 setter。useReducer 把变化收进一个 reducer 函数，组件只负责 dispatch 发生了什么。"
---

一个表单有 loading、error、data 三个状态。请求开始时 loading 变 true、error 清空；请求成功 data 填上、loading 变 false；请求失败 error 填上、loading 变 false。用三个 useState 写，每个分支都要记得同时改两三个 setter，漏改一个，界面就出现 loading 转圈同时还挂着上次的错误提示。

问题不在状态多，在于这几个状态是一组，下一个状态由当前状态加「发生了什么事」决定。这个时候 useReducer 更合适：状态变化的规则集中写在一个 reducer 函数里，组件里只 dispatch 一个 action 描述发生了什么。

## reducer 长什么样

```tsx
type State = { status: 'idle' | 'loading' | 'success' | 'error'; data: string[]; error: string };
type Action =
  | { type: 'fetch_start' }
  | { type: 'fetch_success'; data: string[] }
  | { type: 'fetch_error'; error: string };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'fetch_start':
      return { ...state, status: 'loading', error: '' };
    case 'fetch_success':
      return { status: 'success', data: action.data, error: '' };
    case 'fetch_error':
      return { ...state, status: 'error', error: action.error };
  }
}

const [state, dispatch] = useReducer(reducer, { status: 'idle', data: [], error: '' });

// 发请求的地方
dispatch({ type: 'fetch_start' });
fetchList()
  .then((data) => dispatch({ type: 'fetch_success', data }))
  .catch((e) => dispatch({ type: 'fetch_error', error: e.message }));
```

可以看出，三个状态被压成一个 status 字段加数据，「loading 和 error 同时存在」这种非法组合直接写不出来。状态怎么变全在 reducer 里看，组件里剩下的只有「什么时候 dispatch 什么」。

reducer 必须是纯函数：同样的 state 和 action 进来，永远返回同样的新 state。里面不能发请求、不能读随机数、不能直接改 state 再返回。直接 mutation 是最常见的坑，改了原对象引用不变，React 可能判断没变化就不渲染，界面停在旧值还查不出原因。

## 和 useState 怎么选

单个独立的值，开关、输入框内容、当前 tab，useState 一行解决，上 useReducer 是自找麻烦，要多写类型、多写 switch。

判断标准看状态之间有没有关系。几个值总是一起变，或者下一个值要根据当前值算并且分支很多，比如购物车的加、减、清空、套优惠券四种操作都改同一份数据，这时 reducer 的集中写法开始占便宜。还有一种情况：状态更新逻辑要单独测。reducer 是普通函数，脱离组件就能写单元测试，喂 state 和 action 断言返回值，不用渲染组件。

dispatch 的引用是稳定的，不随渲染变化。把 dispatch 通过 Context 传给深层子组件，子组件不会因为父组件渲染就跟着渲染。传一个 useState 的 setter 其实也稳定，差别在传的对象：如果传的是整个 state 加一堆回调，每次渲染都是新对象，子组件全跟着渲染；只传 dispatch 就没这个问题。

## 惰性初始化

初始状态计算贵的时候，比如要从 localStorage 读出来再解析，或者根据 props 做一轮数据加工，可以传第三个参数 init 函数。init 只在第一次渲染时执行，之后渲染不重复算。

```tsx
function init(initialCount: number): State {
  return { count: initialCount, history: [] };
}
const [state, dispatch] = useReducer(reducer, initialCount, init);
```

注意第二个参数这时是传给 init 的参数，不是初始状态本身，写混了类型对不上，TypeScript 会报出来，纯 JS 就只能靠运行结果发现。

## 坑和边界

action 的 type 写错字符串，switch 走到 default。如果 default 返回原 state，表现就是点了没反应，还没有任何报错。TypeScript 里把 Action 定义成联合类型，type 写错编译期就拦下了；纯 JS 项目建议 default 直接 throw，至少问题暴露得早。

reducer 里写异步逻辑也是常见错误。发请求、定时器这些副作用放在事件处理函数或 useEffect 里，结果回来再 dispatch，不要塞进 reducer。

最后说边界：useReducer 管的还是组件内部状态，组件卸载状态就没了。多个不相干的页面要共享同一份数据，或者状态要跨路由保留，那就超出它的范围了，得上 Context 配合、或者 zustand、Redux 这类外部 store。单个组件内状态再复杂，useReducer 基本够用，不用提前引入全局方案。
