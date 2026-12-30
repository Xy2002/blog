---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "createPortal"
slug: react-create-portal
featured: false
draft: false
tags:
  - React
description: "弹窗被父级的 overflow hidden 切掉、z-index 怎么调都盖不住时，用 createPortal 把 DOM 挪到 body 下，React 树里的父子关系保持不变。"
---

一个下拉菜单写在卡片组件里，卡片有 overflow: hidden，菜单一展开，下半截被切掉了。把 z-index 调到 9999 也没用，因为问题不在层级，在裁剪，父级把超出自己范围的内容直接裁掉，子元素再怎么堆叠都出不去。

类似的还有弹窗被某个祖先的 transform 影响，position: fixed 不再相对视口定位；或者父级建了层叠上下文，弹窗的 z-index 只在那个小范围里比较，盖不住页面其他区域。这些问题的共同点是：DOM 位置决定了显示效果，但是组件的逻辑位置又不想动。createPortal 就是把这两件事拆开，JSX 还写在原来的组件里，实际 DOM 渲染到别的地方去。

## 把弹窗渲染到 body

思路是把弹窗的 DOM 挂到 document.body 下，脱离所有祖先的裁剪和层叠上下文。下面的代码是一个最小的弹窗：

```jsx
import { createPortal } from "react-dom";
import { useState } from "react";

function ModalButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>打开</button>
      {open &&
        createPortal(
          <div className="modal-backdrop" onClick={() => setOpen(false)}>
            <div className="modal">这是一个弹窗</div>
          </div>,
          document.body
        )}
    </>
  );
}
```

可以看出，open 状态、关闭逻辑都还留在 ModalButton 里，写代码的时候它就是普通子元素。只有 DOM 节点被放到了 body 下面，卡片的 overflow 再也裁不到它。

目标节点不一定是 body，页面上预留一个专门的容器更常见，比如 index.html 里放一个 `<div id="modal-root"></div>`，所有弹窗都往里挂，方便统一管理层级。要注意目标节点在渲染时必须已经存在，document.getElementById 拿到 null 的话 createPortal 会直接报错。

## DOM 挪走了，React 树没挪

这是 createPortal 最容易搞混的一点：它只改 DOM 挂载位置，组件在 React 树里的位置不变。带来的结果有三个。

第一，context 照常传递。弹窗里 useContext 拿到的还是它逻辑上祖先提供的值，哪怕 DOM 已经跑到 body 下了，主题、语言这些不用额外处理。

第二，事件冒泡按 React 树走，不按 DOM 树走。弹窗里点击，事件会冒泡到 ModalButton 的父组件的 onClick，哪怕 DOM 上两者隔了十万八千里。这个时候如果父组件有个点击关闭之类的处理，弹窗里的点击可能会误触发。真遇到了，在弹窗内部 stopPropagation，或者把弹窗组件在 React 树里往上挪一层。

第三，状态和生命周期不变。弹窗组件卸载、更新的时机跟普通子组件一样，不用手动清理 DOM，React 会把挂出去的节点一并收走。

其实可以这样理解：createPortal 改变的只有 CSS 能感知到的那部分，裁剪、层叠、定位参照物；React 能感知到的部分，context、事件、状态，全都原样。

## 和其他方案对比

如果不用 portal，另一个办法是把弹窗状态提升到页面根组件，在根上统一渲染弹窗，业务组件通过回调或者 context 通知根组件打开。这样 DOM 位置也没问题，但是弹窗的打开逻辑和具体业务组件被拆开了，传参要绕一圈，弹窗多了根组件会变成一个大杂烩。portal 的好处是弹窗代码和触发它的组件写在一起，读代码时不用跳来跳去。判断上，单个业务弹窗用 portal 顺手；全站统一的确认框、toast 这类基础设施，用根部统一渲染加一个命令式 API 更合适，两者不冲突。

再来看看原生 dialog 元素。`<dialog>` 用 showModal() 打开后会进入浏览器的 top layer，天然盖住一切，也不用管 z-index，Esc 关闭、焦点圈定都是内置的。如果弹窗需求就是标准的模态框，dialog 其实更省事。portal 的优势在非模态场景：下拉菜单、tooltip、右键菜单、浮动面板，这些不需要 top layer 的语义，只需要逃出父级的裁剪。还有就是弹窗内容要跟随某个组件的状态频繁更新时，portal 的声明式写法比命令式调 showModal、close 更贴合 React 的习惯。

单纯调 z-index 和改父级样式只在问题很局部时成立。祖先链上有 transform、filter、will-change 的时候，fixed 定位的参照物会变成那个祖先，z-index 调多大都解决不了位置错乱，这个时候就别在样式上硬扛了，直接 portal。

## 几个坑

服务端渲染时 document 不存在，渲染函数里直接写 document.body 会在服务端报错。弹窗这类东西通常本来就只在客户端交互后出现，把 createPortal 放在 open 为 true 才渲染的分支里，或者先判断 typeof document，都能避开。

目标节点换了，portal 内容会被整体重建，里面的 state 全部丢失。比如根据某个状态在两个容器之间切换挂载点，弹窗里填了一半的表单就没了。挂载点要保持稳定，别让它跟着状态变。

样式继承也要留意。DOM 挪到 body 下之后，原来靠祖先选择器生效的样式就断了，比如 .card .modal 这种写法匹配不到了；CSS 变量同理，如果主题变量定义在某个容器上而不是 :root 上，弹窗拿不到。写弹窗样式时按它实际所在的 DOM 位置想，别按 JSX 的位置想。

最后是无障碍。portal 只负责把 DOM 放对地方，焦点管理、Esc 关闭、aria 属性都不会自动有。弹窗打开后焦点还留在触发按钮上，键盘用户 Tab 起来顺序是乱的。这些要自己补，或者用现成的弹窗组件库。把 DOM 挪对只是第一步，剩下的交互细节一样都不能少。
