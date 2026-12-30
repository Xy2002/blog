---
author: Marshall
pubDatetime: 2026-03-19T07:57:45Z
title: "递归"
slug: recursion
featured: false
draft: false
tags:
  - Algorithm
description: "递归适合层级深度事先不知道的结构，比如菜单树和文件目录。写对的关键是终止条件和规模递减，斐波那契那种重复计算和深层嵌套的栈溢出是两个常见坑。"
---

渲染一个多级菜单，数据是树形的，子菜单里还有子菜单，深度事先不知道。用循环写，要自己维护一个栈，记录遍历到哪一层、还剩哪些节点没处理，代码很快变得绕。递归的写法是函数处理当前节点，对每个子节点再调用自己，层级多深都一样，因为数据本身就是自相似的，子树的结构和整棵树相同。

递归就是函数调用自身解决问题。过程分两个阶段：递，不断深入调用，参数规模越来越小；归，到达终止条件后逐层返回，把每层的结果拼起来。

## 三个要素

一段递归代码要写对，三个要素缺一不可：终止条件，决定什么时候停止深入；递归调用，参数必须向终止条件靠近；返回结果，把子问题的结果加工成当前层的结果。

拿阶乘看最小例子，5 的阶乘是 5×4×3×2×1：

```js
function factorial(n) {
  if (n <= 1) return 1;          // 终止条件
  return n * factorial(n - 1);   // 递归调用 + 返回结果
}

console.log(factorial(5)); // 120
```

调用过程是 `factorial(5)` 等 `factorial(4)`，一层层等到 `factorial(1)` 返回 1，然后逐层乘回去：2、6、24、120。每一层在等待期间，自己的参数和返回位置都存在调用栈里，深度是几层，栈里就压几个帧。

终止条件写错或者参数不递减，结果就是无限递归，直到栈溢出报错 `Maximum call stack size exceeded`。排查递归 bug 先看这两处：终止条件能不能到达，每次调用参数是不是真的变小了。

再来看看菜单树的遍历，这才是递归真正的主场：

```js
function renderMenu(items, depth = 0) {
  return items.map((item) => {
    const indent = "  ".repeat(depth);
    const line = `${indent}- ${item.label}`;
    if (!item.children?.length) return line;
    return line + "\n" + renderMenu(item.children, depth + 1);
  }).join("\n");
}

const menu = [
  { label: "文件", children: [{ label: "新建" }, { label: "打开" }] },
  { label: "编辑", children: [{ label: "复制" }] },
];
console.log(renderMenu(menu));
// - 文件
//   - 新建
//   - 打开
// - 编辑
//   - 复制
```

终止条件藏在 `if (!item.children?.length)` 里，没有子节点就不再深入。可以看出代码结构和数据结构是同构的，数据有几层，调用就嵌套几层。用循环加显式栈也能做同样的事，但是要手动管理栈的进出和层级信息，代码量翻倍，还容易写错。判断标准很简单：数据本身是递归结构，比如树、嵌套评论、文件目录、AST，用递归；数据是线性的，循环就够了。

## 斐波那契的坑：重复计算

递归写起来顺手，但是有一种写法会慢得离谱。斐波那契数列 f(n) = f(n-1) + f(n-2)，直接翻译成代码：

```js
function fib(n) {
  if (n <= 1) return n;
  return fib(n - 1) + fib(n - 2);
}

console.log(fib(10)); // 55
```

问题出在重复计算。算 `fib(5)` 要算 `fib(4)` 和 `fib(3)`，算 `fib(4)` 又要算 `fib(3)`，同一个子问题被反复求解，调用次数随 n 指数增长。`fib(40)` 在普通机器上要跑好几秒，`fib(50)` 基本等不到结果。递归树画出来是一棵二叉树，节点数就是调用次数，[Hello 算法](https://www.hello-algo.com/chapter_computational_complexity/iteration_and_recursion/) 里有这棵树的图，看一眼就明白浪费在哪。

修法有两种。一种是记忆化，把算过的结果缓存起来，重复调用直接查表：

```js
function fibMemo(n, cache = new Map()) {
  if (n <= 1) return n;
  if (cache.has(n)) return cache.get(n);
  const result = fibMemo(n - 1, cache) + fibMemo(n - 2, cache);
  cache.set(n, result);
  return result;
}
```

每个子问题只算一次，复杂度从指数降到 O(n)。另一种是改成迭代，从小往大算，只保留前两个值：

```js
function fibIter(n) {
  let a = 0, b = 1;
  for (let i = 0; i < n; i++) {
    [a, b] = [b, a + b];
  }
  return a;
}
```

迭代版空间 O(1)，也不用担心栈深度，斐波那契这种线性递推，迭代是更好的选择。记忆化适合子问题结构复杂、不好改写成循环的场景，比如带约束的搜索。两种修法的共同点是承认原写法的问题在重复，不在递归本身，树形遍历没有重复子问题，就不存在这个坑。

## 尾递归和栈溢出

递归深度是实打实的资源消耗，每深入一层就多一个栈帧。处理一万层嵌套的数据，或者对十万长度的链表递归，栈会溢出。JavaScript 引擎的栈深度各不相同，量级在万级上下，写代码时不能假设它无限。

尾递归是为这个问题准备的：递归调用是函数返回前的最后一个操作，当前层在子调用返回后没有事要做，理论上可以复用同一个栈帧，空间降到 O(1)。阶乘改成尾递归要多带一个累加参数：

```js
function factorialTail(n, acc = 1) {
  if (n <= 1) return acc;
  return factorialTail(n - 1, acc * n);
}
```

但是要注意，尾递归优化在 JavaScript 里基本指望不上。ES6 规范写了尾调用优化，实际只有 Safari 的引擎实现过，V8 和 SpiderMonkey 都没有落地，写成尾递归形式照样栈溢出。Python 同样不支持。真正需要处理深层递归时，靠谱的做法是改成循环，或者自己维护一个显式栈，把递归模拟出来，栈存在堆上，深度不受调用栈限制：

```js
function traverse(root) {
  const stack = [root];
  while (stack.length) {
    const node = stack.pop();
    console.log(node.label);
    if (node.children) stack.push(...[...node.children].reverse());
  }
}
```

显式栈的代价是代码可读性下降，归阶段的逻辑要自己编排，比如需要后序遍历时得记录节点访问状态。所以取舍是：深度可控，递归写，代码和数据同构最好读；深度可能失控，比如用户上传的嵌套 JSON、深层目录，改显式栈或者迭代。判断深度可控的标准是数据来源，自己代码里构造的菜单树深度有限，外部输入的嵌套结构深度不可信。

分治算法是递归的另一个主场，归并排序和快速排序都是把数组拆成两半分别处理再合并。这一类递归的深度是 log n 级别，一百万个元素深度也只有约 20 层，栈溢出完全不用担心。斐波那契那种深度等于 n、还重复计算的写法，和分治的差距就在拆分方式上：分治每次把规模砍半，子问题互不重叠；斐波那契每次只减 1 或 2，子问题大量重叠。看递归写得好不好，先看规模缩减的速度，再看子问题重不重叠。

最后留个检查清单式的边界：写递归前确认终止条件能到达、参数严格递减；写完想一下子问题有没有重复，有就加缓存或者改迭代；再想一下最深能嵌套多少层，超过几千层就别用调用栈硬扛。这三处都过关，递归才是省事的写法，不然它就是个延迟爆发的栈溢出。
