# 晚风小站 · Personal Blog

一个纯静态的个人博客：深蓝近黑底 + 米白圆角卡片，首页三栏（个人名片 / 文章列表 / 日历与统计），支持归档、随笔、关于、站内搜索（`Ctrl K`）、昼夜主题切换与移动端适配。

零框架、零构建、零依赖，全部是静态文件，可直接托管在 GitHub Pages / Cloudflare Pages / Vercel 等任意静态空间。

## 目录结构

```
my-blog/
├── index.html          页面骨架、导航、搜索弹窗
├── assets/
│   ├── styles.css      昼夜双主题、三栏布局、响应式、后台样式
│   ├── data.js         ★ 所有内容都在这里（站点信息、文章、随笔、标签、歌单）
│   ├── admin.js        ★ 写作后台（#/admin）：表单写作、预览、通过 GitHub API 提交
│   └── app.js          路由、搜索、日历、主题切换
├── .nojekyll           告诉 GitHub Pages 不要走 Jekyll 处理
└── README.md
```

## 本地预览

直接双击 `index.html` 即可，或在该目录执行：

```bash
python -m http.server 8910
# 打开 http://127.0.0.1:8910/
```

## 怎么写文章 / 删除文章

打开 `assets/data.js`，改完保存刷新页面就生效：

| 内容 | 位置 | 说明 |
|---|---|---|
| 文章 | `POSTS` 数组 | 在数组**最前面**加一个 `{ ... }` 就是新增；删掉整段就是删除 |
| 随笔 | `NOTES` 数组 | 只有 `date` 和 `text` 两个字段 |
| 标签 | `TAGS` 数组 | 增删标签名 |
| 站点信息 | `SITE` 对象 | `name` 站名、`owner` 署名、`role` 状态、`since` 建站时间、`description` 简介、`avatar` 头像图片路径（留空显示署名末字）、`intro` 关于页自我介绍（空行分段）、`likes` 喜欢、`contact` 联系 |
| 歌单 | `PLAYLIST` 数组 | 每项 `{ title, artist, total }`，第一首为首页播放器默认显示，上一首 / 下一首按列表循环；某首歌加 `src: "assets/music/xxx.mp3"` 即可播放 |
| 当前曲目 | `TRACK` 对象 | 最近一次保存的默认曲目（一般由后台自动同步为歌单第一首） |

> 首页的「技术栈」不用手动维护：`assets/app.js` 里内置了一份技术词表（STM32、C/C++、Python、Vue、Git、Linux、LVGL、FreeRTOS 等），每次渲染时自动扫描 `POSTS` 的标题 / 标签 / 摘要 / 正文和 `NOTES` 的随笔内容，按出现次数和权重取前 8 个生成图标；没有任何技术关键词命中时显示引导文案。`SKILLS` 数组仅为兼容旧缓存保留，已不再参与展示。点技术栈里的任意一项会直接站内搜索该关键词（搜索范围含正文）。

一篇文章的字段：

```js
{
  id: "my-first-post",            // 唯一标识，用于链接 #/post/xxx
  title: "标题",
  date: "2026-12-22",
  category: "随笔",
  tags: ["生活"],
  excerpt: "列表页显示的一句话摘要",
  content: `<p>正文段落</p>
            <h3>小标题</h3>
            <ul><li>列表项</li></ul>`
}
```

`content` 里直接写 HTML，外层用反引号包住。

### 正文 / 随笔里放图片

在写作后台的文章正文或随笔输入框里，点「＋ 插入图片」选图，或者直接把截图粘贴到输入框、把图片文件拖进去。图片会先在浏览器里压缩（最长边 1600px；截图尽量保留 png，大图转 jpg），再上传到仓库的 `assets/images/posts/`，并在光标处插入一行：

```
![](assets/images/posts/img-20261223-xxxx.jpg)
![夜景](assets/images/posts/img-20261223-xxxx.jpg)
```

- 独立一行的 `![图注](地址)` 会渲染成一张图片；方括号里写了文字就会显示为图片下方的图注，留空则不显示图注。
- 段落中间也可以写 `![](地址)`，会作为行内小图显示；`地址` 支持仓库里的相对路径（`assets/...`）或外部 `https://` 链接（外部链接不会上传，只引用）。
- 随笔里同样支持：图片可以单独占一行，也可以和文字混排。
- 上传图片使用同一个 GitHub 令牌（Contents 读写权限），不需要额外配置；单张建议不超过 10MB，GIF 不超过 6MB。

## 写作后台（推荐）

站点自带一个纯前端的写作后台：打开 `https://<你的用户名>.github.io/wanfeng-blog/#/admin`（或点页脚右下角的「写作后台」）。

- **登录**：粘贴一个只授权本仓库的 GitHub Fine-grained token（Repository access 选 `wanfeng-blog`，Permissions → Contents 设为 **Read and write**）。令牌只保存在当前浏览器的 localStorage（键名 `wx-gh-token`），不会上传到别处。
- **能做什么**：文章的新建 / 编辑 / 删除、随笔的新增 / 删除；**「设置」标签页**：改站点名、署名、状态、建站时间、简介、关于页自我介绍 / 喜欢 / 联系、标签列表、首页歌单（一行一首：`歌名 - 歌手 - 时长`），并上传头像（浏览器里裁成 256×256 正方形并压缩，提交到 `assets/images/avatar.png`，`SITE.avatar` 自动写入带版本参数的路径）；正文用纯文本写（空行分段、`## ` 小标题、`- ` 列表项、`**加粗**`、`![图注](图片地址)` 插图），可点「插入图片」/ 粘贴截图 / 拖入图片（自动压缩后上传到 `assets/images/posts/`）并「预览效果」；保存后通过 GitHub API 提交 `assets/data.js`，约 1 分钟后线上生效。
- **原理**：`assets/admin.js` 读取 `assets/data.js` → 解析成数据 → 表单编辑 → 重新生成文件内容（含 `PLAYLIST` 歌单）→ 调用 GitHub Contents API 提交。仓库地址在 `admin.js` 顶部的 `CFG` 里（`owner / repo / branch / path`）。
- **安全**：没有令牌的人打开 `#/admin` 只能看到一个连接页，改不了任何东西；访客始终只读。令牌建议设置过期时间，丢了随时在 GitHub 撤销。
- **换设备**：令牌不会同步，换电脑或清浏览器数据后重新粘贴一次即可。

## 发布到 GitHub Pages

1. 在 GitHub 新建一个仓库，例如 `wanfeng-blog`（公开仓库）。
2. 把本目录的全部文件推上去（`index.html` 要在仓库根目录）。
3. 仓库 → **Settings** → **Pages** → Source 选 **Deploy from a branch** → Branch 选 `main` / `(root)` → Save。
4. 等 1–2 分钟，访问 `https://<你的用户名>.github.io/wanfeng-blog/`。

如果仓库名直接叫 `<你的用户名>.github.io`，访问地址就是 `https://<你的用户名>.github.io/`。

## 线上修改内容

GitHub Pages 是纯静态托管，没有后台。改文章有两种方式：

- 在 GitHub 网页上打开 `assets/data.js` → 右上角铅笔图标 → 编辑 → Commit changes，约 1 分钟后线上生效；
- 或者本地改完再 `git push`。
