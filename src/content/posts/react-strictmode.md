---
author: Marshall
pubDatetime: 2026-04-12T13:27:18Z
title: "StrictMode"
slug: react-strictmode
featured: false
draft: false
tags:
  - React
description: "开发环境里 effect 跑两遍、请求发两次，多半是 StrictMode 在故意重复执行，用来暴露没写清理函数的 effect 和不纯的渲染。"
---

本地开发时打开控制台，接口请求发了两次，useEffect 里的日志也打了两遍，生产环境却一切正常。第一反应往往是代码写错了，查了半天发现是 StrictMode 干的。

其实这是它故意的行为。StrictMode 只在开发环境生效，生产构建里完全不做事。它的做法是把某些逻辑故意多跑一遍，跑出问题的地方，就是代码里藏着的隐患：渲染不纯、effect 没写清理、用了已弃用的 API。等这些问题到生产环境以偶发 bug 的形式出现，排查成本比现在高得多。

## 开启方式和检查内容

下面的代码是入口文件的标准写法，把整个应用包起来：

```jsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

const root = createRoot(document.getElementById("root"));
root.render(
  <StrictMode>
    <App />
  </StrictMode>
);
```

包住的整棵树都会被检查，而且没法在子树里选择退出。也可以只包一部分，比如新写的模块先包上，老代码慢慢迁，这个时候检查范围就是被包住的那部分。

开发环境里它主要做三件事。组件函数会多渲染一次，用来发现渲染过程中的副作用，比如在渲染里改外部变量、往数组里 push，渲染两次结果就不一样了。effect 会经历一次挂载、卸载、再挂载的完整循环，用来发现没写清理函数的 effect。还有就是对已弃用 API 的警告，比如旧式的字符串 ref、findDOMNode 这类。

版本之间有区别，这一点容易搞混。React 17 的 StrictMode 只双重调用渲染函数，effect 不会跑两遍；React 18 起才加上 effect 的挂载卸载再挂载。所以从 17 升到 18 的项目，经常突然发现请求变两次了，代码其实没变，是检查变严了。

## effect 跑两遍说明什么

再来看看最常见的报错场景，一个订阅了事件但没清理的 effect：

```jsx
useEffect(() => {
  window.addEventListener("resize", onResize);
  // 忘了 return 清理函数
}, []);
```

正常挂载时绑一次，看起来没问题。但是组件卸载再重新挂载，旧的监听还在，新的又绑一个，onResize 就被调两次。路由切来切去几次，监听越积越多。StrictMode 在开发环境主动模拟了这个卸载再挂载的过程，让问题立刻暴露，而不是等用户在页面里逛了十分钟才出现。

补上清理函数就好了：

```jsx
useEffect(() => {
  window.addEventListener("resize", onResize);
  return () => window.removeEventListener("resize", onResize);
}, []);
```

可以看出，正确的 effect 应该能承受挂载、卸载、再挂载的循环，跑几遍结果都一样。订阅、定时器、WebSocket 连接、第三方库的初始化，都是这个道理：setup 和 cleanup 必须成对出现。

数据请求也是同样的逻辑。effect 里发请求，清理函数里用 AbortController 取消或者设一个忽略标记，第二次挂载发的新请求就不会和第一次的打架。如果请求在开发环境发了两次但页面结果是对的，其实不用慌，生产环境只发一次；要修的是竞态，不是次数本身。

## 渲染不纯长什么样

双重渲染查的是另一类问题。下面的代码在渲染里改了外部变量：

```js
let count = 0;

function Counter() {
  count += 1; // 渲染时改外部状态
  return <div>{count}</div>;
}
```

渲染函数应该是纯的：同样的 props 和 state 进去，同样的 JSX 出来，中间不产生任何外部可见的变化。React 在并发模式下可能渲染到一半放弃、或者渲染多次只提交一次，渲染里有副作用的话，放弃的那次渲染留下的痕迹就成了 bug。StrictMode 多渲染一次，就是让这类问题在开发时先现形，数字对不上、列表多一项，都是信号。

useState 的初始化函数、useMemo 的计算函数也会被双重调用，道理一样，里面别放副作用。随机数、Date.now() 这类不确定的东西放在渲染里，每次结果都不同，同样会被双重渲染放大出来，该挪到 state 初始化或者事件处理里去。

## 和关掉它对比

遇到 effect 跑两遍，最省事的办法是把 StrictMode 删掉，控制台立刻清净。但是这样等于把检查关了，问题还在，只是推迟到生产环境以更难查的形式出现。判断很明确：新项目默认开着，老项目升级后暴露出一批问题，逐个修 effect 的清理，比关掉划算。

实在有第三方库在 StrictMode 下行为异常、又改不了的，可以把那一小块组件挪到 StrictMode 外面单独渲染，范围越小越好。整站关掉是最后手段，而且应该记下来以后补回来。

还有个误解要澄清：StrictMode 不会让生产环境变慢，也不会改变生产行为，构建时相关代码就被剔除了。线上出问题查不到 StrictMode 头上，它只在开发时多跑几遍。

## 几个边界

埋点和分析类 effect 在开发环境会发两次，这是预期行为，别为了让数据好看在 effect 里加防重复的标记，那种标记到了生产环境反而会挡掉正常上报。要区分环境就用 process.env.NODE_ENV 判断，或者接受开发数据不准。

双重调用只发生在开发环境，且只针对被 StrictMode 包住的树。组件在树外渲染、或者用 ReactDOM 之外的方式挂载，都不受检查。排查「为什么这个组件 effect 只跑一次」的时候，先看它在不在 StrictMode 里面。

最后，StrictMode 查出的是「能不能承受重复执行」，查不出逻辑本身对不对。effect 清理写全了、渲染纯了，它就安静了，剩下的 bug 还得靠测试和代码审查。它更像一个免费的压力测试，开发时多跑一遍，换生产环境少出一种偶发问题，这个交换是值的，前提是别一看到日志翻倍就把它关掉。
