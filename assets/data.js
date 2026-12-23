const SITE = {
  "name": "FFJay",
  "owner": "晚风",
  "role": "在读 · infp",
  "since": "2026-09-15",
  "description": "嵌入式工程师vlog、观影笔记、生活碎片和随手写的随笔",
  "avatar": "assets/images/avatar.png?v=mxzhes81",
  "likes": "王俊凯",
  "contact": "2962639696@qq.com",
  "intro": "喜欢周杰伦、喜欢看演唱会、精神洁癖强"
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
    id: "post-20261223-6xgi",
    title: "从点灯到搭系统：嵌入式学习路线与踩坑复盘",
    date: "2026-12-23",
    category: "技术/笔记",
    tags: ["嵌入式","STM32","FreeRTOS","学习路线","LVGL"],
    excerpt: "一条从 C 语言、单片机外设到 RTOS 与图形界面的学习路线，以及那些只有调过板子才懂的坑。",
    content: `
      <p>从点灯到搭系统：嵌入式学习路线与踩坑复盘 嵌入式最容易被劝退的地方，不是某一段代码有多难，而是知识链条太长：从一行 C 语言，到芯片引脚上的电平，再到一整块跑着 RTOS 和图形界面的板子，中间几乎没有&quot;标准答案&quot;可抄。回看这条路，真正让学习提速的不是刷了多少教程，而是把每个阶段&quot;为什么这么设计&quot;想清楚，并把踩过的坑沉淀成可复用的检查清单。 这篇文章按阶段梳理一条可落地的学习路线，并附上高频踩坑复盘，供后来者对照。 嵌入式学习路线：从点亮一颗 LED 到构建完整的图形化系统</p>
      <figure class="article-figure"><img src="assets/images/posts/img-20261223-mxzjux3644r.jpg" alt="" loading="lazy" decoding="async"></figure>
      <p>一、先建立全局地图，再逐个攻克 动手之前，先明确嵌入式工程师到底要处理哪几类问题，避免陷入&quot;学了半天不知道用在哪&quot;的迷茫：</p>
      <ul>
      <li>软件层：C 语言、数据结构、编译与链接、操作系统（RTOS）</li>
      <li>芯片层：CPU 架构、时钟树、中断、存储器映射、外设寄存器</li>
      <li>硬件层：电源、复位、晶振、电平标准、PCB 与信号完整性</li>
      <li>系统工程层：通信协议、调试手段、内存与功耗管理、固件架构</li>
      </ul>
      <p>这四层是自底向上依赖的。很多人卡在&quot;外设配置不动&quot;，根源往往不在寄存器，而在时钟没开、引脚复用没配对，或者根本没看懂参考手册里的框图。先有地图，再走路，是这条路线里最省时间的一步。 二、阶段一：C 语言与计算机基础 这一阶段的目标不是&quot;会写 C&quot;，而是能准确预判代码在内存和 CPU 上会发生什么。</p>
      <ul>
      <li>指针与内存模型：地址、字节序、结构体对齐、栈与堆的区别</li>
      <li>位运算：置位、清零、取反、掩码，这是操作寄存器的基本功</li>
      <li>volatile / const / static：特别是 volatile，用于告诉编译器&quot;这个地址的值可能被硬件改变，别优化掉&quot;</li>
      <li>编译链接过程：预处理 → 编译 → 汇编 → 链接，理解 .text / .data / .bss 段，才能看懂启动文件和内存占用</li>
      </ul>
      <p>推荐做法：用 gcc 在 PC 上练算法和内存，同时尽早接触一份芯片的启动文件（startup），把&quot;代码是怎么从 Flash 跑到 main() 的&quot;这件事弄明白。 三、阶段二：单片机外设，从点灯开始 选一块资料丰富、社区活跃的板子（STM32 系列是常见起点），按外设逐个打通： 顺序 外设 关键概念 1.GPIO 推挽 / 开漏、上下拉、复用功能、翻转速度 2.中断与 NVIC 中断向量、优先级分组、中断服务函数要短 3.定时器 定时中断、PWM 输出、输入捕获、编码器模式 4.USART / UART 波特率、帧格式、中断收发、DMA 收发 5.DMA 搬运数据不占 CPU、循环模式、半传输/传输完成中断 6.I2C / SPI 主从模式、时序、片选、速率与总线冲突 7.ADC 采样时间、参考电压、校准、DMA 连续采样 学习方法：不要只调库函数，务必打开参考手册对照寄存器看一遍。HAL 库便于快速出成果，但理解&quot;库背后配置了哪些位&quot;，才会在出问题时有能力定位。 工作台：开发板、示波器、万用表与调试环境 四、阶段三：RTOS 与系统思维 当程序里出现&quot;既要采样、又要通信、还要刷新界面&quot;，裸机的前后台架构就会变得难以维护，RTOS 随之登场。以 FreeRTOS 为例，核心是三件事：</p>
      <ul>
      <li>任务与调度：任务优先级、时间片、阻塞态/就绪态/挂起态的切换</li>
      <li>同步与互斥：队列、信号量、互斥量、事件组，用来在任务间安全传递数据</li>
      <li>资源与内存：临界区、优先级反转、堆管理方案（heap_1 ~ heap_5）</li>
      </ul>
      <p>最容易忽略的一点：RTOS 不会让代码自动变安全。共享资源不加保护、在中断里调用阻塞 API、任务栈给得太小，都是比裸机更隐蔽的故障来源。学会用 uxTaskGetStackHighWaterMark() 检查栈余量，比事后查 HardFault 高效得多。</p>
      <figure class="article-figure"><img src="assets/images/posts/img-20261223-mxzjw9vv5md.jpg" alt="" loading="lazy" decoding="async"></figure>
      <p>五、阶段四：显示、存储与复杂系统 当项目需要界面和更大内存，会自然接触到更高阶的主题：</p>
      <ul>
      <li>显示接口：RGB / LTDC 并行屏、SPI / I8080 屏，理解 HSYNC / VSYNC / DE / PCLK 等时序参数</li>
      <li>外部存储：SDRAM 作显存与内存扩展、QSPI Flash 存资源与代码（XIP）</li>
      <li>图形框架：LVGL 的控件、事件、对象树与渲染缓冲机制；用 GUI Guider 等工具快速搭界面，再回读生成代码理解原理</li>
      <li>内存规划：片内 RAM 与 SDRAM 的分区、帧缓冲放哪里、DMA 能否访问该区域</li>
      </ul>
      <p>这一阶段的标志性能力，是能把&quot;屏幕不亮 / 花屏 / 撕裂&quot;这类现象，拆成&quot;时序参数、引脚复用、显存地址、刷新同步&quot;几个可验证的假设，逐一排除。 六、阶段五：协议、硬件与工程化 真正做项目，代码只是其中一环。 通信协议要&quot;定案&quot;：串口/字节流类协议，必须把帧头、长度字段（DL 到底算哪几部分）、校验和范围、字节序（高字节先传还是低字节先传）、超时与重传全部写死成文档，收发双方逐条对齐。绝大多数&quot;偶发解析错乱&quot;，都是隐性约定没对齐，而非代码bug。 读懂硬件：能看原理图查清屏幕上电时序、复位脚、背光与 SPI 引脚；用万用表量电源、示波器看纹波与时序；必要时自己用 EDA 工具画简单的转接板。</p>
      <figure class="article-figure"><img src="assets/images/posts/img-20261223-mxzjwsuv6l8.jpg" alt="" loading="lazy" decoding="async"></figure>
      <p>示波器调试：PWM 波形与 MCU 引脚信号 工程习惯：版本管理（Git）、模块化目录、清晰的命名、可复现的构建脚本、关键参数集中配置。这些不显眼，却决定了项目规模上来之后会不会失控。 七、踩坑复盘：那些只有调过板子才懂的事</p>
      <ul>
      <li>时钟没开，外设全&quot;哑&quot;：配置任何外设前，先确认对应总线时钟与 GPIO 时钟已使能。</li>
      <li>引脚复用冲突：一个引脚往往对应多个功能，下载调试口（SWD）被误占用会导致&quot;烧不进去&quot;。</li>
      <li>volatile 漏加，中断里读到的永远是旧值：凡是被中断或 DMA 修改的变量都要加。</li>
      <li>中断服务函数太长：在 ISR 里做耗时操作会拖垮实时性，正确做法是置标志、放队列，交给任务处理。</li>
      <li>栈溢出引发玄学 HardFault：进 RTOS 后尤其常见，先查栈高水位，再查数组越界。</li>
      <li>DMA 与缓存一致性：在带 Cache 的芯片（如 Cortex-M7）上，DMA 搬运前后需做 Cache 清理/无效化，否则读到旧数据。</li>
      <li>电源与复位先于代码：板子不亮时，先量电压、看晶振起振、查复位电平，再怀疑程序。</li>
      <li>字节序与校验范围：协议对不上时，用逻辑分析仪抓实际波形逐字节比对，比盯着代码猜更快。</li>
      </ul>
      <p>八、资源与工具清单</p>
      <ul>
      <li>文档：芯片参考手册（Reference Manual）与数据手册（Datasheet）永远是第一手资料，优先于任何二手教程</li>
      <li>调试工具：示波器、逻辑分析仪、万用表、串口助手，是定位问题的&quot;眼睛&quot;</li>
      <li>社区：芯片厂商官方例程与社区、开源项目源码，适合在打通基础后对照学习</li>
      <li>方法：每完成一个外设，写一份简短笔记记录寄存器配置与踩坑点；每解决一个 bug，补进上面的检查清单</li>
      </ul>
      <p>结语 嵌入式的学习没有捷径，但可以少走弯路：先建全局地图，再按外设逐个打通，用 RTOS 组织复杂度，用调试工具代替猜测，把每一次踩坑沉淀成清单。从点亮第一颗 LED 到独立搭起一套稳定运行的系统，中间隔的不是天赋，而是一次次&quot;现象 → 假设 → 验证&quot;的刻意练习。 把这篇复盘写下来，既是给自己的阶段总结，也希望能帮到正走在路上的人。</p>
    `
  }
];

const NOTES = [
];

const TAGS = ["高智 阳光","嵌入式","STM32","FreeRTOS","学习路线","LVGL"];
