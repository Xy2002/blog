---
title: 给网易云桌面端做无缝播放：从切歌间隙到同一音频时钟
author: Marshall
description: >-
  网易云桌面端切歌的间隙不是单一延迟，而是结束事件、队列推进、取链接、下载、解码一串串行等待。ncm-gapless 用 CDP 把补丁注入 CEF
  页面，拦截官方播放桥接，提前下载解码下一首，再把两首排到同一个 AudioContext 的时钟上，边界差做到 0 采样。这篇拆它的注入、接管、调度、AAC
  时长修正和双平台维护。
pubDatetime: 2026-12-31T04:40:00.000Z
featured: true
draft: false
tags:
  - 项目
  - 桌面端
---
听一张连续录制的专辑，比如 Dawn FM 这种曲目之间本来就连着的，官方桌面端每切一首都会顿一下。顿的时间不长，几百毫秒，但是连续专辑的衔接就断在这里。

ncm-gapless 是给 Windows 和 macOS 官方桌面端做的无缝播放补丁。思路一句话：提前把下一首准备好，在同一个音频时钟上接续播放。不做交叉淡化，也不靠检测静音猜边界，曲目本身的静音保留。下面按问题、思路、实现、坑的顺序拆。

## 间隙到底由什么构成

先看官方播放器切歌时发生了什么。一首歌播完，原生播放器发出结束事件，界面层收到事件后推进队列，决定下一首是什么，再走权限检查、取播放链接、把链接交给原生播放器，原生播放器下载、缓冲、解码，最后出声。

这一串全是串行的，而且每一环都要等上一环完成。假设结束事件到界面处理完是 20 毫秒，取链接的网络请求 150 毫秒，下载和缓冲再 200 毫秒，加起来就是接近 400 毫秒的静音。网络差的时候更久。其实单看每一环都不慢，问题在于它们全部发生在上一首结束之后，听众能感知的就是这一整段空白。

还有一个更隐蔽的问题：就算把下载提前了，只要启动下一首的时机依赖 JavaScript 的结束回调，回调的调度延迟、界面渲染的耗时，都会直接变成两首歌之间的间隔。回调晚到 30 毫秒，间隙就多 30 毫秒。这个时候靠优化回调速度是治不好的，时机本身就不该由回调决定。

所以无缝播放要解决两件事：下一首的数据要在上一首结束前就准备好，下一首的开始时间要在上一首结束前就定好。两个都提前，间隙才没有来源。

把两条链路摆在一起，差别一眼能看出来：

```mermaid
flowchart LR
  subgraph official["官方：结束之后串行等待"]
    direction LR
    A["结束事件"] --> B["队列推进"] --> C["取播放链接"] --> D["下载缓冲"] --> E["解码出声"]
  end
  subgraph gapless["补丁：结束之前全部备好"]
    direction LR
    F["当前首播放中"] --> G["预取下一首"] --> H["下载并解码"] --> I["排入同一时钟"]
    I --> J["到点自动出声"]
  end
  official --> K["间隙约 400 毫秒"]
  gapless --> L["边界差 0 采样"]
```

补丁没有让任何一环变快，只是把整条链挪到了上一首结束之前，结束时刻只剩下出声本身。

## 思路：两首歌排到同一个时钟上

Web Audio 刚好提供了这个能力。把当前曲目和下一首都解码成 PCM 的 AudioBuffer，交给同一个 AudioContext，提前指定下一首的开始时间：

```text
下一首开始时间 = 当前首开始时间 + 当前首 PCM 帧数 / 采样率
```

假设采样率 48000，当前首解码后是 14,400,000 帧，时长正好 300 秒。下一首的 source 节点就排在当前首开始时间加 300 秒的位置，采样级对齐。上一首的结束回调只负责交接内部状态、通知界面换曲目信息，回调晚一点也无所谓，因为声音已经按计划开始了。

这个方案和另外两种常见做法的区别要说清楚。交叉淡化是把两首歌重叠几秒做音量渐变，听感上是连上了，但是曲目内容被改了，连续专辑的原始衔接反而被破坏。静音检测是分析波形找曲尾的静音段来猜边界，猜错了就切掉内容或者留尾巴。提前调度不猜也不改，边界就是 PCM 的帧数，前提是解码出来的帧数必须准确。这个前提后面会变成一个大坑，先记着。

代价也很明确：每首歌要完整下载、完整解码成 PCM 才能播。PCM 是不压缩的，假设一首 5 分钟、48000 采样率、双声道、Float32，就是 5 × 60 × 48000 × 2 × 4 ≈ 115 MB。当前首加下一首两份，所以内存预算要设上限，项目里单文件压缩数据预算 80 MiB，两首 PCM 合计 256 MiB，超了就交回官方播放器。首次选曲也要等下载加解码，起播比官方慢，这是换无缝要付的。

## 补丁怎么进到客户端里

网易云桌面端的界面跑在内置的 Chromium / CEF 里，这一点决定了补丁的形态：不用改安装文件，不用写原生插件，往页面里注入 JavaScript 就够了。

注入走的是 Chrome DevTools Protocol。启动器让客户端带上回环地址的调试参数启动，或者发现已有的调试端口，然后通过 CDP 把四个源文件拼起来执行进页面。Windows 端是 PowerShell 脚本做的这件事：

```powershell
$sources = @('client-adapter.js', 'aac-timing.js', 'gapless-engine.js', 'netease-gapless.js')
$code = ($sources | ForEach-Object { [IO.File]::ReadAllText((Join-Path $PSScriptRoot "src\$_"), [Text.Encoding]::UTF8) }) -join "`n"
$code += "`n;if (!window.NcmGapless.installed) window.NcmGapless.install();"
```

可以看出分层：client-adapter 负责认客户端，aac-timing 处理格式，gapless-engine 是纯调度，netease-gapless 是控制器。音频的下载、解码、播放全在页面里完成，PowerShell 和 Python 只负责启动、注入和查状态。

但是注入只是把代码放进去，真正的难点是代码进去之后怎么拿到官方的播放流程。页面里没有公开 API，SDK、队列、预取入口都藏在 webpack 打包的模块里。适配器的做法是借 webpack 自己的运行时：往 webpackJsonp 里 push 一个临时模块，拿到 require 函数，再遍历已加载模块的 exports，按特征找目标。

```js
target.webpackJsonp.push([[], { [key]: function (module, exports, reference) { require = reference; } }, [[key]]]);
// ...
for (const module of Object.values(require.c)) {
  const exports = module.exports;
  if (exports.AudioPlayer?.setPreloadInfoResult && exports.Bridge?.triggerRegisterCall) sdk = exports;
  // ...
  if (source.includes('preloadIndex') && source.includes('setPreloadInfoResult')) preload = value;
  if (source.includes('skipLocalRpcCache') && source.includes('soundQuality') && source.includes('immerseType')) refresh = value;
}
```

找 SDK 靠的是方法名组合，找预取函数和链接刷新函数靠的是函数源码里包含的特征字符串。播放队列的状态在 Redux store 里，store 又是从 React 的 fiber 树上摸出来的：从根节点的 \_reactRootContainer 出发遍历 fiber，找 memoizedProps 里带 getState、dispatch、subscribe 的对象。遍历上限 10000 个节点，防止死循环。

这套发现机制脆弱是显然的，客户端一升级，模块结构就可能变。所以适配器在动手之前先做契约检查：版本号、桥接方法、状态枚举值、store 形状，逐项核对，任何一项对不上就抛错、拒绝启用，保留官方播放。状态枚举这里有个真实的坑：应用层 Playing 是 2，原生播放事件里的播放值是 1，混用就会状态错乱，所以枚举必须从官方模块里读，不能写死猜测。

## 接管：拦截桥接，而不是绕过官方

发现了 SDK 和 store 之后，接管点选在界面和原生播放器之间的桥接层。Windows 拦截 channel.call，macOS 拦截 SDK 和旧界面各自的 callAdapter。所有 audioplayer.\* 的命令都从这里过，补丁只接管自己能处理的那部分，其余原样转发给原始函数。

注入、发现、接管是三段，整个结构画出来是这样：

```mermaid
flowchart TB
  subgraph inject["注入与发现"]
    CDP["启动器经 CDP 注入"] --> FILES["四个源文件拼接执行"]
    FILES --> FIND["适配器发现 SDK 与 Redux store"]
    FIND --> CHECK{"契约检查通过？"}
    CHECK -->|否| OFF["拒绝启用，保留官方播放"]
  end
  UI["官方界面：选曲、队列、权限"] --> BRIDGE["桥接层 audioplayer.* 命令"]
  CHECK -->|是| HOOK["拦截桥接"]
  HOOK --> BRIDGE
  BRIDGE -->|接管出声相关命令| CTRL["控制器 netease-gapless"]
  BRIDGE -->|其余原样转发| NATIVE["原生播放器"]
  CTRL --> ENGINE["调度引擎 gapless-engine"]
  ENGINE --> CTX["AudioContext 同一时钟出声"]
  CTRL -.->|模拟进度与结束事件| UI
```

可以看出补丁只截断了出声这一段，桥接之上的官方流程全部保留，事件再由控制器模拟回去，界面感知不到换了人。

为什么选这一层？因为官方的选曲、队列、音质选择、权限检查都在桥接之上，补丁不碰这些，只在官方已经决定好「播这首、这个音质、这个授权链接」之后，把真正出声的部分换掉。账号权限、会员、试听限制全走官方流程，补丁不绕过任何东西。试听和受限音源直接不接管，加密的本地缓存也不接管。

接管 load 命令之后，控制器自己下载音源。音源地址只接受网易云的域名，格式只接受 MP3、FLAC、WAV、AAC/M4A。下载是流式读的，边读边累计字节数，超预算立刻取消，不等下完才发现太大。链接遇到 401、403、410 时，通过官方的授权入口刷新一次，只刷一次，再失败就回退。重播旧曲目时旧地址 403 是真实遇到过的情况，刷新时要跳过旧的 RPC 缓存，不然拿回来的还是过期链接。

解码用页面自带的 decodeAudioData。MP3、FLAC、WAV 直接解，AAC 要先过一道时长修正，后面单独说。

出声换了人，界面还得以为一切正常。进度条、曲目信息、定位回执、结束事件，全要由控制器按官方的事件格式发回去。进度是 100 毫秒一个定时器在发 PlayProgress，位置从引擎的时钟算。事件分发也有坑：SDK 公开的 triggerRegisterCall 会把参数数组当成单个参数传，原生回调要的是逐个位置参数，所以适配器绕开它，直接调内部的 \_registerCallQueue 分发，旧界面（比如桌面歌词）还有一套独立的回调表，也要一起通知。

定位回执的顺序更细。官方 SDK 是在定位调用确认之后才注册一次性监听器的，如果回执发得太早，监听器还没注册，回执就丢了，暂停状态下定位会卡住。解法是把 Seek 事件延后到下一个事件轮次再发：

```js
engine.seek(Number(args[2])).then(() => {
  // SDK.seek registers its one-shot listener AFTER its call ack.
  // A timer preserves the native event ordering even while paused.
  setTimeout(() => {
    if (!installed || current !== active) return;
    emit('Seek', active.id, args[1], 0, engine.position());
  }, 0);
});
```

这类问题没有文档，只能靠对照实验一个个摸。补丁的本质是模拟一个原生播放器，官方界面对原生播放器的每一个假设，都要在这里复现。

## 预取与交接：最容易出问题的地方

当前曲目开始播放后，控制器立刻准备下一首。下一首的信息通过官方的预取入口拿：调用官方的 preload 函数，同时临时劫持 setPreloadInfoResult 把结果截下来，拿到下一首的授权播放信息，然后下载、解码、排到当前曲目结尾。只准备紧接的下一首，不多备，因为队列随时会变，多备的都是浪费。

队列、播放模式、音质任何一个变了，旧预取就作废：订阅 store 的变化，比对队列引用、模式、音质，变了就取消正在进行的下载和解码，重新准备。取消靠 AbortController 加代际计数，迟到的解码结果即使回来了，也因为代际对不上被丢弃，不会接管后续曲目。

交接的时刻是这样的：下一首已经在时钟上排好并开始出声，官方界面还不知道，它要等收到 End 事件后推进队列，然后下发新一首的 load 命令。这个 load 命令到达时，补丁发现要播的正是已经在播的那首、同一个音源，就复用已开始的音频，只更新曲目状态和增益，不重新加载。判断「同一首」比对的是 songId 加 md5 加码率，三个都对上才算。

```js
if (handoff && sameSource(handoff.entry.info, info) && engine.current === handoff.entry) {
  current = handoff.entry; handoff = null;
  Object.assign(current, { id, info, playTag: '' });
  // ...
  return;
}
```

预取到交接其实是一个状态机，作废和回退都是正常出口：

```mermaid
stateDiagram-v2
  state "当前播放" as Playing
  state "预取中" as Prefetching
  state "已排入时钟" as Scheduled
  state "交接复用" as Handoff
  state "作废" as Invalidated
  state "回退官方" as Fallback
  [*] --> Playing
  Playing --> Prefetching: 截获官方预取结果
  Prefetching --> Scheduled: 下载解码完成
  Prefetching --> Invalidated: 队列、模式或音质变化
  Invalidated --> Prefetching: 按新队列重新准备
  Scheduled --> Handoff: 官方 load 到达且同源
  Scheduled --> Invalidated: 用户手动跳歌
  Handoff --> Playing: 只更新曲目状态
  Prefetching --> Fallback: 剩余不足 60 毫秒或超预算
  Fallback --> Playing: 本次不无缝
```

无缝只是其中一条路径，队列一变就作废重来，条件证明不了就回退，状态机里没有硬撑的分支。

如果官方切到的不是预取的那首，比如用户手动跳了歌，那就走正常加载，预取作废。引擎那边还有一道防线：下一首准备得太晚，当前首剩余时间不足 60 毫秒时，queue 直接拒绝排入，宁可这次不无缝，也不把一个迟到的开始报成无缝衔接。

暂停和恢复控制的是整个 AudioContext 的时钟。暂停就是 suspend，时钟冻结，两首歌的相对位置纹丝不动；恢复就是 resume。定位和变速没法在已排好的节点上改，只能停掉当前和下一首的节点，按新位置重新排。变速这里踩过一个坑：官方客户端在每次 load 之后会把当前倍速重新下发一遍，1 倍速下发 1 倍速，引擎如果照单全收走 setRate、seek、play 的流程，就会把已经在播的第二首停掉重排，插入约 100 毫秒的启动延迟，听感上就是第二首开头卡一下。这个延迟是 WASAPI 回录实测出来的 100.6 毫秒。修法很简单，相同倍速直接返回：

```js
if (rate === this.rate) return;
```

一行代码，但是没有回录测量的话，这个卡顿只会停留在「感觉有点不对」的层面，定位不到。

## AAC 的时长为什么不能信

前面说过，提前调度的前提是解码帧数准确。MP3、FLAC、WAV 的 decodeAudioData 结果基本可信，AAC/M4A 不行。

AAC 编码有 priming，也就是编码延迟，编码器会在开头塞入一段延迟采样，结尾补齐到整帧。容器里用编辑列表（elst）标出有效范围的起点，用样本时长表（stts）记录每个包的时长，用 mdhd 记录媒体时长。问题是这些字段的写法各家不一致：有的文件 mdhd.duration 包含 priming，有的不包含；电影时基（mvhd 的 timescale）又常常是粗粒度的毫秒级，编辑时长换算成采样时会产生亚毫秒的量化误差。CEF 解码时按这些元数据裁剪，结果就是尾部少 11 到 32 个采样。32 个采样在 48000 采样率下是 0.67 毫秒，听不出来，但是边界对齐的账就差了这 0.67 毫秒，而且每首歌差得不一样。

aac-timing.js 做的事情是把 MP4 的 box 结构完整解析一遍，核对 stts、elst、mdhd、mvhd 四者能不能互相解释：样本表总时长减去编辑起点得到有效时长，mdhd 必须等于总时长或有效时长之一，对不上就拒绝。确认有效采样范围之后，只改时长元数据，把电影时基提升到和媒体时基一致，让编辑时长精确到采样级，音频包本身一个字节不动。

```js
// Equal movie/media time scales make the edit duration sample accurate.
view.setUint32(metadata.movieTiming.scaleOffset, metadata.mediaScale);
duration(metadata.movieTiming.durationOffset, metadata.movieTiming.wide, metadata.validTicks);
duration(metadata.editOffset, metadata.editWide, metadata.validTicks);
```

判断标准定得很保守：只有能证明有效范围精确到采样时才接受，粗粒度毫秒时长换算出来的整数不算证据，样本表尾部不精确、编辑时基又粗于一个采样时直接拒绝，回退官方播放。解码之后还要再验一次，解码帧数和预期差超过 1 帧就判定失败。宁可这首不无缝，也不能排一个错位的边界。

## 双平台差异：音频核心共用，接入层完全不同

两端的 CEF 版本、桥接方式、持久化方式都不一样。Windows 客户端 3.1.42 是 CEF 91，macOS 3.1.12 实际内核是 Chromium 116，UA 里写的 Chrome 120 不是真的。桥接上 Windows 是一条 channel.call，macOS 是 SDK 和旧界面两套 callAdapter，要各拦截一份，停用时还要按原始属性描述符恢复，不能简单 delete。

停用恢复的顺序两端也不同。Windows 重新走一遍官方的 setPlaying 派发就能恢复位置和状态。macOS 这边命令确认不代表定位完成，官方 SDK 的定位监听又可能晚于原生回执注册，恢复要预先订阅定位完成事件、把已加载的授权信息直接交回 SDK、等原生暂停真正完成，再确认曲目没被后台队列覆盖。每一步都是实机试出来的。

持久化是差异最大的地方。补丁驻留在页面内存，客户端一重启就没了，怎么让它每次自动回来？

Windows 有两个可选组件。启动模块在客户端初始化时加载补丁，加载器完成后退出，不常驻。自动维护组件由系统任务定时短暂运行，客户端更新后检查兼容性、修复加载模块、获取补丁更新，运行中的客户端延后处理，不会强行关闭。更新包要验签和核对哈希才安装，离线时用已验签的缓存修复。

macOS 用的是系统「快捷指令」的 App 启动触发器。每次打开网易云，系统执行一个短脚本，脚本把缺少调试参数的实例正常退出、带参数重开、注入补丁，然后退出。没有常驻监听进程，应用文件和原厂签名保持不变。停止脚本先撤销自动启用令牌，再卸载内存补丁，顺序反了的话，卸载完系统又会把补丁装回来。

两条持久化路线摆在一起看：

```mermaid
flowchart TB
  subgraph win["Windows"]
    W1["启动模块随客户端初始化加载"] --> W2["加载器退出，不常驻"]
    W3["系统任务定时维护"] --> W4["验签核哈希后修复或更新"]
  end
  subgraph mac["macOS"]
    M1["快捷指令 App 启动触发器"] --> M2["无调试参数实例正常退出"]
    M2 --> M3["带参数重开并注入"]
    M3 --> M4["脚本退出，不常驻"]
  end
  win --> COMMON["不改官方文件 · 不常驻 · 失败保留官方播放"]
  mac --> COMMON
```

形态完全不同，区别只在补丁怎么回来，回来之后注入的是同一套代码。

两条路线的共同点是：都不改官方文件，都不常驻，失败了都是保留官方播放。区别在于 Windows 能装自己的 DLL 和维护任务，macOS 只能借系统的自动化机制，所以 macOS 的首次配置要用户手动在系统界面里确认快捷指令和脚本许可，这一步没法自动化掉。

## 验证：怎么证明真的无缝

「听起来没间隙」不算证据。这个项目用了三层验证。

第一层是调度账本。状态里有 lastBoundaryDeltaFrames，记录最近一次换曲时下一首计划开始位置和上一首计划结束位置的帧差，0 表示调度对齐。自然播放 Dawn FM 到 Gasoline、How Do I Make You Love Me? 到 Take My Breath 两组，从头播完，调度接缝都是 0 采样，错误、回退、未准备结束都是 0。观察命令在曲目开始几秒后才进入采样，没有用定位或倍速制造结果。

第二层是离线渲染。用真实 CEF 的音频图渲染解码后的缓冲，逐采样比对。前面那个倍速重排的 bug，离线用例在修复前失败、修复后逐采样误差为 0。

第三层是真实输出回录。WASAPI 录下默认输出设备的声音，在内存里用真实解码的参考波形定位衔接前后的音频，比较额外插入的时间。分析网格 8 kHz，也就是 0.125 毫秒；相关度不足、回录溢出、插入超过 5 毫秒都不算通过。第一次自然回录时移是 0，但是采样率转换没做带限，相关度不够，结果保留为未通过，测量工具改成两路先统一低通再降采样，用生成信号和人为插入 100 毫秒停顿两组对照确认检测能力之后，才重新测。这一层证明的是本机默认输出设备上的真实声音，蓝牙链路和主观听感还没验收，文档里明确写了这个边界。

## 边界和还没解决的

这个补丁的适用面要说清楚。它是实验性的，绑定客户端的内部接口，官方一升级就可能失效，契约检查能保证失效时是干净地不启用，而不是把播放搞坏，但不能保证新版能用。首次起播要等完整下载和解码，长音轨、弱网、超内存预算都会回退。官方音效、空间音频、独占设备、系统媒体控制走的是原生播放器的链路，换成 Web Audio 之后表现可能不同。随机播放、单曲循环、动态改队列、切音质、切设备这些场景还在完善。macOS 同一进程内页面重载后补丁会消失，要重启客户端。

其实整个项目的取舍就一条：只接管能证明正确的部分，其余全部交回官方。无缝的前提是帧数准确、时机准确、状态准确，任何一环证明不了，就宁可有间隙。这个原则让它在很多场景下会主动放弃，但放弃的结果是官方播放，不会更糟。
