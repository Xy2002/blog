---
author: Marshall
pubDatetime: 2026-03-19T07:55:56Z
title: "哈夫曼编码"
slug: huffman-coding
featured: false
draft: false
tags:
  - Algorithm
description: "前言 作为一名前端工程师，我们日常工作中虽然不直接实现压缩算法，但理解其核心思想对于优化网络传输、提升应用性能至关重要。例如，HTTP 协议中的内容编码（Content-Encoding），以及 we"
---

> **前言**
> 作为一名前端工程师，我们日常工作中虽然不直接实现压缩算法，但理解其核心思想对于优化网络传输、提升应用性能至关重要。例如，HTTP 协议中的内容编码（Content-Encoding），以及 webpack 等构建工具对资源的压缩，都离不开数据压缩技术。哈夫曼编码是这个领域最经典、最基础的算法之一，理解它能帮助我们更好地理解数据是如何被高效表示和传输的。

## 什么是哈夫曼编码？

哈夫曼编码（Huffman Coding）是一种用于**无损数据压缩**的贪心算法。它的核心思想是：**为出现频率高的字符分配较短的编码，为出现频率低的字符分配较长的编码**，从而使得最终编码后的数据总长度最短。

这是一种**可变长编码（Variable-Length Coding）**，与我们常见的 ASCII 或 UTF-8 定长编码不同。同时，它还是一种**前缀码（Prefix Code）**。

> **什么是前缀码？**
> 前缀码指的是，在编码方案中，没有任何一个字符的编码是另一个字符编码的前缀。
>
> -   **是前缀码**：`{A: 0, B: 10, C: 110}`。解码 "010110" 时，可以明确地依次解析出 "A", "B", "C"。
> -   **不是前缀码**：`{A: 0, B: 01, C: 11}`。解码 "01" 时，无法确定是 "B" 还是 "A" 后面跟着 "1"。
> 
> 前缀码的这个特性保证了解码时的唯一性和无歧义性，解码器可以从头到尾一次性解析，无需特殊的分隔符。

## 哈夫曼编码的核心：哈夫曼树

哈夫曼编码的生成过程依赖于一种特殊的二叉树——**哈夫曼树（Huffman Tree）**，也称为最优二叉树。

### 哈夫曼树的特点

1.  **带权路径长度（WPL）最小**：这是哈夫曼树最核心的特点。树的带权路径长度 = 所有叶子节点的（权重 × 路径长度）之和。在哈夫曼编码中，权重就是字符的频率，路径长度就是编码的长度。WPL 最小，意味着总编码长度最短。
2.  **没有度为 1 的节点**：它是一棵**满二叉树**（Full Binary Tree），即每个非叶子节点都有两个子节点。
3.  **叶子节点代表字符**：树的所有叶子节点都对应一个需要编码的字符，并存储其频率（权重）。
4.  **路径定义编码**：从根节点到任意叶子节点的路径构成了该叶子节点对应字符的编码。通常，我们约定向左走为 `0`，向右走为 `1`。

## 算法步骤详解

让我们通过一个具体的例子来理解哈夫曼树的构建和编码生成过程。假设我们要压缩字符串 `I LOVE YOU`。

### 步骤一：统计字符频率

首先，我们统计字符串中每个字符出现的频率。

-   `I`: 1
-   ` `: 2
-   `L`: 1
-   `O`: 2
-   `V`: 1
-   `E`: 1
-   `Y`: 1
-   `U`: 1

### 步骤二：创建叶子节点并构建优先队列

为每个字符创建一个叶子节点，并将其放入一个**最小优先队列（Min-Priority Queue）**中。队列根据节点的频率（权重）进行排序，频率最低的在队首。

> **学习笔记**
> 为什么用优先队列？因为哈夫曼算法是一个贪心算法，每一步都需要从当前所有节点中找出两个频率最低的进行合并。最小优先队列（通常用最小堆实现）是完成这个操作最高效的数据结构。

初始队列（按频率排序）：

`[ (I,1), (L,1), (V,1), (E,1), (Y,1), (U,1), ( ,2), (O,2) ]`

### 步骤三：合并节点，构建树

循环执行以下操作，直到队列中只剩下一个节点（即树的根节点）：

1.  从队列中取出两个频率最低的节点。
2.  创建一个新的内部节点，其权重为这两个子节点权重之和。
3.  将这两个节点作为新节点的左右子节点。
4.  将新创建的内部节点放回优先队列。

**第 1 次合并：**

-   取出 `(I,1)` 和 `(L,1)`
-   创建新节点 `(N1, 2)`
-   队列：`[ (V,1), (E,1), (Y,1), (U,1), ( ,2), (O,2), (N1,2) ]`

**第 2 次合并：**

-   取出 `(V,1)` 和 `(E,1)`
-   创建新节点 `(N2, 2)`
-   队列：`[ (Y,1), (U,1), ( ,2), (O,2), (N1,2), (N2,2) ]`

**第 3 次合并：**

-   取出 `(Y,1)` 和 `(U,1)`
-   创建新节点 `(N3, 2)`
-   队列：`[ ( ,2), (O,2), (N1,2), (N2,2), (N3,2) ]`

**第 4 次合并：**

-   取出 `( ,2)` 和 `(O,2)`
-   创建新节点 `(N4, 4)`
-   队列：`[ (N1,2), (N2,2), (N3,2), (N4,4) ]`

…以此类推，直到最后只剩一个根节点。最终构建的哈夫曼树可能如下（注意：当频率相同时，选择哪两个节点合并可能不同，导致树的形态不同，但 WPL 始终是最小的）：

```
        (Root, 10)
       /          \
   (N5, 6)        (N4, 4)
   /     \        /     \
(N3, 2) (N6, 4)  ( , 2)  (O, 2)
 / \     /   \
(Y,1)(U,1)(N2,2)(N1,2)
         / \   / \
       (V,1)(E,1)(I,1)(L,1)
```

### 步骤四：从哈夫曼树生成编码

从根节点开始遍历，向左为 `0`，向右为 `1`，到达叶子节点时所经过的路径就是该字符的哈夫曼编码。

-   `O`: `11` (频率高，编码短)
-   ` `: `10` (频率高，编码短)
-   `I`: `0110` (频率低，编码长)
-   `L`: `0111`
-   `V`: `0100`
-   `E`: `0101`
-   `Y`: `000`
-   `U`: `001`

> **解码的关键**
> 要想解码一段哈夫曼编码后的数据，必须拥有与之对应的**哈夫曼树**或**频率表**。因此，在实际应用中，压缩文件通常会包含两部分：
>
> 1.  用于重建哈夫曼树的元数据（如字符频率表）。
> 2.  经过哈夫曼编码的压缩数据。
> 这也意味着，对于非常小的文件，压缩后的大小可能反而会增加，因为存储元数据的开销超过了压缩带来的收益。

## JavaScript 实现示例

下面是一个简化的哈夫曼编码的 JavaScript 实现，帮助我们更好地理解整个流程。

```javascript
// 1. 定义树节点
class HuffmanNode {
  constructor(char, freq, left = null, right = null) {
    this.char = char;   // 字符
    this.freq = freq;   // 频率
    this.left = left;   // 左子节点
    this.right = right; // 右子节点
  }
}

// 2. 主函数：编码
function huffmanEncode(text) {
  // 步骤一：统计频率
  const freqMap = {};
  for (const char of text) {
    freqMap[char] = (freqMap[char] || 0) + 1;
  }

  // 步骤二：创建叶子节点并放入优先队列
  // 这里用数组和 sort 模拟最小优先队列
  const priorityQueue = [];
  for (const char in freqMap) {
    priorityQueue.push(new HuffmanNode(char, freqMap[char]));
  }

  const sortQueue = () => priorityQueue.sort((a, b) => a.freq - b.freq);
  sortQueue();

  // 步骤三：构建哈夫曼树
  while (priorityQueue.length > 1) {
    const left = priorityQueue.shift();
    const right = priorityQueue.shift();

    const parent = new HuffmanNode(null, left.freq + right.freq, left, right);
    priorityQueue.push(parent);
    sortQueue();
  }

  const huffmanTreeRoot = priorityQueue[0];

  // 步骤四：生成编码表
  const huffmanCodes = {};
  function generateCodes(node, currentCode) {
    if (!node) return;
    if (node.char !== null) {
      huffmanCodes[node.char] = currentCode;
      return;
    }
    generateCodes(node.left, currentCode + '0');
    generateCodes(node.right, currentCode + '1');
  }

  generateCodes(huffmanTreeRoot, '');

  // 生成编码后的字符串
  let encodedText = '';
  for (const char of text) {
    encodedText += huffmanCodes[char];
  }

  return {
    codes: huffmanCodes,
    encoded: encodedText,
  };
}

// 解码函数
function huffmanDecode(encodedText, codes) {
  // 为了高效解码，反转 codes 映射
  const reversedCodes = {};
  for (const char in codes) {
    reversedCodes[codes[char]] = char;
  }

  let decodedText = '';
  let currentCode = '';
  for (const bit of encodedText) {
    currentCode += bit;
    if (reversedCodes[currentCode]) {
      decodedText += reversedCodes[currentCode];
      currentCode = '';
    }
  }
  return decodedText;
}

// --- 测试 ---
const originalText = "i love you i love you i love you";
const { codes, encoded } = huffmanEncode(originalText);

console.log("原始文本:", originalText);
console.log("哈夫曼编码表:", codes);
console.log("编码后:", encoded);

const decodedText = huffmanDecode(encoded, codes);
console.log("解码后:", decodedText);

// 计算压缩率
const originalBits = originalText.length * 8; // 假设 ASCII 编码
const encodedBits = encoded.length;
console.log(`压缩率: ${((1 - encodedBits / originalBits) * 100).toFixed(2)}%`);
```

## 总结与思考

1.  **核心思想**：哈夫曼编码是贪心算法的经典应用，通过赋予高频字符短编码、低频字符长编码来实现数据压缩。
2.  **关键数据结构**：哈夫曼树是实现编码的核心，而最小优先队列是高效构建哈夫曼树的关键。
3.  **前提条件**：解码需要编码时使用的同一棵哈夫曼树，因此树的信息必须与数据一同存储或传输。
4.  **适用场景**：对于字符频率分布极不均匀的数据（如普通文本文件），压缩效果非常好。对于频率分布均匀或已经压缩过的数据，效果不佳甚至可能产生负优化。
5.  **扩展**：在实际应用中，还有更高级的变种，如**动态哈夫曼编码（Adaptive Huffman Coding）**，它可以在一次遍历中同时完成频率统计和编码，非常适合流式数据处理。

理解哈夫曼编码不仅是掌握一个具体的算法，更是学习一种利用数据分布特征进行优化的思维方式。这种思想在缓存策略（如 LFU）、数据库索引优化等领域都有所体现。
