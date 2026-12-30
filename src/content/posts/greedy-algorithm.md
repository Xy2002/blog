---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "贪心算法"
slug: greedy-algorithm
featured: false
draft: false
tags:
  - Algorithm
description: "贪心算法是一种在每个步骤中都选择当前看起来最优的解决方案的算法设计范式。它寄希望于通过一系列局部最优的选择，最终能够导向全局最优解。这个思想简单、直接，并且在很多情况下非常高效。"
---

贪心算法是一种在每个步骤中都选择当前看起来最优的解决方案的算法设计范式。它寄希望于通过一系列局部最优的选择，最终能够导向全局最优解。这个思想简单、直接，并且在很多情况下非常高效。

作为开发者，理解贪心算法不仅是为了应对面试，更是因为它体现了一种重要的解决问题的思维方式——**化繁为简，聚焦当下**。然而，这种"短视"的策略也意味着它并非万能钥匙，理解其适用场景和局限性至关重要。

## 贪心算法的核心思想

贪心算法的运作基于两个核心性质：

1.  **贪心选择性质 (Greedy Choice Property)**
    这是贪心算法的基石。它指的是一个全局最优解可以通过一系列局部最优的选择来达到。换句话说，我们在当前状态下做出的"贪心"选择，必须是构成某个全局最优解的一部分，而无需考虑未来的选择。这个选择一旦做出，就不能反悔。

2.  **最优子结构 (Optimal Substructure)**
    一个问题的最优解包含了其子问题的最优解。这个性质是贪心算法和 动态规划 共有的。当做出一个贪心选择后，原问题就简化为了一个规模更小的子问题。如果原问题的最优解包含子问题的最优解，那么最优子结构性质就成立。

> **核心比喻**
> 想象一下你在一个岔路口，每条路都标明了走下一步能获得的金币数量。贪心算法会让你毫不犹豫地选择金币最多的那条路，并期望这条路最终能带你找到宝藏。而 动态规划 则可能会勘探每条路最终能通向何方，再回来做出选择。

---

## 贪心算法 vs. 动态规划

贪心算法和动态规划都要求问题具有最优子结构，这使得它们经常被放在一起比较。它们的主要区别在于**如何利用最优子结构来构建解**。

| 特性         | 贪心算法 (Greedy Algorithm)          | 动态规划 (Dynamic Programming)                   |
| :----------- | :----------------------------------- | :----------------------------------------------- |
| **选择方式** | 做出当前看起来最好的选择，不可撤销。 | 考察所有可能的选择，找出最优的那个。             |
| **决策依据** | 局部最优信息。                       | 子问题的最优解。                                 |
| **执行过程** | 从上到下，一路向前，不走回头路。     | 通常从下到上，解决所有子问题，最后组合成最终解。 |
| **适用性**   | 仅适用于具有贪心选择性质的问题。     | 适用于具有最优子结构和重叠子问题的问题。         |
| **复杂度**   | 通常更低，效率更高。                 | 通常更高，因为需要计算和存储子问题的解。         |

> **一个简单的判断方法**
> 尝试问自己："我为了解决整个问题而做出的第一个选择，是否需要依赖于解决子问题的答案？"
>
> -   如果**不需要**，那么贪心算法可能适用。
> -   如果**需要**，那么你可能需要一个更全面的方法，比如动态规划。

---

## 经典贪心算法问题与实例

理论是枯燥的，让我们通过几个经典问题来感受贪心算法的魅力和局限。

### 1. 找零钱问题 (Coin Change Problem)

这是最经典的贪心例子。

-   **问题描述**: 假设你有一组特定面额的硬币（例如 1, 5, 10, 25 元），需要给顾客找零 `n` 元。如何使用最少的硬币数量完成找零？
-   **贪心策略**: 永远优先使用面额最大的硬币。
-   **实现 (JavaScript)**:

```javascript
/**
 * 找零钱问题的贪心解法
 * @param {number[]} coins - 可用的硬币面额数组 (已预设为标准面额)
 * @param {number} amount - 需要找零的总金额
 * @returns {{count: number, result: number[]}} 包含硬币数量和具体硬币的对象
 */
function coinChangeGreedy(coins, amount) {
  // 贪心策略的关键：从大到小排序
  coins.sort((a, b) => b - a);

  let count = 0;
  let result = [];
  let remainingAmount = amount;

  for (const coin of coins) {
    while (remainingAmount >= coin) {
      remainingAmount -= coin;
      count++;
      result.push(coin);
    }
  }

  if (remainingAmount === 0) {
    return { count, result };
  } else {
    // 对于某些硬币组合，贪心算法可能无法找到解
    return { count: -1, result: [] };
  }
}

// 示例
const standardCoins = [1, 5, 10, 25];
console.log(coinChangeGreedy(standardCoins, 63));
// 输出: { count: 6, result: [ 25, 25, 10, 1, 1, 1 ] }
```

> **贪心算法的局限性**
> 上述贪心策略只对**特定的硬币系统**（如我们日常使用的 1, 5, 10, 25, 50, 100）有效。如果硬币面额变为 `[1, 3, 4]`，要找零 `6` 元：
>
> -   **贪心解**: `4 + 1 + 1` (3 枚硬币)
> -   **最优解**: `3 + 3` (2 枚硬币)
> 在这种情况下，贪心算法失效了，因为它在第一步选择 `4` 时，没有考虑到这个选择会对后续的子问题（找零 `2` 元）产生不利影响。这时就需要使用 动态规划 来求解。

### 2. 活动选择问题 (Activity Selection Problem)

-   **问题描述**: 有一个会议室和一系列申请，每个申请包含一个活动的开始时间和结束时间。如何安排活动，使得会议室能举办的活动数量最多？
-   **贪心策略**: 这道题的贪心策略非常巧妙。我们应该选择哪一个活动？
    -   按开始时间最早？（反例：一个很早就开始但持续很久的活动会阻塞掉很多其他活动）
    -   按持续时间最短？（反例：一个夹在两个长活动之间的短活动可能会被选中，但选择那两个长活动可能更优）
    -   **正确策略**: 按**结束时间最早**的顺序来选择。
-   **为什么这个策略有效？**
    选择一个最早结束的活动，可以为后续的活动留出最多的可用时间。这正是贪心选择性质的体现：当前最优的选择（最早结束）能够导向全局最优解（活动总数最多）。
-   **实现 (JavaScript)**:

```javascript
/**
 * 活动选择问题
 * @param {{start: number, end: number}[]} activities - 活动列表
 * @returns {{count: number, selected: any[]}}
 */
function activitySelection(activities) {
  if (!activities || activities.length === 0) {
    return { count: 0, selected: [] };
  }

  // 贪心策略的关键：按结束时间升序排序
  activities.sort((a, b) => a.end - b.end);

  const selected = [activities[0]];
  let lastEndTime = activities[0].end;

  for (let i = 1; i < activities.length; i++) {
    // 如果当前活动的开始时间晚于或等于上一个选中活动的结束时间
    if (activities[i].start >= lastEndTime) {
      selected.push(activities[i]);
      lastEndTime = activities[i].end;
    }
  }

  return { count: selected.length, selected };
}

// 示例
const myActivities = [
  { name: 'A', start: 1, end: 4 },
  { name: 'B', start: 3, end: 5 },
  { name: 'C', start: 0, end: 6 },
  { name: 'D', start: 5, end: 7 },
  { name: 'E', start: 3, end: 9 },
  { name: 'F', start: 5, end: 9 },
  { name: 'G', start: 6, end: 10 },
  { name: 'H', start: 8, end: 11 },
];
console.log(activitySelection(myActivities));
// 输出: { count: 4, selected: [ { name: 'A', start: 1, end: 4 }, { name: 'D', start: 5, end: 7 }, { name: 'H', start: 8, end: 11 } ] }
// 注意：实际输出的活动可能因排序稳定性而略有不同，但数量一定是4。
```

### 3. 分数背包问题 (Fractional Knapsack Problem)

-   **问题描述**: 有一个背包，最大承重为 `W`。有一堆物品，每个物品有自己的重量 `weight` 和价值 `value`。物品可以被分割成任意大小的份数。如何装包，才能使背包内物品的总价值最高？
-   **贪心策略**: 计算每个物品的**单位重量价值**（性价比 `value/weight`），优先装性价比最高的物品。
-   **实现 (JavaScript)**:

```javascript
/**
 * 分数背包问题
 * @param {{weight: number, value: number}[]} items - 物品列表
 * @param {number} capacity - 背包容量
 * @returns {number} 最大总价值
 */
function fractionalKnapsack(items, capacity) {
  // 1. 计算性价比
  items.forEach(item => {
    item.ratio = item.value / item.weight;
  });

  // 2. 按性价比降序排序
  items.sort((a, b) => b.ratio - a.ratio);

  let totalValue = 0;
  let currentWeight = 0;

  for (const item of items) {
    if (currentWeight + item.weight <= capacity) {
      // 可以完整装下
      currentWeight += item.weight;
      totalValue += item.value;
    } else {
      // 只能装一部分
      const remainingCapacity = capacity - currentWeight;
      totalValue += item.ratio * remainingCapacity;
      // 背包已满，结束循环
      break;
    }
  }

  return totalValue;
}

// 示例
const myItems = [
  { weight: 10, value: 60 },
  { weight: 20, value: 100 },
  { weight: 30, value: 120 },
];
const knapsackCapacity = 50;
console.log(fractionalKnapsack(myItems, knapsackCapacity));
// 物品性价比: 60/10=6, 100/20=5, 120/30=4
// 装入: 10kg(价值60) + 20kg(价值100) + 20kg(价值80) = 50kg, 总价值 60+100+80=240
// 输出: 240
```

> **对比 0/1 背包问题**
> 如果物品不能分割（即 **0/1 背包问题**），这个贪心策略就会失效。例如，背包容量为 50，物品为 `{weight: 20, value: 60}` 和 `{weight: 40, value: 100}`。
>
> -   **贪心解**: 性价比 `60/20=3` > `100/40=2.5`。选择装物品 1，总价值 60。
> -   **最优解**: 只装物品 2，总价值 100。
> 0/1 背包问题是 动态规划 的经典应用场景。

---

## 如何设计与验证一个贪心算法

1.  **问题建模**: 将实际问题抽象成清晰的数学模型，明确输入、输出和约束条件。
2.  **寻找贪心策略**: 这是最关键的一步。你需要找到一个局部最优的选择标准。可以自问："在当前状态下，做什么样的选择能让最终结果看起来最好？"
3.  **证明正确性 (最难的一步)**:
    -   **反证法**: 假设存在一个比贪心算法更优的解。然后证明，可以通过替换操作，将这个所谓的"更优解"转换成贪心解，且结果不会变差。这便与假设矛盾，从而证明贪心解就是最优解。
    -   **归纳法**: 证明在做出第一个贪心选择后，问题简化为的子问题，其最优解与原问题的最优解能完美结合。
4.  **编码实现**: 将贪心策略转化为代码，注意处理边界情况。

---

## 总结

贪心算法是一种强大而优雅的编程思想。它教会我们聚焦于当前，做出局部最优的决策。

-   **优点**: 简单、直观、高效，通常具有较低的 算法复杂度。
-   **缺点**: 适用范围有限，不保证全局最优，且贪心策略的选择有时违反直觉，证明其正确性是难点。

对于前端开发而言，虽然我们不常从零开始设计复杂的贪心算法，但这种思想在日常工作中随处可见。例如，在进行性能优化时，我们总是优先解决最大的性能瓶颈（贪心！）；在进行代码重构时，我们从最需要改进的模块入手。

最终，学习贪心算法的核心是培养一种**算法直觉**：能够快速判断一个问题是否具有"贪心"的潜质，并意识到它的潜在风险。不要"贪婪"地将它应用于所有问题，而是明智地将其作为你工具箱中的一件利器。
