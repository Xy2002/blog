---
author: Marshall
pubDatetime: 2026-04-12T13:27:38Z
title: "useId"
slug: react-useid
featured: false
draft: false
tags:
  - React
description: "同一个表单组件在页面上出现两次，硬编码的 id 就撞了。useId 给每个实例生成稳定的唯一 id，服务端渲染和客户端水合还能对上。"
---

写一个密码输入框组件，提示文字和输入框之间要用 aria-describedby 关联起来，读屏软件才能把提示读出来。HTML 里写死一个 id 就行：

```html
<input type="password" aria-describedby="password-hint" />
<p id="password-hint">密码至少 18 个字符</p>
```

问题是这个组件在页面上会出现不止一次。登录表单一个，修改密码表单一个，两个 password-hint 撞在一起，aria-describedby 指向的永远是文档里第一个，第二个输入框读到的提示其实是第一个的。label 的 htmlFor 也是同样的毛病，点第二个标签，光标跳到第一个输入框。

useId 就是为这个场景准备的：每个组件实例调用一次，拿到一个全局唯一、且在多次渲染之间保持不变的字符串。

## 一个实例一个 id

下面的代码把硬编码换成 useId：

```jsx
import { useId } from "react";

function PasswordField() {
  const hintId = useId();
  return (
    <>
      <label>
        密码
        <input type="password" aria-describedby={hintId} />
      </label>
      <p id={hintId}>密码至少 18 个字符</p>
    </>
  );
}
```

页面上放三个 PasswordField，就会生成三个不同的 id，各自的 aria-describedby 指向自己的提示，互不干扰。可以看出代码里完全不用关心 id 具体长什么样，它只是一个关联标记，生成规则是 React 的事。

一个组件里需要多个 id 的时候，不用调多次 useId，拿一个做前缀拼后缀就行：

```jsx
function Field() {
  const id = useId();
  return (
    <>
      <label htmlFor={id + "-input"}>邮箱</label>
      <input id={id + "-input"} aria-describedby={id + "-hint"} />
      <p id={id + "-hint"}>用来接收验证码</p>
    </>
  );
}
```

这样拼出来的几个 id 共享同一个实例前缀，不会和别的实例撞上，代码也只调一次 Hook。其实调多次也没错，只是没必要，还容易写漏。

## 为什么不用随机数

生成唯一 id 的土办法很多，Math.random、Date.now、自增计数器都能凑一个出来。它们共同的问题在服务端渲染：服务端生成一个 id 写进 HTML，客户端水合时重新渲染又生成一个，两边对不上，React 会报 hydration 不匹配的警告，严重时整棵树重新渲染。

useId 的生成方式是按组件在树里的位置推导出来的，服务端和客户端算出来的是同一个值，所以水合能对上。这个时候它的价值就不只是唯一了，而是唯一且稳定。纯客户端渲染、没有 SSR 的项目里，随机数其实也能跑，但是没必要为了省一行 import 给自己埋一个以后上 SSR 时才爆的雷。

还有一个场景是页面上有多个 React 根节点，比如微前端里两个子应用各挂一个 root。两个根生成的 id 可能撞上，这时给 createRoot 传 identifierPrefix，不同的根用不同前缀：

```js
const root = createRoot(container, { identifierPrefix: "app-a-" });
```

## 和外部传入 id 对比

另一种做法是把 id 做成 prop，让调用方传进来保证唯一。如果用 prop 的话，控制权在调用方手里，id 可读、能写进 URL 锚点、自动化测试也好定位。代价是每个调用处都要想一个不重名的 id，漏传或者传重了就回到最初的问题。

判断标准看这个 id 有没有外部用途。只在组件内部做 label 关联、aria 关联的，用 useId，调用方零负担。要被 URL 定位、被测试脚本选中、被页面其他部分引用的，比如章节标题的锚点，那就应该由外部传入一个有含义的 id，useId 生成的那种字符串没法写进链接里给人看。

折中写法也很常见：prop 传了就用 prop，没传就用 useId 兜底。

```jsx
function Field({ id: idProp }) {
  const generatedId = useId();
  const id = idProp ?? generatedId;
  // ...
}
```

注意 useId 必须无条件调用，不能写成 idProp ?? useId()，Hook 不能放在条件里。先调了再选，就是上面这个顺序。

## 几个边界

useId 不能用来生成列表的 key。key 要的是数据本身的身份，列表重排时跟着数据走；useId 绑的是组件实例位置，拿它当 key，排序和增删都会让状态串位。数据没有现成 id 的话，在数据进来的地方生成一次存好，不要在渲染时现造。

它也不能在循环和条件里调用，这是所有 Hook 的规矩。列表里每一项都要 id 的时候，把每一项拆成子组件，在子组件里调 useId，或者用父组件的一个 useId 加下标拼后缀。

生成出来的 id 里含有特殊字符，拿去拼 CSS 选择器或者 querySelector 时要小心，`document.querySelector("#" + id)` 可能直接报错。真要按 id 查 DOM，用 document.getElementById，这个不受选择器语法限制。不过话说回来，需要手动查 DOM 的场景本来就该优先用 ref，id 关联是给浏览器和读屏软件看的，不是给业务代码查的。

最后，useId 只保证 React 树内不重名。页面上如果还有手写 HTML 或者别的框架渲染的节点用了同样的 id 规则，React 是管不到的，identifierPrefix 该加还是得加。
