---
author: Marshall
pubDatetime: 2026-04-12T13:27:38Z
title: "useTransition"
slug: react-usetransition
featured: false
draft: false
tags:
  - React
description: "切 tab 时新页面渲染要 300ms，这期间输入框打字都卡。useTransition 把这次更新标成低优先级，输入先响应，重渲染在后台慢慢算，算完再切过去。"
---

一个页面有三个 tab，其中一个 tab 里是几千行数据的图表。点过去，整个界面卡住小半秒，连顶部搜索框打字都不跟手。原因不复杂：setTab 触发的渲染太重，React 在渲染完成之前，主线程被占着，输入事件排队等。

解法不是把图表做轻（当然能做轻最好），而是告诉 React：这次更新不急，输入先处理。useTransition 干的就是这件事，把包在 startTransition 里的状态更新标成低优先级。

## 用法

```tsx
function TabContainer() {
  const [tab, setTab] = useState('about');
  const [isPending, startTransition] = useTransition();

  function selectTab(nextTab: string) {
    startTransition(() => {
      setTab(nextTab);
    });
  }

  return (
    <>
      <TabButton onClick={() => selectTab('about')}>简介</TabButton>
      <TabButton onClick={() => selectTab('chart')}>图表</TabButton>
      {isPending && <span>加载中…</span>}
      {tab === 'about' && <About />}
      {tab === 'chart' && <HeavyChart />}
    </>
  );
}
```

点「图表」之后，旧 tab 还留在屏幕上，isPending 变 true，可以给按钮加个弱化的样式表示正在切换。HeavyChart 的渲染在后台进行，中间用户打字、点别的按钮，React 会先处理这些高优先级更新，重渲染被打断后重新开始算。算完了一次性切过去，不会出现渲染一半的中间状态。

对比一下不用 transition 的写法：点击后界面直接冻结到渲染完成，用户不知道点没点上，很容易连点。加了 transition 至少旧界面还能操作，isPending 也给了反馈。

## 背后是并发渲染

React 18 的并发渲染允许渲染被打断、暂停、放弃。普通更新是同步事务，开始渲染就一口气跑完；transition 更新可以中途让路。React 保证最终提交到 DOM 的是一致的完整结果，不会画一半。

这也带来一个要求：组件渲染必须是纯的。同一次渲染可能被放弃重来，渲染函数里如果有副作用，比如改外部变量、发请求，就会执行多次或者执行了又被丢弃。这类代码本来就不该写在渲染里，并发模式只是把问题放大到能看见。

## 和 useDeferredValue 的区别

两个都是降优先级，区别在手里有没有 setter。自己控制状态更新，用 useTransition 把 setState 包起来。状态来自 props 或者别的 hook，改不了它的更新方式，就用 useDeferredValue 把值「延迟」一份，旧值先渲染，新值慢慢跟上。搜索框过滤大列表是典型场景：输入框本身用实时值，列表用 deferred 值，列表渲染慢不拖输入。

再来看看防抖。防抖是等用户停手 300ms 再更新，省的是请求次数；transition 是更新立刻开始算，但不堵输入。两者解决的问题不一样，可以叠加：输入防抖发请求，返回结果用 transition 更新列表。

## 坑

startTransition 的回调必须是同步的。回调里写 setTimeout 或者 await，之后的 setState 就不在 transition 范围里了，优先级标记丢掉。异步场景下 React 19 支持传 async 函数，18 里不行，版本要对上。

transition 不能用来控制文本输入。输入框的 value 如果绑在 transition 更新的状态上，打字会明显延迟甚至丢字，React 官方直接禁止这种用法。输入状态保持高优先级，要延迟的是输入引发的重渲染部分。

还有一个预期管理问题：transition 不会让重渲染变快，总计算量一点没少，只是把卡顿从「界面冻住」换成「旧界面多停留一会儿」。图表本身渲染要 2 秒，transition 也救不了，该做虚拟列表、分页、Web Worker 的还是得做。

isPending 的用法也有讲究。它适合做弱提示：按钮文字变淡、列表加一层半透明、角落转个小圈。不适合拿来替代骨架屏整页切换，因为 transition 的意义就是旧界面留着，把旧界面盖掉等于把好处扔了。另外 isPending 至少会闪一下，更新很快完成时提示一闪而过反而显得抖，可以加个延迟，超过 200ms 还没完成再显示提示。

适用边界就这么多：更新重、可以晚一点生效、旧界面留着没问题，用 transition。更新本身轻，或者结果必须立刻可见，比如提交按钮的 loading 状态，就正常 setState，别套一层。
