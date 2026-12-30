---
author: Marshall
pubDatetime: 2026-04-12T13:27:25Z
title: "zustand"
slug: zustand
featured: false
draft: false
tags:
  - React
description: "全局状态就几个字段，上 Redux 要写 slice、配 store、包 Provider。zustand 一个 create 函数建好 store，组件里用 selector 只订阅自己用到的那部分，不用 Provider。"
---

用户信息、主题、购物车数量，这类状态好几个页面都要用，靠 props 一层层传太绕，靠 Context 传又有个问题：Context 的值一变，所有消费的组件全渲染，哪怕某个组件只用到了其中一个字段。

zustand 的处理方式是把 store 放在组件树外面，组件用 selector 只订阅自己关心的那部分。订阅的字段没变，组件就不渲染。

## 建一个 store

```tsx
import { create } from 'zustand';

type CartState = {
  count: number;
  items: string[];
  add: (id: string) => void;
  clear: () => void;
};

const useCartStore = create<CartState>((set) => ({
  count: 0,
  items: [],
  add: (id) => set((state) => ({ items: [...state.items, id], count: state.count + 1 })),
  clear: () => set({ items: [], count: 0 }),
}));
```

状态和改状态的方法写在一起，没有 action type，没有 reducer，没有 Provider。组件里直接用：

```tsx
function CartBadge() {
  const count = useCartStore((state) => state.count);
  return <span>{count}</span>;
}

function AddButton({ id }: { id: string }) {
  const add = useCartStore((state) => state.add);
  return <button onClick={() => add(id)}>加入购物车</button>;
}
```

CartBadge 只订阅 count，items 变了它不渲染。AddButton 订阅的 add 函数引用不变，基本永远不因为 store 变化而渲染。可以看出 selector 是 zustand 性能说法的全部来源，写对了才有效。

## 为什么不用 Provider

store 存在模块作用域里，是个单例，import 进来就能用。内部实现是一个发布订阅：状态存在闭包里，set 更新状态后通知所有订阅者，组件侧用 React 18 的 useSyncExternalStore 订阅外部变化，再靠 selector 的返回值比较决定要不要渲染。

不用 Provider 的代价在服务端渲染时显现：模块级单例在服务器上是多个请求共享的，一个请求改了状态，另一个请求可能读到串了的数据。SSR 场景要按请求建 store 再用 Context 传下去，官方文档有专门的写法。纯客户端应用没这个问题。

组件外也能读和改状态，这是和 Context 另一个明显差别：

```tsx
// 请求拦截器里，不在组件中
const token = useAuthStore.getState().token;
useAuthStore.setState({ token: '' });
```

接口层、工具函数里要读全局状态，不用想办法把 hook 传进去，直接 getState。

## 中间件

persist 把状态同步到 localStorage，刷新后恢复，适合主题、购物车这类要留存的。immer 让 set 里可以直接改草稿对象，嵌套深的状态写起来省事。devtools 接 Redux DevTools 看状态变化。都是按需包一层，不用的不进包体积。

persist 有个坑：存进去的是旧版本结构，代码升级改了字段，老用户 localStorage 里还是旧数据，恢复出来对不上。要用 persist 的 version 和 migrate 处理，或者干脆换个 key 名让旧数据作废。

## 和 Redux、Context 怎么选

Context 适合低频变化的全局值：主题、语言、当前用户，变一次全渲染也无所谓，零依赖。状态变化频繁、消费组件又多，Context 的全量渲染就开始疼了，这时 zustand 的 selector 订阅划算。

Redux 的优势在约束和生态：action 可追溯、时间旅行调试、大团队里状态改动有统一入口。代价是样板代码和概念量。zustand 故意不做这些约束，set 随便调，状态怎么变的没有记录。项目小、状态不多、团队就几个人，zustand 够用还快；状态改动需要审计、多人协作容易互相踩，Redux 的约束反而是保护。

selector 还有个常见坑：返回新对象或新数组会让比较永远不相等，组件每次都渲染。

```tsx
// 每次返回新对象，订阅等于没写
const { count, items } = useCartStore((state) => ({ count: state.count, items: state.items }));
```

要么拆成两个 selector 分别订阅，要么用 shallow 比较。zustand v5 里浅比较要从 `zustand/shallow` 引 useShallow 包一层，和老版本的写法不一样，升级时注意。

边界上，zustand 管的是客户端全局状态。服务端数据，也就是接口返回的列表、详情，别塞进 zustand 手动管理缓存和失效，那是 React Query 这类工具的活，硬塞进去最后会写出一套简陋版的请求缓存。
