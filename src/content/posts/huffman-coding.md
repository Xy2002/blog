---
author: Marshall
pubDatetime: 2026-03-19T07:55:56Z
title: "哈夫曼编码"
slug: huffman-coding
featured: false
draft: false
tags:
  - Algorithm
description: "哈夫曼编码给高频字符短编码、低频字符长编码，靠反复合并频率最低的两个节点建树。频率分布越不均匀压缩越明显，短文本光存编码表就可能亏本。"
---

一段文本里，空格和字母 e 出现的次数，可能是字母 z 的几十倍。但是定长编码不管这个，每个字符一样长，ASCII 8 位，出现一千次的空格和出现一次的 z 占一样的地方。哈夫曼编码的想法很直接：高频字符给短编码，低频字符给长编码，总长度自然就降下来了。

拿 `I LOVE YOU` 算一笔账。10 个字符，空格和 O 各出现 2 次，I、L、V、E、Y、U 各 1 次。ASCII 编码是 80 位。哈夫曼编码之后，空格和 O 用 2 位，Y、U 用 3 位，其余四个字母用 4 位，总长度 2×2+2×2+3+3+4×4=30 位。省了六成多。

## 前缀码：为什么解码不会歧义

变长编码有个前提要解决：编码拼在一起之后，怎么切分。假设 A 编成 `0`，B 编成 `01`，收到 `01` 就分不清是 B，还是 A 后面跟着一个 `1` 开头的字符。

哈夫曼编码是前缀码，任何一个字符的编码都不是另一个字符编码的前缀。`{A: 0, B: 10, C: 110}` 就是前缀码，收到 `010110`，从头读，`0` 是 A，`10` 是 B，`110` 是 C，切分唯一，不需要分隔符。前缀这个性质不是额外加的约束，它是下面建树过程的自然结果：字符全在叶子节点上，叶子不可能是另一个叶子的祖先，路径自然互不为前缀。

## 建树：每次合并频率最低的两个

哈夫曼树是贪心算法的经典应用。过程是把每个字符做成叶子节点，权重是频率，放进最小优先队列，然后反复取出频率最低的两个节点，合并成一个新节点，权重是两者之和，再放回队列，直到只剩一个根节点。

`I LOVE YOU` 的合并过程：

```
初始队列: I1 L1 V1 E1 Y1 U1 空格2 O2
合并 I+L -> 2，队列: V1 E1 Y1 U1 空格2 O2 (IL)2
合并 V+E -> 2，队列: Y1 U1 空格2 O2 (IL)2 (VE)2
合并 Y+U -> 2，队列: 空格2 O2 (IL)2 (VE)2 (YU)2
合并 空格+O -> 4，队列: (IL)2 (VE)2 (YU)2 (空格O)4
合并 (IL)+(VE) -> 4，队列: (YU)2 (空格O)4 (ILVE)4
合并 (YU)+(ILVE) -> 6，队列: (空格O)4 (YUILVE)6
合并 -> 根节点 10
```

为什么每次挑最低的两个？频率越低的字符，编码越长越划算，合并得越早，在树里位置越深。两个最低的先合并，等于把最长的编码留给最不常出现的字符。频率相同时挑哪两个都行，树的形状和具体编码会不同，但是总长度一样。上面第 4 步队列里全是 2，先合并哪两个纯看实现时的排序稳定性。

树建好之后，从根往下走，左走记 `0`，右走记 `1`，到叶子时走过的路径就是编码：

```
            (10)
           /    \
        (6)      (4)
       /   \    /   \
     (2)   (4) 空格   O
     Y U  /   \
         (2)   (2)
         V E   I L
```

对应的编码是空格=`10`、O=`11`、Y=`000`、U=`001`、V=`0100`、E=`0101`、I=`0110`、L=`0111`，总长度 30 位，和开头算的一致。不过要注意，8 个不同字符用定长编码只需要 3 位，10 个字符也是 30 位，这个例子里哈夫曼并没有占到便宜。原因在于频率太均匀，2 次和 1 次只差一倍，拉不开差距。

换个频率悬殊的例子感觉就明显了。假设一段文本里 A 出现 50 次，B 30 次，C 15 次，D 5 次。合并 D+C=20，合并 (DC)+B=50，合并 (DCB)+A=100。编码是 A=`1`（1 位）、B=`01`（2 位）、C=`001`（3 位）、D=`000`（3 位），总长度 50×1+30×2+15×3+5×3=170 位。定长编码每个字符 2 位，一共 200 位。频率越悬殊，省得越多，这就是哈夫曼编码的适用条件。

衡量一棵哈夫曼树好坏的指标叫带权路径长度，WPL，所有叶子的频率乘以编码长度再求和，就是编码后的总位数。哈夫曼算法保证 WPL 最小，前提是只用前缀码这一种形式。

## JavaScript 实现

实现分四步：统计频率、建树、生成编码表、编码。优先队列这里用数组加排序模拟，数据量小的时候够用：

```js
class HuffmanNode {
  constructor(char, freq, left = null, right = null) {
    this.char = char;
    this.freq = freq;
    this.left = left;
    this.right = right;
  }
}

function buildTree(text) {
  const freqMap = {};
  for (const char of text) {
    freqMap[char] = (freqMap[char] || 0) + 1;
  }
  const queue = Object.entries(freqMap).map(
    ([char, freq]) => new HuffmanNode(char, freq)
  );
  const sortQueue = () => queue.sort((a, b) => a.freq - b.freq);
  sortQueue();

  while (queue.length > 1) {
    const left = queue.shift();
    const right = queue.shift();
    queue.push(new HuffmanNode(null, left.freq + right.freq, left, right));
    sortQueue();
  }
  return queue[0];
}

function buildCodes(root) {
  const codes = {};
  // 只有一个字符时编码为空串，补一个 "0"
  if (root.char !== null) {
    codes[root.char] = "0";
    return codes;
  }
  const walk = (node, prefix) => {
    if (node.char !== null) {
      codes[node.char] = prefix;
      return;
    }
    walk(node.left, prefix + "0");
    walk(node.right, prefix + "1");
  };
  walk(root, "");
  return codes;
}

function huffmanEncode(text) {
  const codes = buildCodes(buildTree(text));
  return { codes, encoded: [...text].map((c) => codes[c]).join("") };
}

function huffmanDecode(encoded, codes) {
  const reversed = Object.fromEntries(
    Object.entries(codes).map(([char, code]) => [code, char])
  );
  let result = "";
  let current = "";
  for (const bit of encoded) {
    current += bit;
    if (reversed[current]) {
      result += reversed[current];
      current = "";
    }
  }
  return result;
}

const { codes, encoded } = huffmanEncode("i love you i love you");
console.log(codes);
console.log(encoded.length, "bits");
console.log(huffmanDecode(encoded, codes)); // i love you i love you
```

两个边界要注意。文本里只有一个不同字符时，树只有一个叶子，路径为空，编码会是空字符串，解码就对不上了，所以代码里给它补了个 `0`。空字符串则连根节点都没有，调用前要先拦住。

还有个性能上的坑：用数组排序模拟优先队列，每次合并都要重新排序，字符种类多的时候是 O(n² log n)。正经实现用最小堆，每次取最小和插入都是 O(log n)。字符种类通常不超过几百，这个差距在文本压缩里不明显，但是原理上要知道。

## 实际压缩里哈夫曼的位置

解码需要同一棵树，所以编码表必须跟着数据一起存。`I LOVE YOU` 省下的 50 位，光存 8 个字符的频率表就超了，短文本用哈夫曼编码是亏本买卖。文本越长，编码表的开销摊得越薄，这也是为什么压缩对大文件效果好、小文件经常越压越大。

再来看看它和真实压缩工具的关系。gzip 用的 DEFLATE 算法是两段式：先用 LZ77 把重复片段替换成引用，再用哈夫曼编码压缩剩下的符号。HTTP 的 gzip 压缩、图片的 JPEG 和 PNG，内部都有哈夫曼编码的身影，但是单独用它只能处理频率分布，处理不了重复片段，压缩率有限。动态哈夫曼编码是另一个变种，边读边调整树，不用预先统计频率，适合流式数据，代价是实现复杂得多。

实际格式里存编码表有个省空间的技巧，叫规范哈夫曼编码。DEFLATE 和 JPEG 用的都是这个变种：不存整棵树，只存每个符号的编码长度，解码端按约定规则从长度重建出编码。编码长度每个符号占几个比特，比存频率表或者树结构小得多。原理是同长度的编码按符号顺序依次分配，只要长度定下来，编码就是确定的。这个细节说明哈夫曼编码落地时，编码表开销是被认真优化过的，不是直接把树序列化了事。

最后留个判断标准：数据里符号频率悬殊、数据量足够大，哈夫曼编码收益明显；频率均匀或者数据已经压缩过，再压一次基本没用，甚至变大。已经压缩过的数据频率接近均匀分布，这正是它压不动的原因。
