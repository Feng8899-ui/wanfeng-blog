# 晚风小站 · Personal Blog

一个纯静态的个人博客：深蓝近黑底 + 米白圆角卡片，首页三栏（个人名片 / 文章列表 / 日历与统计），支持归档、随笔、关于、站内搜索（`Ctrl K`）、昼夜主题切换与移动端适配。

零框架、零构建、零依赖，全部是静态文件，可直接托管在 GitHub Pages / Cloudflare Pages / Vercel 等任意静态空间。

## 目录结构

```
my-blog/
├── index.html          页面骨架、导航、搜索弹窗
├── assets/
│   ├── styles.css      昼夜双主题、三栏布局、响应式
│   ├── data.js         ★ 所有内容都在这里（站点信息、文章、随笔、标签、播放器）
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
| 站点信息 | `SITE` 对象 | 站名、署名、状态、建站时间 |
| 播放器 | `TRACK` 对象 | 填 `src` 指向 `assets/music/xxx.mp3` 即可播放 |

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
