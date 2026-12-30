---
author: Marshall
pubDatetime: 2026-05-25T15:42:00Z
title: "React 开发者工具"
slug: react-devtools
featured: false
draft: false
tags:
  - React
description: "装了 React DevTools 扩展之后，Components 面板看 props 和 hooks，Profiler 面板录渲染耗时。图标颜色、拾取工具和设置项分别怎么用。"
---

组件渲染出来的 props 不对，在 Chrome 的 Elements 面板里只能看到 DOM，看不到 props 是什么、hooks 里存了什么状态。React DevTools 扩展补的就是这一层：打开控制台，多出 Components 和 Profiler 两个面板，一个看组件树和状态，一个录渲染性能。

## 扩展栏图标先看颜色

打开任意网页，Chrome 右上角扩展栏的 React 图标有四种状态，先看它就知道当前页面什么情况：

- 图标是彩色的：页面在跑 development 版 React，DevTools 功能完整。
- 图标是深色的：页面是 production 版，能看组件树，但是 Profiler 等功能受限。
- 图标是灰色的：页面上没检测到 React，面板里也不会有内容。
- 图标带警告样式：检测到的 React 版本太老，一般是 React 15 或更早，支持不完整。

排查「面板里什么都没有」的时候，先看图标是不是灰色，比翻设置快。

## Components 面板

打开控制台切到 Components，左侧是 React 组件树，右侧是选中组件的详情。几个常用操作：

拾取工具在面板左上角，点一下再到页面上悬停，点中的元素会在组件树里定位到对应组件。和 Chrome 自带的拾取工具其实差不多，区别是它定位的是组件而不是 DOM 节点。拾取工具右边会显示当前组件在整棵树里的层级路径，比如 App 里渲染了 CardHeader，路径就显示成 App 后面跟着 CardHeader。

组件树被高阶组件、memo 之类的包装层塞得很深、不好读的时候，双击目标组件，只展开它自己的子树，结构立刻清楚很多。左上角还有搜索框，支持文本和正则，按组件名找组件不用一层层点开。

选中组件后右侧有四块：props、hooks、rendered by、source。props 就是传进来的值，黄色高亮的可以直接点开改，改完页面立刻按新值重渲染，调试边界值不用改代码。hooks 列出组件里用到的 Hook 和当前值，下面的代码放进 App 里，面板里就能看到两个 useEffect 和两个 useState 按调用顺序排着：

```tsx
useEffect(() => { console.log('effect1') }, [])
const [text, setText] = useState('text')
useEffect(() => { console.log('effect2') }, [])
const [arr, setArr] = useState([1, 2, 3])
```

默认 hooks 只显示序号，点右上角的魔法棒图标可以解析出变量名，text 和 arr 就能对上号。值也可以点开修改，但只支持 number、string、object、array，Map、Set、Date、Symbol 改不了。rendered by 显示这个组件是被谁渲染的，source 能跳到源码位置，这两块看名字就知道用途。

右侧顶部的工具栏从左到右五个按钮：在编辑器中打开这个组件的源码、让 Suspense 组件显示 fallback、在 Elements 面板定位对应的 DOM 节点、在控制台打印这个组件、在 Sources 面板定位源码。调 Suspense 的 loading 效果时第二个最有用，不用真把请求弄慢。

## 设置里值得开的几项

点面板右上角的齿轮进设置，分三页。

General 页可以切主题和显示密度，还有一个很重要的开关：Highlight updates when components render。勾上之后组件重渲染时会在页面上闪一个框，框的颜色越偏红说明渲染越频繁。查「点一下按钮半个页面都在重渲染」这种问题，开着它操作一次就看出来了。

Debugging 页四个开关：

- Append component stacks to console warnings and errors：console.warn 和 console.error 后面附上组件堆栈，报错能直接定位到是哪个组件打的。
- Show inline warnings and errors：警告和错误直接内联显示在组件树对应组件旁边，不用切到 Console 面板找。
- Break on warnings：出现 console.warn 时自动断点。但是 Chrome DevTools 可能会忽略这个行为，要让它生效，得先去 Chrome DevTools 的设置里找到忽略列表，取消勾选「来源映射中的已知第三方脚本」。
- Hide logs during second render in Strict Mode：StrictMode 下组件渲染两次，console.log 会打两遍，勾上之后第二遍的日志隐藏。这个开关的语义有点绕，勾选是隐藏，不勾选两遍都显示。

Components 页四项：默认展开组件树、始终从源码解析 hook 名、Open in Editor URL、Hide components where。前两个看习惯。Open in Editor URL 是点「在编辑器中打开」时调用的地址，VS Code 填 `vscode://file/{path}:{line}`，点一下就能在 VS Code 里打开文件并定位到行。Hide components where 是过滤器，符合条件的组件不显示在树里，把 memo、forwardRef 这类包装层过滤掉，树能干净一大截。

## Profiler 面板

编程式的 Profiler API 对代码有侵入，还带性能损耗。一次性排查渲染性能，用面板里的 Profiler 更顺手，录完看火焰图。

顶部工具栏从左到右：开始录制、刷新页面并开始录制、清除已录数据、导出数据、导入数据、火焰图视图、渲染耗时排行视图、Timeline 视图、设置，右边是 commit 选择器。操作顺序是点开始录制，在页面上做一遍卡顿的操作，再点停止。

录完之后看火焰图：每根横条是一个组件，宽度是渲染耗时。举个实际数字，第一次渲染总共 12.3ms，其中 NextUIProvider 和它的子组件占了 12.1ms，那问题就锁定在这一棵子树里，往下点开看它内部谁最宽。右侧 Commit information 还会写明这个组件这次是因为什么 update 的，props 变了还是 state 变了。录制期间有多次更新的话，用 commit 选择器逐次切换看，每一次提交单独一张火焰图。

排行视图按耗时从高到低列组件，适合快速找最贵的那几个；火焰图适合看父子关系，判断耗时是组件自己花的还是子组件花的。先用排行锁定目标，再切火焰图看上下文，这个顺序比较省时间。

坑在 production 页面上：图标是深色的时候 Profiler 面板基本用不了，要测性能得在 development 构建下录。而且 development 构建本身就比 production 慢，录出来的 12.3ms 不能直接当用户感受到的耗时，只能用来比较改前改后、或者定位哪棵子树占比最高。
