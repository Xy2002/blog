---
author: Marshall
pubDatetime: 2026-04-12T13:27:19Z
title: "useDebugValue"
slug: react-usedebugvalue
featured: false
draft: false
tags:
  - React
description: "自定义 Hook 在 React DevTools 里只显示一串内部 state 时，用 useDebugValue 给它一个能看懂的标签，格式化函数只在检查组件时才跑。"
---

写了一个 useOnlineStatus，组件里用着没问题。打开 React DevTools 想确认当前到底是离线还是在线，看到的是 Hook 列表里一个布尔值，还得数它是第几个 Hook 才能对上号。

自定义 Hook 内部的 state 越多，这个问题越明显。一个 useForm 里有 values、errors、touched、isSubmitting 四个状态，DevTools 里就是四个没有名字的格子。这个时候 useDebugValue 的作用就出来了：给自定义 Hook 在 DevTools 里挂一个可读的标签，一眼能看出它现在处于什么状态。

## 给 Hook 一个标签

用法只有一行，放在自定义 Hook 的顶层，把想显示的值传进去。下面的代码是完整的 useOnlineStatus：

```js
import { useDebugValue, useEffect, useState } from "react";

function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  useDebugValue(isOnline ? "Online" : "Offline");
  return isOnline;
}
```

在 DevTools 里选中用了这个 Hook 的组件，Hooks 区域会显示 useOnlineStatus: "Online"，不用再去猜那个布尔值是干什么的。其实 Hook 名字本身 DevTools 也能显示，前提是函数有名字、没有被压缩改名；useDebugValue 补的是状态值这一半。

要注意它只能用在自定义 Hook 里面，直接写在组件函数里没有意义，组件的状态本来就有名字。也不用担心生产环境，它只影响 DevTools 的显示，不参与渲染，生产构建里基本没有开销。

## 格式化别提前算

再来看看第二个参数 format。有些状态直接显示出来没法看，比如一个时间戳，或者一个很大的对象。这个时候可以传一个格式化函数：

```js
function useLastSync() {
  const [syncedAt, setSyncedAt] = useState(null);

  useDebugValue(syncedAt, ts =>
    ts === null ? "从未同步" : new Date(ts).toLocaleTimeString()
  );
  return syncedAt;
}
```

关键在于 format 只在 DevTools 里检查这个组件时才被调用，平时渲染根本不执行。所以格式化写得贵一点也没关系，把整个状态对象 JSON.stringify 一遍都可以，不会拖慢页面。反过来，如果自己先把字符串拼好再传给 useDebugValue，那个拼接每次渲染都会跑，等于白白加了一份开销。贵的操作放进 format 函数里，这是这个 API 唯一值得记的细节。

一个 Hook 里可以多次调用 useDebugValue，标签会按调用顺序依次显示。比如 useForm 可以同时标出字段数和是否脏了：

```js
useDebugValue(Object.keys(values).length + " 个字段");
useDebugValue(isDirty ? "已修改" : "未修改");
```

但是别贪多，两三个标签就够了。标得太多，DevTools 里反而挤成一团，找信息比不标还费劲。

## 和 console.log 对比

调试 Hook 状态最顺手的办法其实是 console.log，写起来快，信息也全。问题是它每次渲染都打，页面上有 20 个组件用这个 Hook，控制台瞬间被刷满；调试完忘了删，还会带到生产环境里去。

useDebugValue 没有这些毛病，不刷屏、不进生产、不用事后清理。代价是只能在 DevTools 里看，没法记录状态变化的历史，也没法打断点。判断很简单：临时查一个 bug，用 console.log 或者断点，查完删掉；Hook 要长期留在代码库里被反复使用，尤其是团队共用的、或者发成库的，加一行 useDebugValue，之后每次打开 DevTools 都省一点猜的时间。

还有一种做法是把调试信息塞进 Hook 的返回值，比如 return { value, __debug: {...} }。这其实是在污染 API，调用方每次解构都要多看一个用不上的字段，类型定义也跟着变脏。调试信息不该出现在业务接口里，useDebugValue 存在的意义就是把这两件事分开。

## 什么时候不值得加

只在一个组件里用的小 Hook，内部就一两个 state，DevTools 里对得上号，加标签纯属多一行噪音。Hook 返回值本身就是字符串或数字、含义一眼能懂的，也没必要。

真正值得加的是这几种：状态是枚举或者布尔组合、显示出来看不懂含义的；内部 state 有四五个、顺序容易记混的；写给别人用的库 Hook，调用方排查问题时只能看到黑盒的。

最后一个边界，useDebugValue 显示的是渲染时的值，它不会帮着发现状态为什么变成这样。状态来源搞不清的时候，还是得靠断点和 effect 里的日志。它解决的只是「现在是什么状态」这一件事，别指望它替代真正的调试手段。
