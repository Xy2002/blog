---
author: Marshall
pubDatetime: 2026-04-12T13:25:45Z
title: "Class 组件的 HOC 和 Render Props"
slug: react-class-hoc-render-props
featured: false
draft: false
tags:
  - React
description: "Class 组件时代复用逻辑靠两种模式：HOC 用函数包装组件注入 props，Render Props 把渲染函数作为 prop 传进去。两者解决同一个问题，数据流的显式程度不同。"
---

三个页面都要先拉当前用户信息，拉到之前显示加载中。每个页面各写一遍 `componentDidMount` 加 `setState`，改一处要改三处。Class 组件没有 hook，逻辑复用靠两种模式：HOC 和 Render Props。老项目和早期版本的表单库、路由库里到处是这两种写法，看懂它们是读老代码的前提。

## HOC：函数接收组件，返回新组件

HOC（Higher-Order Component）本质是一个函数，接收一个组件，返回一个增强过的组件。公式就一行：

```js
const EnhancedComponent = higherOrderComponent(WrappedComponent);
```

拿上面的场景写一个 `withUser`。HOC 内部是 class 组件，自己管状态和生命周期，拿到数据后通过 props 塞给被包裹的组件：

```jsx
function withUser(WrappedComponent) {
  return class extends React.Component {
    constructor(props) {
      super(props);
      this.state = { user: null };
    }

    componentDidMount() {
      setTimeout(() => {
        this.setState({ user: { name: "张三", id: 1 } });
      }, 1000);
    }

    render() {
      return <WrappedComponent {...this.props} user={this.state.user} />;
    }
  };
}

class UserProfile extends React.Component {
  render() {
    if (!this.props.user) {
      return <div>加载中…</div>;
    }
    return <div>用户名: {this.props.user.name}</div>;
  }
}

const UserProfileWithUser = withUser(UserProfile);
```

可以看出被包裹的组件只管渲染，`user` 从哪来它不关心。数据获取、订阅、权限校验、日志这类横切逻辑都适合这样抽出去，原组件保持干净。props 透传靠 `{...this.props}`，HOC 还可以拦截、改写、新增 props，这叫 props 代理。

但是问题也出在 props 上。注入的 prop 是隐式约定，`UserProfile` 的 props 里突然多出一个 `user`，光看组件定义不知道是谁给的，得去找包裹它的 HOC。命名冲突更麻烦：HOC 注入 `data`，组件自己也传了 `data`，后写的覆盖先写的，bug 还很难查，因为覆盖发生在 JSX 里看不见的地方。

多层嵌套是另一个坑。`withRouter(withAuth(withUser(Page)))` 这样包三层，DevTools 里组件树深三层，某个 prop 到底哪层给的要逐层翻，这就是常说的 Wrapper Hell。还有静态组合的问题：HOC 在组件定义时就定死了，运行时想根据条件换一种增强方式做不到，只能在 HOC 内部写条件分支。

ref 也会被 HOC 挡住。外部想拿被包裹组件的实例调用方法，ref 拿到的是 HOC 那层 class 的实例。要透传得用 `React.forwardRef` 专门处理，老代码里经常漏。

## Render Props：把渲染函数传进去

Render Props 换了个思路：组件只管逻辑和状态，不决定渲染什么，渲染交给一个函数 prop。经典例子是追踪鼠标位置：

```jsx
class Mouse extends React.Component {
  constructor(props) {
    super(props);
    this.state = { x: 0, y: 0 };
    this.handleMouseMove = this.handleMouseMove.bind(this);
  }

  handleMouseMove(event) {
    this.setState({ x: event.clientX, y: event.clientY });
  }

  render() {
    return (
      <div style={{ height: "100vh" }} onMouseMove={this.handleMouseMove}>
        {this.props.render(this.state)}
      </div>
    );
  }
}

class App extends React.Component {
  render() {
    return (
      <div>
        <h1>移动鼠标</h1>
        <Mouse
          render={(mouse) => (
            <p>当前鼠标位置: ({mouse.x}, {mouse.y})</p>
          )}
        />
      </div>
    );
  }
}
```

`Mouse` 封装监听逻辑，状态通过 `this.props.render(this.state)` 交出去，`App` 决定怎么展示。数据流是显式的：参数 `mouse` 就写在函数签名里，来源一目了然，不存在命名冲突，两个 Render Props 组件套在一起时各自的参数名自己定。

prop 名字不固定，叫 `render` 只是惯例，`children` 写成函数也是同一模式：

```jsx
<Mouse>
  {(mouse) => <p>({mouse.x}, {mouse.y})</p>}
</Mouse>
```

早期 React Router、Formik 都用过这种写法。这个时候要注意，函数 prop 每次渲染都是新函数，如果 `Mouse` 内部用了 `shouldComponentUpdate` 做优化，比较 render prop 永远不相等，优化直接失效。真要优化得把函数提到组件外或绑成实例方法，但是那样又拿不到闭包里的变量，取舍看场景。

Render Props 的缺点是嵌套。需要三份共享逻辑时 JSX 里套三层函数，缩进一层比一层深，被称为 callback hell。追踪数据流比 Wrapper Hell 容易，因为参数都写在明面上，但是代码可读性照样掉。

## 两种模式怎么选

两者解决的是同一个问题，区别在数据怎么交付。HOC 通过包装注入 props，调用处干净，一行 `withUser(UserProfile)` 搞定，适合增强方式固定、被包裹组件不需要感知逻辑的场景，比如权限拦截、埋点。Render Props 通过函数参数交付，调用处啰嗦，但是数据来源清楚、渲染完全可控，适合同一份逻辑要配多种展示的场景，比如同一份分页数据一个页面渲染表格、另一个渲染卡片。

再来看看和 hook 的关系。自定义 hook 出现后，这两种模式在新代码里用得少了：

```jsx
function useUser() {
  const [user, setUser] = useState(null);
  useEffect(() => {
    fetchUser().then(setUser);
  }, []);
  return user;
}

function UserProfile() {
  const user = useUser();
  if (!user) return <div>加载中…</div>;
  return <div>用户名: {user.name}</div>;
}
```

三份逻辑就是三行 hook 调用，不增加组件层级，数据来源写在变量赋值里，HOC 和 Render Props 的主要缺点都被绕开了。新项目复用状态逻辑优先自定义 hook，这点没有争议。

但是两种老模式没有完全消失。需要拦截渲染本身的场景 hook 做不到：未登录时不渲染页面、直接跳登录页，这种守卫逻辑用 HOC 包一层最直接，hook 只能返回状态、每个页面自己写判断。组件库对外提供扩展点时 Render Props 也还在用，因为它把渲染控制权完整交给使用方，hook 给不了这种控制。

迁移老代码时还有个顺序问题。先把 HOC 或 Render Props 里的逻辑抽成自定义 hook，组件本身保持不动，验证行为一致后再逐个替换调用处。反过来先改组件结构、再搬逻辑，出了问题分不清是逻辑搬错了还是结构改错了。尤其是带订阅和定时器的逻辑，清理时机在 Class 里靠 `componentWillUnmount`，迁到 hook 里靠 effect 返回的清理函数，两边对不齐就会漏取消订阅，表现为组件卸载后还在 setState，控制台报警告。这种 bug 只在特定操作顺序下出现，上线前手动点一遍很难覆盖，迁移时把订阅、定时器、事件监听这三类逐个对着清理函数核对，比事后排查省时间。

适用边界就一条：读老代码、维护 class 组件项目时，两种模式都要能看懂能改；写新代码时先想 hook，只有需要拦截渲染或交出渲染控制权时才回到 HOC 和 Render Props。硬把 hook 能做的事写成 HOC，只会多出一层组件和一堆隐式 props。
