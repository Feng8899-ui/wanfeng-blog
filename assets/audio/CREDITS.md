# 站内音频来源与授权

`assets/audio/` 里的 MP3 全部来自 [incompetech.com](https://incompetech.com/)（Kevin MacLeod），
按 **Creative Commons Attribution 4.0（CC BY 4.0）** 授权：可免费使用、复制、分发与改编（含商用），
条件是**保留署名、注明授权并附上链接**。页面里这条署名显示在首页播放器卡片底部。

| 文件 | 曲目 | 作者 | 时长 | 授权 |
| --- | --- | --- | --- | --- |
| `dreamy-flashback.mp3` | Dreamy Flashback | Kevin MacLeod | 2:07 | CC BY 4.0 |
| `evening-fall-harp.mp3` | Evening Fall - Harp | Kevin MacLeod | 2:25 | CC BY 4.0 |
| `floating-cities.mp3` | Floating Cities | Kevin MacLeod | 3:04 | CC BY 4.0 |
| `meditation-impromptu-01.mp3` | Meditation Impromptu 01 | Kevin MacLeod | 3:33 | CC BY 4.0 |

标准署名文本（需一并保留）：

> "Dreamy Flashback", "Evening Fall - Harp", "Floating Cities", "Meditation Impromptu 01"
> Kevin MacLeod (incompetech.com)
> Licensed under Creative Commons: By Attribution 4.0 License
> http://creativecommons.org/licenses/by/4.0/

## 替换成别的曲子时

- 换成其他作者的作品：把上面那份署名改掉，并在播放器卡片底部（`assets/app.js` 里那段
  `player-credit`）同步更新，或换成 CC0 / 公有领域素材后直接删掉署名行。
- 只换文件不换来源：直接覆盖同名文件即可，曲名和时长照旧可用。
- 不要把未获授权的商业录音（流媒体下载、歌手专辑等）放进本目录：仓库是公开的，
  `assets/audio/*.mp3` 直接拿到 URL 就能下载，访问口令只加密 `assets/data.js` 里的文字内容，不保护音频。
