---
author: Marshall
pubDatetime: 2026-04-12T13:25:43Z
title: "新旧 Context"
slug: react-context-old-vs-new
featured: false
draft: false
tags:
  - React
description: "主题色要穿过五层组件才能到按钮手里，旧 Context 靠 PropTypes 声明，新 Context 靠 createContext、Provider 和 useContext，两套写法的差别在哪。"
---

主题色在最外层，按钮在五层组件下面，中间三层根本不用这个颜色，却得一层层往下传 props。传一次还行，但是主题、当前用户、语言都这么传，中间组件的 props 列表很快就全是过路的东西。

Context 解决的就是这个问题：上层提供一个值，下层直接读，中间不用经手。其实 React 16.3 之前就有一套旧写法，16.3 引入了新版本，两套长得完全不一样。

## Legacy Context

旧写法的思路是靠声明对暗号。生产者声明 `childContextTypes` 并实现 `getChildContext`，消费者声明 `contextTypes`，React 就把值自动往下传。下面的代码里，`MessageList` 提供颜色，隔着 `Message` 的 `Button` 直接读：

```jsx
import PropTypes from "prop-types";

class Button extends React.Component {
  render() {
    return (
      <button style={{ background: this.context.color }}>
        {this.props.children}
      </button>
    );
  }
}
Button.contextTypes = { color: PropTypes.string };

class MessageList extends React.Component {
  getChildContext() {
    return { color: "purple" };
  }
  render() {
    return (
      <div>
        {this.props.messages.map((message) => (
          <Message key={message.id} text={message.text} />
        ))}
      </div>
    );
  }
}
MessageList.childContextTypes = { color: PropTypes.string };
```

可以看出这套写法的问题在哪：值从哪来、谁在读，代码里看不出来，全靠两边声明的名字对上。`contextTypes` 没定义的话，`this.context` 就是个空对象，颜色悄悄变成 `undefined`，还不报错。

更大的坑在更新上。这个时候中间某个组件的 `shouldComponentUpdate` 返回了 `false`，旧 Context 的新值就传不下去，下层读到的还是旧值。老项目里碰到这套写法，认得出来就行，新代码不要再写。

## createContext 和 Provider

新写法的思路是把 Context 做成一个明确的对象。`createContext(defaultValue)` 创建它，`Provider` 负责给值，下层用 `useContext` 读。下面的代码是最小的一套：

```jsx
import { createContext, useContext, useState } from "react";

const ThemeContext = createContext("light");

function App() {
  const [theme, setTheme] = useState("light");
  return (
    <ThemeContext.Provider value={theme}>
      <Page />
    </ThemeContext.Provider>
  );
}

function Button() {
  const theme = useContext(ThemeContext);
  return <button className={"button-" + theme}>确定</button>;
}
```

`Button` 读到的是离它最近的那个 Provider 的 `value`，中间隔多少层都无所谓。其实 context 对象本身不存任何信息，它只是个标记，说明哪棵子树提供值、哪棵子树读值。

但是 `defaultValue` 有个容易误会的地方：它只在上面完全没有 Provider 时才生效，是最后的兜底，而且是静态的，不会随时间变化。想让主题能切换，状态还是得放在 Provider 那一层，用 `useState` 管。

## Consumer 还用不用

`useContext` 之前，读值靠的是 `Consumer`，children 传一个函数进去。再来看看这段老写法：

```jsx
function Button() {
  return (
    <ThemeContext.Consumer>
      {(theme) => <button className={"button-" + theme}>确定</button>}
    </ThemeContext.Consumer>
  );
}
```

效果和 `useContext` 一样，但是嵌套两个 Context 就要套两层函数，读起来很费劲。函数组件直接用 `useContext`，类组件可以用 `static contextType` 读单个 Context，或者用 `Consumer`。新代码里 `Consumer` 基本只剩维护老代码时才会碰到。

## 多个 Context 一起用

主题和当前用户是两件不相干的事，就拆成两个 Context，各自一个 Provider。下面的代码把两个 Provider 套起来，下层按需读其中一个：

```jsx
const ThemeContext = createContext(null);
const CurrentUserContext = createContext(null);

function App() {
  const [theme, setTheme] = useState("light");
  const [currentUser, setCurrentUser] = useState(null);
  return (
    <ThemeContext.Provider value={theme}>
      <CurrentUserContext.Provider value={{ currentUser, setCurrentUser }}>
        <WelcomePanel />
      </CurrentUserContext.Provider>
    </ThemeContext.Provider>
  );
}

function Greeting() {
  const { currentUser } = useContext(CurrentUserContext);
  return <p>已登录：{currentUser.name}</p>;
}
```

拆开的好处是主题变了只惊动读主题的组件。但是上面 `value={{ currentUser, setCurrentUser }}` 每次渲染都是一个新对象，这个时候哪怕 `currentUser` 没变，所有读这个 Context 的组件也都会重新渲染。用 `useMemo` 把 value 缓存住，或者把状态和更新函数拆成两个 Context，才能躲开这个坑。

## props、Context 还是状态库

再来看看怎么选。其实只隔两三层的话，props 反而更清楚，数据从哪来一眼能看到，改名、删字段都有类型检查兜着。Context 适合主题、语言、当前用户这类变化不频繁、又到处要用的值。

但是 Context 不是状态管理。值变得频繁、读它的组件又多，每次变化都会把所有消费者拉起来重渲染，这个时候拆 Context 只能缓解，真到那一步就该上外部状态库了，订阅粒度细得多。

最后一个坑：Context 的值变了，消费者一定会重新渲染，哪怕它被 `memo` 包着也躲不掉。所以 Provider 的 `value` 是对象或数组时，先想想引用稳不稳定，这个问题排查起来最费时间。
