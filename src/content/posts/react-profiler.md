---
author: Marshall
pubDatetime: 2026-05-22T11:36:00Z
title: "Profiler"
slug: react-profiler
featured: false
draft: false
tags:
  - React
description: "页面卡但不知道卡在哪棵子树。用 Profiler 包住组件，onRender 回调里 actualDuration 和 baseDuration 一比就知道 memo 有没有起作用。"
---

页面点了没反应、输入框打字延迟，怀疑是某个组件重渲染太重。靠猜不靠谱，得量。React DevTools 的 Profiler 面板能录一次交互看火焰图，但是有时候想把测量结果打进日志、或者在自动化测试里断言渲染耗时，这个时候就需要编程式的 `<Profiler>` 组件。

用法就是把要测的子树包起来，给一个 id 和 onRender 回调，子树每次提交更新，React 就调用一次回调，把这次渲染花了多久传进来。

## onRender 拿到什么

下面的代码是最小用法，包住整个 App：

```jsx
<Profiler id="App" onRender={onRender}>
  <App />
</Profiler>

function onRender(id, phase, actualDuration, baseDuration, startTime, commitTime) {
  console.log(id, phase, actualDuration, baseDuration);
}
```

参数逐个看：

- `id`：就是 Profiler 上写的那个字符串，多个 Profiler 时靠它区分是哪部分。
- `phase`：`mount`、`update` 或 `nested-update`，区分首次挂载还是后续更新。
- `actualDuration`：这次实际渲染这棵子树的毫秒数。
- `baseDuration`：估算值，假设没有任何 memo 优化、整棵子树重渲染要花多久，按每个组件最近一次渲染耗时累加。
- `startTime`、`commitTime`：这次更新开始渲染和提交的时间戳。commitTime 在同一次提交的所有 Profiler 之间是共享的，可以拿来把几棵子树的记录归到同一次提交。

真正有用的是 actualDuration 和 baseDuration 的对比。假设 Sidebar 的 baseDuration 是 12ms，加了 memo 之后 update 时 actualDuration 降到 0.3ms，说明优化生效，大部分子组件被跳过了。如果 actualDuration 一直贴着 baseDuration，比如 11.8ms 对 12ms，那 memo 等于没起作用，要去查 props 是不是每次都是新引用。挂载时两者接近是正常的，优化效果要看 update 阶段。

## 分开测、嵌套测

一棵树测出一个总数还不够定位。下面的代码把侧边栏和内容区分开测，内容区里再嵌套测编辑器：

```jsx
<App>
  <Profiler id="Sidebar" onRender={onRender}>
    <Sidebar />
  </Profiler>
  <Profiler id="Content" onRender={onRender}>
    <Content>
      <Profiler id="Editor" onRender={onRender}>
        <Editor />
      </Profiler>
      <Preview />
    </Content>
  </Profiler>
</App>
```

可以看出嵌套之后 Editor 的耗时同时算在 Content 里，两边相减就是 Preview 和 Content 本身的开销。定位卡顿一般就这样一层层往下收窄，先看哪棵子树 actualDuration 最大，再往里加 Profiler。

和 DevTools 面板比，`<Profiler>` 的好处是数据在代码里，能上报、能写断言；坏处是对代码有侵入，包一层组件，测完还得拆。只是一次性排查问题，DevTools 面板更省事，不用改代码；要长期监控某块区域的渲染耗时，或者 CI 里卡性能回归，才值得把 Profiler 留在代码里。

## 生产环境默认关着

性能分析本身有额外开销，所以生产构建里 Profiler 默认是禁用的，onRender 不会调用。真要在生产环境测，得换带 profiling 的特殊生产构建，比如 `yarn build --profile`。

这个坑容易踩在「本地测得好好的，上线日志里一条记录都没有」，其实就是生产构建把 Profiler 关了。另外 actualDuration 是开发构建下量的，开发构建本身比生产慢，数字只能横向对比、看相对变化，拿它当用户实际感受到的耗时会偏大。
