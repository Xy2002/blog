---
author: Marshall
pubDatetime: 2026-04-12T13:27:00Z
title: "shouldComponentUpdate"
slug: should-component-update
featured: false
draft: false
tags:
  - React
description: "类组件父级每秒 tick 一次，子组件内容没变也跟着重渲染。shouldComponentUpdate 返回 false 跳过渲染，但 PureComponent 和 memo 往往是更好的选择。"
---

父组件有个每秒更新一次的计时器，子组件显示的是一篇文章的标题和正文，内容根本不变。但是父组件一重渲染，子组件就跟着重渲染，正文越长浪费越明显。

类组件里挡住这种重渲染的方法是 `shouldComponentUpdate`。它在收到新的 props 或 state、渲染之前被调用，返回 `false` 就跳过这次渲染。默认返回 `true`，其实就是默认不挡。

## 只比关心的字段

函数签名是 `shouldComponentUpdate(nextProps, nextState, nextContext)`，`next` 开头的是即将到来的新值，`this.props` 和 `this.state` 是当前值。思路是只比真正影响显示的字段。下面的代码里，子组件只关心标题和正文：

```jsx
class Article extends React.Component {
  shouldComponentUpdate(nextProps) {
    return (
      nextProps.title !== this.props.title ||
      nextProps.content !== this.props.content
    );
  }

  render() {
    return (
      <article>
        <h1>{this.props.title}</h1>
        <p>{this.props.content}</p>
      </article>
    );
  }
}
```

父组件 tick 时传下来的 `title` 和 `content` 没变，返回 `false`，渲染就跳过了。可以看出这个方法本质上是个守门员，判断标准完全由自己写，写漏了字段，界面就会停在旧值上不动。

但是有两个时机它不会被调用：首次渲染和 `forceUpdate`。所以别指望靠它拦截所有渲染，它管的只是 props 和 state 变化触发的更新。

## PureComponent 和 memo 怎么选

手写比较容易漏，其实多数情况下不用手写。类组件换成 `PureComponent`，它会自动浅比较 props 和 state，全相等就跳过渲染。下面的代码和上面效果接近，但是不用维护字段列表：

```jsx
class Article extends React.PureComponent {
  render() {
    return (
      <article>
        <h1>{this.props.title}</h1>
        <p>{this.props.content}</p>
      </article>
    );
  }
}
```

再来看看函数组件的对应物 `memo`。`memo` 只比 props，组件自己的 state 变了照样渲染；`shouldComponentUpdate` 能同时看 props、state 和旧 Context，管得更宽。判断是这样：新代码用函数组件加 `memo`，老类组件优先 `PureComponent`，只有比较逻辑特殊、比如只关心某个 id 字段时，才手写 `shouldComponentUpdate`。

## 深比较和原地修改

浅比较有个前提：数据不能原地改。下面的代码把对象改了再传下去，引用没变，浅比较认为相等，界面就不更新了：

```jsx
// 坑：改的是同一个对象
this.state.article.title = "新标题";
this.setState({ article: this.state.article });

// 正确：换一个新对象
this.setState({
  article: { ...this.state.article, title: "新标题" },
});
```

这个时候有人会想在 `shouldComponentUpdate` 里做深比较，或者直接 `JSON.stringify` 两边比字符串。不要这么干，深比较的开销随数据结构走，完全不可预测，数据大了能把页面卡住好几秒，最坏的情况直接把应用拖崩。

正确的做法是让数据保持不可变，改了就换新引用，浅比较自然就准了。其实 `PureComponent` 和 `memo` 依赖的也是这个前提，数据层先守规矩，优化层才有得谈。

## 返回 false 的边界

返回 `false` 挡住的只是这个组件自己的渲染。子组件自己的 state 变了，照样会重新渲染，父级挡不住。而且返回 `false` 也不是铁律，React 只是把它当提示，出于其他原因仍然可能选择重渲染。

还有一个容易混的点：新 Context 的值变化会穿过返回 `false` 的组件，消费者该更新还是更新；旧 Context 则会被挡住，读到旧值。老项目里 Context 不更新，先查中间有没有组件返回了 `false`。

最后一条边界：这个方法仅仅是性能优化。组件不用它就出 bug 的话，先修组件本身和数据流，不要靠返回 `false` 把问题盖住，盖住的 bug 迟早在别处冒出来。
