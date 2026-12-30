---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "React Devtools"
slug: react-devtools
featured: false
draft: false
tags:
  - React
description: "在打开网页后，Chrome 右上角的 devtools 会有几种图标，分别是以下情况会出现："
---

## 扩展栏上的图标

在打开网页后，Chrome 右上角的 devtools 会有几种图标，分别是以下情况会出现：

|                                                                                                                                                                                                                                                        |                                                              |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------ |
| 图标                                                                                                                                                                                                                                                   | 含义                                                         |
| ![](https://fe-traning.feishu.cn/space/api/box/stream/download/asynccode/?code=NzhiNmRhZTJlODM1MjM5MGY5YWY0MmY1Y2Q4MjYzNzBfdWk1UklxZHdlZnRTTGtINm1kbko4NEJ1U1pqQTVFWUVfVG9rZW46VWlMQ2JsYnNkb1FlSXl4MUs4c2NQb2Z2blVmXzE3NDY2OTQzOTc6MTc0NjY5Nzk5N19WNA) | 当前 React 处于 development 环境                             |
| ![](https://fe-traning.feishu.cn/space/api/box/stream/download/asynccode/?code=NDQ3MmUxZmFjYmQyMjExNDM1NjQ2MmNjZmVlMmJjNjRfWURKVjAydFIxOGhmT2JxWUk4d3FxcjJVZ2Y2UEthMjBfVG9rZW46Rkc4M2J4TnZtb09wVUN4WVF4WmNnWHd3bkZmXzE3NDY2OTQzOTc6MTc0NjY5Nzk5N19WNA) | 当前 React 已经是 production 环境了                          |
| ![](https://fe-traning.feishu.cn/space/api/box/stream/download/asynccode/?code=NDRlMmVkNWQxMmMzYmE1ZGY5M2Y0ZTRkYmFiNTRhYzBfektManJ0cUJ5TXRUOXRDQUtBdHBTeUV0VGt5dTJ1Q2xfVG9rZW46QjlnSmJNVDh6b0I2TFR4T0pYMmM1MXhRbk5iXzE3NDY2OTQzOTc6MTc0NjY5Nzk5N19WNA) | 没有检测到 React                                             |
| ![](https://fe-traning.feishu.cn/space/api/box/stream/download/asynccode/?code=YmU2NzYwOTNjNDM4ODgwOWRjZDc4YWFlY2RlNWVkMjRfbmpTWmd4RW8zZG1IaExpbzQxMk5qN2JwRHVqWmRXVlJfVG9rZW46S0ZmSWI0UnRnb2tiV014TndzZ2NOSVB4bkVoXzE3NDY2OTQzOTc6MTc0NjY5Nzk5N19WNA) | 检测到当前的 React 版本比较老，一般是 React15 以及更早的版本 |

## React DevTools UI

在打开控制台后，React DevTools 会提供两个页面：`Components`, `Profiler`，接下来将逐一分析它们所包含的功能。

![](https://fe-traning.feishu.cn/space/api/box/stream/download/asynccode/?code=N2M5MTVhNDkyODQ1NGNiMzUwYmUxNTM5MmU3ZTViZWJfQnVGUUYyazVDdERmNk5kT1N5QkZTWVMxNlRmT1B1RFVfVG9rZW46VnFhYmJ6TG9Yb2xUUVZ4RzI0VmNWcVhvbkFnXzE3NDY2OTQzOTc6MTc0NjY5Nzk5N19WNA)

### Components

> 本文使用的代码为
>
> ![](https://fe-traning.feishu.cn/space/api/box/stream/download/asynccode/?code=NGMyNGYwYjNkMmMxZTJmMWZkNmMzN2NkZjU3ZjE4YWVfcWtJWTlpSHNxak81UnIxZWhmcGNrSVFLNERqMkRhcm5fVG9rZW46R3M0ZWJqaHIwbzhoUDB4Nk9HRmNwUTY0bjJjXzE3NDY2OTQzOTc6MTc0NjY5Nzk5N19WNA)

当打开 Components 页后，可以看到它将 React 结构树列出来了

![](https://fe-traning.feishu.cn/space/api/box/stream/download/asynccode/?code=ZGMzYjhlMjQ1NWE2MTExOGNmZDhjYTRjMGNhM2E2ZDdfMGdrZ05ySzlDWGxWblVhYU9pOTBtcExwT3hBbHZnY1NfVG9rZW46SVZNSWJiMFVRb0lJcTR4VVF4QWNQWHY3blhlXzE3NDY2OTQzOTc6MTc0NjY5Nzk5N19WNA)

并且 Components 还提供了一个拾取工具，它和 Chrome Devtools 的拾取工具其实差不多，但是 Components 的拾取工具会定位到 React 结构树的位置。

![](https://fe-traning.feishu.cn/space/api/box/stream/download/asynccode/?code=YzllMDgzNDVlMmMzZWQ2M2VhMDVjNzhjMTVlNDExZTVfM21jT1pwZmxwS3V1V0xaZWhFc3VoSnVwOEZkV3lYdmFfVG9rZW46R3l0WGJpajZDb29OQVR4ZEw2WmM2VWZ4blBoXzE3NDY2OTQzOTc6MTc0NjY5Nzk5N19WNA)

在使用了某些工具后，可能会导致结构树被侵入，导致阅读性下降，这个时候可以双击目标组件来查看详细的结构信息，例如我双击一下`App`。

![](https://fe-traning.feishu.cn/space/api/box/stream/download/asynccode/?code=MmY3MWUwZWU1ZTAwNDM3Mzk2MzliZjk2MjNjYWM0NTFfTm10dkN3UXdVQnNVRmtSd0c0VlR3OHBjQkpxMEExNUZfVG9rZW46Q2N1Q2I4UXJ2b0lGQVR4b0xLNWNyM2RubnllXzE3NDY2OTQzOTc6MTc0NjY5Nzk5N19WNA)

这个时候结构就非常明了了。

这里还要提一下拾取工具右边的文字，它会显示组件在全局结构树的层级。例如在下面的图中，我在`function App()`中渲染了`Card Header` ，所以这里显示了 App NextUI.CardHeader

![](https://fe-traning.feishu.cn/space/api/box/stream/download/asynccode/?code=ODc1YTE4ZGJmMTM4NjQ3OGUwZGFhODk3M2M2NGY3NzJfQW9xUDAyZXRPeThweWhySTVoams0UFQ2bDQ1cjlVUVRfVG9rZW46RTlKaWJ2WVlnb2xKV1Z4Q2VxY2NzOGt5bjNmXzE3NDY2OTQzOTc6MTc0NjY5Nzk5N19WNA)

当你选中某个组件后，右侧会显示组件的相关信息，有`props`,`hooks`,`rendered by`,`source`。

![](https://fe-traning.feishu.cn/space/api/box/stream/download/asynccode/?code=ZjdjNjE0YTViYTkxMWY2NzRmZmRjN2FiZmMwNmZiM2ZfSWpuOXlxNEFLMXlWSk1mMmhFblVHN0JBWjdSMVZselRfVG9rZW46VUVFbWJldFBSbzFqY2x4YTVYR2M5bU5Pblc1XzE3NDY2OTQzOTc6MTc0NjY5Nzk5N19WNA)

可以看出，`props`就是你给组件传的`props`，并且你还可以修改黄色高亮的 props。

`hooks` 会显示你在组件里用了什么 Hook，比如我在 App 添加以下代码：

```TypeScript
  useEffect(() => { console.log('effect1') }, [])
  const [text, setText] = useState("text")
  useEffect(() => { console.log('effect2') }, [])
  const [arr, setArr] = useState([1, 2, 3])
```

此时 React Devtools 会显示：

![](https://fe-traning.feishu.cn/space/api/box/stream/download/asynccode/?code=MGEwYmIyMTRhZGJlNDY0ZTA2OTFmMDczYmMxNDY3YTZfdE90RWpTeURIYkNrcm9pOTkxRlZJU3dwTjFEWDhIOXNfVG9rZW46VXBWRmJxYlhzb1lqd0x4NjhKWWNSZGI1blBmXzE3NDY2OTQzOTc6MTc0NjY5Nzk5N19WNA)

你还可以点击右上角的魔法笔图标显示 hook names：

![](https://fe-traning.feishu.cn/space/api/box/stream/download/asynccode/?code=NmVhMThjNjA4OTEwNjUwZmE5YjE2OTEwMGZmMWVmZmFfdFdRUmNmWlY5Z3BKZlZWbmp2MDh2ZnlFZW0yQTVCcEZfVG9rZW46Tkk5NGJKSXhrb1NtNEF4Yk9CN2NmRlU1bjZEXzE3NDY2OTQzOTc6MTc0NjY5Nzk5N19WNA)

并且当你通过点击相应的值进行修改（仅支持修改 number,string,object,array，像 Map,Set,Date,Symbol 是不能修改的）。

![](https://fe-traning.feishu.cn/space/api/box/stream/download/asynccode/?code=NTc0ZTVkNjk1ZjUxZDhjOTY4NTdhMDgyNmM1OTc1MzFfZ3dvR1F3Y2l4WnhXTHdsSzlIRlpOcUxhQWhGSzM2ckVfVG9rZW46UGFYbWJiZXhmb2x2OFJ4aDV0MGNyczljblh2XzE3NDY2OTQzOTc6MTc0NjY5Nzk5N19WNA)

剩下两个`rendered by`,`source`也没什么好说的了，很直观的就能看出来它们的作用。

接着不得不说的就是右侧顶部的工具栏了：

![](https://fe-traning.feishu.cn/space/api/box/stream/download/asynccode/?code=MzNiODZjNjBlZDQwZWQwOTQ1MTE5ZGIzZDNlZjVjY2ZfeW8zRVhvc3A1SVJUd0dSSGNzV1BjNDRTZmZibW1JVlFfVG9rZW46TjVMM2JWZjV5b2pDOFh4a2hnTGNCUkpCblhiXzE3NDY2OTQzOTc6MTc0NjY5Nzk5N19WNA)

第一个可以帮你在编辑器中定位这个组件代码的位置，第二项就是让 Suspense 组件显示 fallback，第三项就是在 Chrome Devtools 定位这个组件在 DOM 树中的位置，第四项就是在控制台中打印这个组件，第五项就是在 Chrome Devtools 的 Source 页定位这个组件的代码。

最后还有这个必须得提一下，左侧就是个搜索栏，支持文本和正则。

![](https://fe-traning.feishu.cn/space/api/box/stream/download/asynccode/?code=NGU0Y2FjZmFlYWYzNmIwNTdiMDdjMjgwZDUwOWRmMzlfUEFKSThXbVpnZk1Uc0VlSElSZHFOdExyZ1JjeTNOc1RfVG9rZW46REdGVmJoOXVFb1hXNVl4TlhXN2NtSzdKbnVoXzE3NDY2OTQzOTc6MTc0NjY5Nzk5N19WNA)

右侧就是打开设置界面，这个设置非常重要，提供了很多提高效率的功能：

![](https://fe-traning.feishu.cn/space/api/box/stream/download/asynccode/?code=YmM5N2U2OTE3MmZmMmFhODVjM2Y1NmI5MzNmOTM4MDlfQUV1bjFWbVQzbGpxd1Mxa3BaczM0Qk1DbzB1WEJLdEVfVG9rZW46Qk4wRWJHZFNUb3FMb1Z4WllYUmNrUENGbjBlXzE3NDY2OTQzOTc6MTc0NjY5Nzk5N19WNA)

第一个页面 General，可以切换主题，修改显示密度，然后就是一个非常重要的功能，勾选它可以在组件渲染的时候高亮出来，例如：

![](https://fe-traning.feishu.cn/space/api/box/stream/download/asynccode/?code=NjZmYmZkZGUzNTNhMGZmZDA1NTE2Y2E1ZjhiYTVjMjFfMUhCaW85TmpBOFBYMGtpc0FWd2duczV0QkZBVzlIcUxfVG9rZW46TllETWJKMU9yb3JjeVR4RjJFV2NQbjZpbnZiXzE3NDY2OTQzOTc6MTc0NjY5Nzk5N19WNA)

然后就是 Debugging 页，这个页面分别提供了四个功能

-   Append component stacks to console warnings and errors.(将组件堆栈附加到控制台警告和错误。)
-   Show inline warnings and errors. (显示内联警告和错误）
-   Break on warnings
-   Hide logs during second render in Strict Mode

第一项的作用是：当 React devtools 运行后，如果有`console.warn`或`console.error`输出，就会将这个组件的堆栈附加到输出上面，例如下图（上半部分是没开启的情况，下半部分是开启后的情况）

![](https://fe-traning.feishu.cn/space/api/box/stream/download/asynccode/?code=YmNjMzBhNDJmNDljNGJiMTdkYjRjZDk1ODI3YzMwNWRfNmdaZnZTRGpDSXVOM0Q4TmYzNGVjNnNJWmsxVkJZR3VfVG9rZW46TDZLZ2JQYTZzb2VkdnB4emZ1dmN1d2FDbjlkXzE3NDY2OTQzOTc6MTc0NjY5Nzk5N19WNA)

第二项的作用是：当你开启后，如果有警告和错误，它会在 Component 页面的结构树上的组件位置内联显示，例如下图：

![](https://fe-traning.feishu.cn/space/api/box/stream/download/asynccode/?code=NjFkMDQyZjJkMzdjYjhjMmNmNzI4N2FmNThhODBlZWNfU0pDUWhrOHJsV2w5NXpoa3l4V0R5UE1Jdm9ZaXBWZzZfVG9rZW46TU9kcWJVelBDb0VJMVB4MzVqdWNMY3pJbmFjXzE3NDY2OTQzOTc6MTc0NjY5Nzk5N19WNA)

第三项的作用是：在有`console.warn`输出的时候触发断点

![](https://fe-traning.feishu.cn/space/api/box/stream/download/asynccode/?code=ZTU2MDEzNzlmM2RlMzk2ZmVmMzMzNzQ2YTllMTg4NTdfWUdVdVoxcmtncnM1WHFCMHZXdHNyQkhlcWRPUmM2cjJfVG9rZW46U3ZUN2J3RXh4b2VLVFF4SHpJRmMzdVFFblFmXzE3NDY2OTQzOTc6MTc0NjY5Nzk5N19WNA)

但是要注意，Chrome Devtools 可能会忽略这个行为，如果要让这个功能正常运作，就要在 Chrome Devtools -> 设置 -> 忽略列表 -> 取消 来源映射中的已知第三方脚本

![](https://fe-traning.feishu.cn/space/api/box/stream/download/asynccode/?code=NzA0ZTUwNjczMTM5YTJlZjg1YTIzMDU4YzBlOGUwYmZfZGFtTE00MWhlOWJLNnBFd3ZRMEdnMUtGYklqdFdnSWZfVG9rZW46QU4zQ2JocW96b0VJS1p4dXRlcWNJbFRmbjZjXzE3NDY2OTQzOTc6MTc0NjY5Nzk5N19WNA)

第四项就很简单了，当你在开发环境下启用了 StrictMode 时，组件会渲染两次，如果你在组件调用了`console.log`，那么会打印两次，如果你没有勾选的话，这两次的消息都会显示，如果你取消勾选就不会显示了。

接着设置第三页 Components，这个页面罗列了一些功能：

-   Expand component tree by default （默认展开组件树）
-   Always parse hook names from source （始终从源代码解析 Hook 名）
-   Open in Editor URL （打开源代码的时候调用的 URL，例如 vscode 是`vscode://file/{path}:{line}`，调用这个私有协议就可以在 vscode 打开相应代码并定位到指定行数了）
-   Hide components where （过滤功能，符合条件的组件就不会显示在结构树里了）

![](https://fe-traning.feishu.cn/space/api/box/stream/download/asynccode/?code=YTg4YmQ3YTBjODJmMTc1MDM0YzU5OTMxYzU2MmVlM2JfRm96WWRZeEcwemU3NzlXTDdJcjhETlV5QVZjSEJ6RHlfVG9rZW46UDJ6cmJjM2Nib1lLYkN4NHE2U2N4WXJxbkVoXzE3NDY2OTQzOTc6MTc0NjY5Nzk5N19WNA)

### Profiler

虽然 React 官方提供了一个 Profiler API，但是对代码有一定侵入性，而且还会有性能损耗，所以可以试试使用 React Devtools Profiler 去分析相关信息。

![](https://fe-traning.feishu.cn/space/api/box/stream/download/asynccode/?code=OTdkMjk2MWQ1NGI5ZTA1MDc1Y2RlZTA1NGU0Mjc3YzZfYmsxamM0OVk3WWdabHd3SU9OUUdQWlQxQ3dmaWYzVzZfVG9rZW46TTVZdmI4UDBvb3ZtRmh4Q1oyOGNjQmVGblJjXzE3NDY2OTQzOTc6MTc0NjY5Nzk5N19WNA)

顶部的工具栏从左到右看，分别是

-   开始录制
-   刷新页面并开始录制
-   清除记录的数据
-   导出数据
-   导入数据
-   火焰图
-   渲染耗时排行
-   Timeline 图显示渲染信息
-   设置
-   选择某一次 commit

![](https://fe-traning.feishu.cn/space/api/box/stream/download/asynccode/?code=N2MxZDI2ODI2YWIxYTFlNDg1ZmMzZWVjZGQ5NmEzM2RfcXRoeG1IMFRKTXBHVjFTMnRFS213YjFhUktHMmJRdEtfVG9rZW46TzlWdmJoYlNEb283ZG54Nkc1aWNVTlp6bnVlXzE3NDY2OTQzOTc6MTc0NjY5Nzk5N19WNA)

我从头开始录制了渲染过程，可以看出第一次渲染花了 12.3ms，NextUIProvider 以及它的子组件总共渲染花费了 12.1ms，以及右侧的 Commit information 还会显示这个组件是因为什么原因导致的 update。

并且如果在录制期间发生了多次更新，还可以通过选择相应的 commit 去查看相关信息。
