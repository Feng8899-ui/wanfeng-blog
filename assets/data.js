const SITE = {
  "name": "FFJay",
  "owner": "晚风",
  "role": "在读 · infp",
  "since": "2026-09-15",
  "description": "嵌入式工程师vlog、观影笔记、生活碎片和随手写的随笔",
  "avatar": "assets/images/avatar.png?v=mxzhes81",
  "likes": "王俊凯",
  "contact": "2962639696@qq.com",
  "intro": "喜欢周杰伦、喜欢看演唱会、精神洁癖强",
  "tmapKey": "AOVBZ-LRWY7-ZEOXF-POHJN-SEAX3-EVFOM"
};

const TRACK = {
  "title": "晴天",
  "artist": "周杰伦",
  "src": "",
  "progress": 0,
  "current": "0:00",
  "total": "4:29"
};

const PLAYLIST = [
  { title: "晴天", artist: "周杰伦", total: "4:29" },
  { title: "七里香", artist: "周杰伦", total: "4:59" },
  { title: "稻香", artist: "周杰伦", total: "3:43" },
  { title: "告白气球", artist: "周杰伦", total: "3:35" },
  { title: "简单爱", artist: "周杰伦", total: "4:28" },
  { title: "夜曲", artist: "周杰伦", total: "3:46" },
  { title: "青花瓷", artist: "周杰伦", total: "3:59" },
  { title: "搁浅", artist: "周杰伦", total: "4:00" },
  { title: "退后", artist: "周杰伦", total: "4:14" },
  { title: "蒲公英的约定", artist: "周杰伦", total: "4:12" },
  { title: "倒带", artist: "蔡依林", total: "4:19" },
  { title: "日不落", artist: "蔡依林", total: "3:50" },
  { title: "说爱你", artist: "蔡依林", total: "3:46" },
  { title: "布拉格广场", artist: "蔡依林 / 周杰伦", total: "4:54" },
  { title: "爱情三十六计", artist: "蔡依林", total: "3:37" },
  { title: "柠檬草的味道", artist: "蔡依林", total: "4:34" },
];

const SKILLS = [
  { label: "Vue", bg: "#42b883", text: "V" },
  { label: "React", bg: "#61dafb", text: "R" },
  { label: "Node", bg: "#339933", text: "N" },
  { label: "TS", bg: "#3178c6", text: "TS" },
  { label: "Python", bg: "#3776ab", text: "Py" },
  { label: "Figma", bg: "#f24e1e", text: "F" },
  { label: "Git", bg: "#f05033", text: "G" },
  { label: "SQL", bg: "#e38c00", text: "S" },
];

const POSTS = [
  {
    id: "post-20261224-e6o7",
    title: "嵌入式岗位全景：分类、职责与技术栈解析",
    date: "2026-12-24",
    category: "技术 / 笔记",
    tags: ["嵌入式","职业规划","岗位分类","嵌入式Linux","单片机","BSP"],
    excerpt: "把「嵌入式」拆开看：从 MCU 固件到 Linux 驱动、硬件与算法，一文理清各类岗位的职责边界与技术栈。",
    content: `
      <p><strong>嵌入式岗位全景</strong>：分类、职责与技术栈解析 「嵌入式」是一个过于笼统的说法。招聘启事上同样写着「嵌入式工程师」，实际工作可能是在 8 位单片机上点灯，也可能是在给多核 SoC 移植 Linux 内核，或是画一块四层板的原理图。岗位之间的技能树、日常产出与职业路径差异显著。本文按技术层级对嵌入式岗位做系统分类，并说明各类岗位的职责边界、核心技术栈与适合人群，作为择业与分工的参考框架。 一、先分清两个基础维度 在具体分类之前，有两个决定岗位走向的根本区分：</p>
      <ul>
      <li>软件 vs 硬件：软件侧围绕代码、编译、操作系统与驱动；硬件侧围绕器件选型、电路设计、PCB 与信号完整性。二者协作，但能力模型几乎不重叠。</li>
      <li>MCU vs MPU（是否跑 Linux）：</li>
      <li><strong>MCU（微控制器）</strong>：片上集成 Flash 与 SRAM，通常无 MMU，运行裸机或 RTOS（FreeRTOS、RT-Thread 等），强调实时性、低功耗与成本控制。</li>
      <li>MPU（微处理器 / 应用处理器）：需外挂 DDR 与存储，带 MMU，运行 Linux 等宏内核操作系统，强调算力、多任务与丰富外设/网络能力。</li>
      </ul>
      <p>这两条轴线交叉，基本就能定位到具体岗位。 二、岗位分类总览 岗位方向 主要对象 典型技术栈 核心产出 单片机 / 嵌入式软件 MCU C/C++、RTOS、外设驱动 固件程序、控制逻辑 嵌入式 Linux 应用 MPU + Linux C/C++、Python、Socket、Qt 上层应用、通信服务 驱动 / 内核开发 MPU + Linux 内核 设备树、字符/块设备驱动、内核机制 驱动程序、内核裁剪 BSP / 固件 芯片与板级 Bootloader、U-Boot、TF-A、移植 板级支持包、启动链 硬件工程师 电路与 PCB 原理图、Layout、电源、EMC 原理图、PCB、BOM 控制 / 算法 控制与信号处理 PID、FOC、DSP、边缘 AI 控制算法、模型部署 测试 / 可靠性 系统与版本 HIL、自动化测试、示波器 测试用例、验证报告 系统架构 全局技术方案 选型、软硬件划分、架构设计 架构文档、技术决策 三、各类岗位详解 1. 单片机 / 嵌入式软件工程师 最常见的入门方向，负责在 MCU 上编写固件。</p>
      <ul>
      <li><strong>职责</strong>：外设驱动配置（GPIO、定时器、串口、SPI、I2C、ADC、DMA）、业务逻辑实现、RTOS 任务划分、低功耗与稳定性优化。</li>
      <li><strong>技术栈</strong>：C 语言为主，配合寄存器/HAL/LL 库、RTOS、少量 C++；需读懂参考手册与数据手册。</li>
      <li><strong>特点</strong>：贴近硬件、反馈直接，调试依赖示波器与逻辑分析仪；对实时性和资源（RAM/Flash）敏感。</li>
      <li><strong>适合</strong>：喜欢从底层把一件事完全掌控、能沉下心调寄存器与时序的人。</li>
      <li>嵌入式 Linux 应用开发工程师 在已跑通 Linux 的板子上开发上层应用，是软硬件之间偏「软」的一端。</li>
      <li><strong>职责</strong>：多进程/多线程编程、网络通信（Socket/MQTT/HTTP）、文件与数据库、GUI（Qt/LVGL）、设备数据接入与业务处理。</li>
      <li><strong>技术栈</strong>：C/C++、Python、Linux 系统调用、POSIX、Shell、常用构建工具。</li>
      <li><strong>特点</strong>：与通用后端开发有相通之处，但需要理解嵌入式资源约束、交叉编译与现场部署环境。</li>
      <li><strong>适合</strong>：偏好应用层逻辑、有一定软件工程基础的人。</li>
      <li>嵌入式 Linux 驱动 / 内核工程师 负责让操作系统正确识别并驱动硬件，是「软件操控硬件」的核心枢纽。</li>
      <li><strong>职责</strong>：编写字符设备/块设备/网络设备驱动、设备树（Device Tree）配置、内核裁剪与移植、中断与 DMA、电源管理、调试内核异常。</li>
      <li><strong>技术栈</strong>：Linux 内核机制、C、设备树、内核调试（printk、ftrace、crash、JTAG）。</li>
      <li><strong>特点</strong>：门槛较高，需同时理解内核子系统与硬件时序，问题定位周期长。</li>
      <li><strong>适合</strong>：对操作系统原理有兴趣、愿意深入内核源码的人。</li>
      <li>BSP / 固件工程师 负责「板子从上电到能跑系统」的最底层环节，与驱动岗常有重叠。</li>
      <li><strong>职责</strong>：Bootloader（U-Boot / TF-A）移植、芯片 bring-up、启动链与安全启动（Secure Boot）、固件升级（OTA）、DDR 初始化与时序调试。</li>
      <li><strong>技术栈</strong>：汇编基础、C、启动流程、烧录与调试工具、硬件时序。</li>
      <li><strong>特点</strong>：处于软硬件交界，问题的根因往往在时钟、电源或引脚，需要跨团队协作。</li>
      <li><strong>适合</strong>：享受解决「板子不亮」这类从零到一问题的人。</li>
      <li>嵌入式硬件工程师 负责物理载体，决定产品能不能稳定、低成本地量产。</li>
      <li><strong>职责</strong>：器件选型、原理图设计、PCB  Layout、电源树与时钟设计、信号完整性与 EMC、DFM（可制造性）、样机调试。</li>
      <li><strong>技术栈</strong>：模拟/数字电路、EDA 工具（Altium、KiCad、Cadence、PADS）、示波器与频谱仪。</li>
      <li><strong>特点</strong>：改版成本高，强调严谨与前期校验；需要与软件工程师共同核对引脚与时序。</li>
      <li><strong>适合</strong>：对电路本身有兴趣、动手能力强、做事细致的人。</li>
      <li>控制 / 算法工程师 聚焦「让系统算得准、控得稳」，是附加值较高的方向。</li>
      <li><strong>职责</strong>：电机控制（FOC/PID）、传感器融合与滤波、数字信号处理、图像/视觉处理、边缘 AI 模型在 MCU/NPU 上的部署与优化。</li>
      <li><strong>技术栈</strong>：控制理论、MATLAB/Simulink、C/C++、DSP 指令优化、机器学习推理框架（如 TFLite Micro）。</li>
      <li><strong>特点</strong>：需要数学与专业领域知识，常与特定行业（机器人、汽车、工业）深度绑定。</li>
      <li><strong>适合</strong>：数学基础扎实、希望建立技术壁垒的人。</li>
      <li>测试 / 可靠性工程师 保障产品在各种边界条件下稳定工作。</li>
      <li><strong>职责</strong>：制定测试方案、搭建硬件在环（HIL）平台、自动化测试脚本、老化与可靠性验证、功能安全与合规性测试、缺陷复现与回归。</li>
      <li><strong>技术栈</strong>：测试框架、Python/C、示波器/逻辑分析仪/电子负载、需求追踪。</li>
      <li><strong>特点</strong>：需要「找茬」思维与系统化方法，是量产前最后一道质量关口。</li>
      <li>嵌入式系统架构师 面向复杂项目的技术决策者，通常由上述某一方向资深工程师成长而来。</li>
      <li><strong>职责</strong>：芯片与平台选型、软硬件功能划分、系统架构与接口定义、实时性与可靠性设计、技术风险评估、跨团队技术对齐。</li>
      <li><strong>技术栈</strong>：覆盖上述多个领域的广度，加上工程经验与权衡能力。</li>
      <li><strong>特点</strong>：编码占比下降，决策与沟通占比上升；需要对成本、进度、可维护性做综合取舍。</li>
      <li>按行业划分的额外要求 同一岗位在不同行业，规范与技能侧重差异明显：</li>
      <li><strong>汽车电子</strong>：AUTOSAR（CP/AP）、功能安全 ISO 26262、CAN/LIN/车载以太网、AEC-Q100 器件标准。</li>
      <li><strong>工业控制</strong>：实时性与确定性、EtherCAT/PROFINET/Modbus 等工业总线、IEC 61508 安全完整性等级。</li>
      <li><strong>物联网</strong>：低功耗设计、BLE/LoRa/Wi-Fi/NB-IoT、MQTT、云端对接与安全。</li>
      <li><strong>医疗器械</strong>：IEC 60601、ISO 13485 质量体系、可追溯性与高可靠性。</li>
      <li><strong>消费电子</strong>：成本与供应链、量产良率、快速迭代、用户体验。</li>
      </ul>
      <h3>五、常见误区</h3>
      <ul>
      <li>把「会调库」等同于「会嵌入式」：调通例程只是起点，理解时钟树、中断、内存与时序，才具备独立定位问题的能力。</li>
      <li><strong>只看软件不看硬件</strong>，或反之：跨层问题（如板子不亮、通信错乱）往往需要软硬件协同排查，具备跨层认知的工程师更具竞争力。</li>
      <li><strong>忽视行业规范</strong>：在汽车、医疗等领域，合规与文档与代码同等重要，不能套用消费电子的开发习惯。</li>
      <li>过早追求「大而全」：嵌入式分支众多，先在某一方向建立深度，再横向扩展，通常比一开始就全栈铺开更有效。</li>
      </ul>
      <p>结语 嵌入式岗位并非单一职业，而是一组围绕「计算与物理世界交互」分工协作的角色：从 MCU 固件、Linux 应用与驱动、BSP，到硬件、算法、测试与架构，各司其职又彼此依赖。理解这套分类，有助于更准确地定位自身优势、选择切入方向，也为跨方向协作建立共同语言。对初学者而言，先选定一条主线深入，再逐步补齐相邻层级的认知，是相对稳妥的路径。</p>
    `
  },
  {
    id: "post-20261223-6xgi",
    title: "从点灯到搭系统：嵌入式学习路线与踩坑复盘",
    date: "2026-12-23",
    category: "技术/笔记",
    tags: ["嵌入式","STM32","FreeRTOS","学习路线","LVGL"],
    excerpt: "一条从 C 语言、单片机外设到 RTOS 与图形界面的学习路线，以及那些只有调过板子才懂的坑。",
    content: `
      <p><strong>从点灯到搭系统</strong>：嵌入式学习路线与踩坑复盘 嵌入式最容易被劝退的地方，不是某一段代码有多难，而是知识链条太长：从一行 C 语言，到芯片引脚上的电平，再到一整块跑着 RTOS 和图形界面的板子，中间几乎没有&quot;标准答案&quot;可抄。回看这条路，真正让学习提速的不是刷了多少教程，而是把每个阶段&quot;为什么这么设计&quot;想清楚，并把踩过的坑沉淀成可复用的检查清单。 这篇文章按阶段梳理一条可落地的学习路线，并附上高频踩坑复盘，供后来者对照。 嵌入式学习路线：从点亮一颗 LED 到构建完整的图形化系统</p>
      <figure class="article-figure"><img src="assets/images/posts/img-20261223-mxzjux3644r.jpg" alt="" loading="lazy" decoding="async"></figure>
      <ul>
      <li><strong>先建立全局地图</strong>，再逐个攻克 动手之前，先明确嵌入式工程师到底要处理哪几类问题，避免陷入&quot;学了半天不知道用在哪&quot;的迷茫：</li>
      <li><strong>软件层</strong>：C 语言、数据结构、编译与链接、操作系统（RTOS）</li>
      <li><strong>芯片层</strong>：CPU 架构、时钟树、中断、存储器映射、外设寄存器</li>
      <li><strong>硬件层</strong>：电源、复位、晶振、电平标准、PCB 与信号完整性</li>
      <li><strong>系统工程层</strong>：通信协议、调试手段、内存与功耗管理、固件架构</li>
      </ul>
      <p>这四层是自底向上依赖的。很多人卡在&quot;外设配置不动&quot;，根源往往不在寄存器，而在时钟没开、引脚复用没配对，或者根本没看懂参考手册里的框图。先有地图，再走路，是这条路线里最省时间的一步。 二、阶段一：C 语言与计算机基础 这一阶段的目标不是&quot;会写 C&quot;，而是能准确预判代码在内存和 CPU 上会发生什么。</p>
      <ul>
      <li><strong>指针与内存模型</strong>：地址、字节序、结构体对齐、栈与堆的区别</li>
      <li><strong>位运算</strong>：置位、清零、取反、掩码，这是操作寄存器的基本功</li>
      <li>volatile / const / static：特别是 volatile，用于告诉编译器&quot;这个地址的值可能被硬件改变，别优化掉&quot;</li>
      <li><strong>编译链接过程</strong>：预处理 → 编译 → 汇编 → 链接，理解 .text / .data / .bss 段，才能看懂启动文件和内存占用</li>
      </ul>
      <p><strong>推荐做法</strong>：用 gcc 在 PC 上练算法和内存，同时尽早接触一份芯片的启动文件（startup），把&quot;代码是怎么从 Flash 跑到 main() 的&quot;这件事弄明白。 三、阶段二：单片机外设，从点灯开始 选一块资料丰富、社区活跃的板子（STM32 系列是常见起点），按外设逐个打通： 顺序 外设 关键概念 1.GPIO 推挽 / 开漏、上下拉、复用功能、翻转速度 2.中断与 NVIC 中断向量、优先级分组、中断服务函数要短 3.定时器 定时中断、PWM 输出、输入捕获、编码器模式 4.USART / UART 波特率、帧格式、中断收发、DMA 收发 5.DMA 搬运数据不占 CPU、循环模式、半传输/传输完成中断 6.I2C / SPI 主从模式、时序、片选、速率与总线冲突 7.ADC 采样时间、参考电压、校准、DMA 连续采样 学习方法：不要只调库函数，务必打开参考手册对照寄存器看一遍。HAL 库便于快速出成果，但理解&quot;库背后配置了哪些位&quot;，才会在出问题时有能力定位。 工作台：开发板、示波器、万用表与调试环境 四、阶段三：RTOS 与系统思维 当程序里出现&quot;既要采样、又要通信、还要刷新界面&quot;，裸机的前后台架构就会变得难以维护，RTOS 随之登场。以 FreeRTOS 为例，核心是三件事：</p>
      <ul>
      <li><strong>任务与调度</strong>：任务优先级、时间片、阻塞态/就绪态/挂起态的切换</li>
      <li><strong>同步与互斥</strong>：队列、信号量、互斥量、事件组，用来在任务间安全传递数据</li>
      <li><strong>资源与内存</strong>：临界区、优先级反转、堆管理方案（heap_1 ~ heap_5）</li>
      </ul>
      <p><strong>最容易忽略的一点</strong>：RTOS 不会让代码自动变安全。共享资源不加保护、在中断里调用阻塞 API、任务栈给得太小，都是比裸机更隐蔽的故障来源。学会用 uxTaskGetStackHighWaterMark() 检查栈余量，比事后查 HardFault 高效得多。</p>
      <figure class="article-figure"><img src="assets/images/posts/img-20261223-mxzjw9vv5md.jpg" alt="" loading="lazy" decoding="async"></figure>
      <ul>
      <li><strong>阶段四</strong>：显示、存储与复杂系统 当项目需要界面和更大内存，会自然接触到更高阶的主题：</li>
      <li><strong>显示接口</strong>：RGB / LTDC 并行屏、SPI / I8080 屏，理解 HSYNC / VSYNC / DE / PCLK 等时序参数</li>
      <li><strong>外部存储</strong>：SDRAM 作显存与内存扩展、QSPI Flash 存资源与代码（XIP）</li>
      <li><strong>图形框架</strong>：LVGL 的控件、事件、对象树与渲染缓冲机制；用 GUI Guider 等工具快速搭界面，再回读生成代码理解原理</li>
      <li><strong>内存规划</strong>：片内 RAM 与 SDRAM 的分区、帧缓冲放哪里、DMA 能否访问该区域</li>
      </ul>
      <p>这一阶段的标志性能力，是能把&quot;屏幕不亮 / 花屏 / 撕裂&quot;这类现象，拆成&quot;时序参数、引脚复用、显存地址、刷新同步&quot;几个可验证的假设，逐一排除。 六、阶段五：协议、硬件与工程化 真正做项目，代码只是其中一环。 通信协议要&quot;定案&quot;：串口/字节流类协议，必须把帧头、长度字段（DL 到底算哪几部分）、校验和范围、字节序（高字节先传还是低字节先传）、超时与重传全部写死成文档，收发双方逐条对齐。绝大多数&quot;偶发解析错乱&quot;，都是隐性约定没对齐，而非代码bug。 读懂硬件：能看原理图查清屏幕上电时序、复位脚、背光与 SPI 引脚；用万用表量电源、示波器看纹波与时序；必要时自己用 EDA 工具画简单的转接板。</p>
      <figure class="article-figure"><img src="assets/images/posts/img-20261223-mxzjwsuv6l8.jpg" alt="" loading="lazy" decoding="async"></figure>
      <p><strong>示波器调试</strong>：PWM 波形与 MCU 引脚信号 工程习惯：版本管理（Git）、模块化目录、清晰的命名、可复现的构建脚本、关键参数集中配置。这些不显眼，却决定了项目规模上来之后会不会失控。 七、踩坑复盘：那些只有调过板子才懂的事</p>
      <ul>
      <li><strong>时钟没开</strong>，外设全&quot;哑&quot;：配置任何外设前，先确认对应总线时钟与 GPIO 时钟已使能。</li>
      <li><strong>引脚复用冲突</strong>：一个引脚往往对应多个功能，下载调试口（SWD）被误占用会导致&quot;烧不进去&quot;。</li>
      <li>volatile 漏加，中断里读到的永远是旧值：凡是被中断或 DMA 修改的变量都要加。</li>
      <li><strong>中断服务函数太长</strong>：在 ISR 里做耗时操作会拖垮实时性，正确做法是置标志、放队列，交给任务处理。</li>
      <li>栈溢出引发玄学 HardFault：进 RTOS 后尤其常见，先查栈高水位，再查数组越界。</li>
      <li>DMA 与缓存一致性：在带 Cache 的芯片（如 Cortex-M7）上，DMA 搬运前后需做 Cache 清理/无效化，否则读到旧数据。</li>
      <li><strong>电源与复位先于代码</strong>：板子不亮时，先量电压、看晶振起振、查复位电平，再怀疑程序。</li>
      <li><strong>字节序与校验范围</strong>：协议对不上时，用逻辑分析仪抓实际波形逐字节比对，比盯着代码猜更快。</li>
      </ul>
      <h3>八、资源与工具清单</h3>
      <ul>
      <li><strong>文档</strong>：芯片参考手册（Reference Manual）与数据手册（Datasheet）永远是第一手资料，优先于任何二手教程</li>
      <li><strong>调试工具</strong>：示波器、逻辑分析仪、万用表、串口助手，是定位问题的&quot;眼睛&quot;</li>
      <li><strong>社区</strong>：芯片厂商官方例程与社区、开源项目源码，适合在打通基础后对照学习</li>
      <li><strong>方法</strong>：每完成一个外设，写一份简短笔记记录寄存器配置与踩坑点；每解决一个 bug，补进上面的检查清单</li>
      </ul>
      <p>结语 嵌入式的学习没有捷径，但可以少走弯路：先建全局地图，再按外设逐个打通，用 RTOS 组织复杂度，用调试工具代替猜测，把每一次踩坑沉淀成清单。从点亮第一颗 LED 到独立搭起一套稳定运行的系统，中间隔的不是天赋，而是一次次&quot;现象 → 假设 → 验证&quot;的刻意练习。 把这篇复盘写下来，既是给自己的阶段总结，也希望能帮到正走在路上的人。</p>
    `
  }
];

const NOTES = [
];

const TAGS = ["高智 阳光","嵌入式","STM32","FreeRTOS","学习路线","LVGL","职业规划","岗位分类","嵌入式Linux","单片机","BSP"];

const CONCERTS = [
  { date: "2024-06-01", city: "长沙", venue: "长沙贺龙体育中心体育场", title: "周杰伦 嘉年华世界巡回演唱会", note: "待填" },
  { date: "2025-05-10", city: "长沙", venue: "长沙贺龙体育中心体育场", title: "李荣浩 黑马世界巡回演唱会", note: "西楼5区 5排42号" },
  { date: "2025-05-25", city: "衡阳", venue: "衡阳市体育中心体育场", title: "G.E.M.邓紫棋 I AM GLORIA 世界巡回演唱会2.0", note: "待填" },
  { date: "2025-06-22", city: "长沙", venue: "长沙贺龙体育中心体育场", title: "陶喆 Soul Power II 世界巡回演唱会", note: "西楼5区 15排4号" },
  { date: "2026-01-03", city: "广州", venue: "广东省奥林匹克体育中心体育场", title: "G.E.M.邓紫棋 I AM GLORIA 世界巡回演唱会2.0", note: "五层P5 15排12号" },
  { date: "2026-06-27", city: "广州", venue: "广州大学城体育中心体育场", title: "林宥嘉 超级管家世界巡回演唱会", note: "二层22区 23排5号" },
  { date: "2026-07-26", city: "广州", venue: "CH8蛙厂演艺中心", title: "袁一琦《ZESTY》EP首唱会", note: "观众席A区 28排13号" },
  { date: "2026-08-08", city: "广州", venue: "广东省奥林匹克体育中心体育场", title: "蔡依林 PLEASURE 世界巡回演唱会 2026最终场", note: "五层G5 5排36号" },
  { date: "2026-10-10", city: "广州", venue: "广州体育馆1号馆", title: "周柏豪 The Blooming Chapter 绽放之章 粉丝见面演唱会", note: "E区 看台 10排36座" },
  { date: "2026-10-17", city: "广州", venue: "宝能广州国际体育演艺中心", title: "陈粒「一粒」十周年巡回演唱会", note: "202区 三层 14排6号" },
  { date: "2026-11-08", city: "广州", venue: "广东省奥林匹克体育中心体育场", title: "王力宏 最好的地方II 世界巡回演唱会", note: "Q4区 五层 15排16号" },
  { date: "2026-12-06", city: "广州", venue: "广东省奥林匹克体育中心体育场", title: "孙燕姿《就在日落以后》巡回演唱会", note: "二层F2 11排50号" },
  { date: "2026-12-26", city: "广州", venue: "广东省奥林匹克体育中心体育场", title: "张韶涵 [玩家]世界巡回演唱会", note: "看台8区 45排53座" },
];

const TRAVELS = [
  { date: "2018-08-02", city: "双月湾", spot: "广东双月湾", note: "" },
  { date: "2021-08-23~2026-09-12", city: "长沙", spot: "上学", note: "" },
  { date: "2023-02-05~2023-02-10", city: "昆明", spot: "云南行", note: "" },
  { date: "2023-02-05~2023-02-10", city: "大理", spot: "云南行", note: "" },
  { date: "2023-02-05~2023-02-10", city: "丽江", spot: "云南行", note: "" },
  { date: "2024-01-17~2024-01-24", city: "重庆", spot: "重庆成都行", note: "" },
  { date: "2024-01-17~2024-01-24", city: "成都", spot: "重庆成都行", note: "" },
  { date: "2024-03-30~2024-04-02", city: "北京", spot: "长城", note: "" },
  { date: "2024-08-19~2024-08-21", city: "中国澳门", spot: "", note: "" },
  { date: "2024-10-01~2024-10-07", city: "南昌", spot: "", note: "" },
  { date: "2025-03-04~2025-03-04", city: "衡阳", spot: "", note: "" },
  { date: "2025-05-01~2025-05-04", city: "重庆", spot: "", note: "" },
  { date: "2026-09-25~2026-09-27", city: "深圳", spot: "", note: "" },
  { date: "2025-10-02~2025-10-05", city: "中国香港", spot: "", note: "" },
  { date: "2026-05-01~2026-05-05", city: "九江", spot: "江西九江", note: "" },
  { date: "", city: "至今", spot: "广州", note: "广东广州" },
];
