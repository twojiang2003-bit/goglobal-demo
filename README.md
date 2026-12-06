# GoGlobal · 美国营销模拟

Cloudflare Pages 提供网站，Python 主机运行 30 天模拟。云版用 PostgreSQL 保存进度，本机用 SQLite。匿名玩家通过浏览器会话保持进度。排行榜只显示已完成对局的匿名代号、模拟利润、订单和投放花费。

## Cloudflare Pages

从 GitHub 选择本仓库和 `main`。构建命令 `python3 release.py pages`，输出目录 `public`。页面站点默认跟随 `main` 的推送自动更新。在 Production 环境设置 `GAME_API_ORIGIN` 为 Python 主机的 HTTPS 地址。自管主机另需设置两端共用的 `GAME_ORIGIN_SECRET`。构建器生成同源 `/v1/training/*` 转发。

## Python 云主机

Render 可从 `main` 导入 `render.yaml`。该 Blueprint 部署免费的 Docker Web 服务、自动更新和 30 天后到期的免费 PostgreSQL，并生成匿名会话签名密钥。生成的 `onrender.com` 地址可以直接打开。启用独立的 Cloudflare 前端时，再在 Render 设置 `GOGLOBAL_PUBLIC_ORIGIN` 为 Pages 地址。免费服务空闲会休眠，首次访问可能需要约一分钟。免费数据库到期后试玩停止，Render 会在宽限期后删除其中的数据。保持 Hobby 工作区、Free 实例且不添加支付方式即可避免超额用量收费。

自管 Linux 部署时，将本仓库检出到带持久磁盘的云主机，配置有权限读取该私有仓库的部署凭据。配置 `.env`，文件权限设为 `0600`。

- `GOGLOBAL_PUBLIC_ORIGIN` 为 Pages 的 HTTPS 网站地址，不带末尾斜杠。
- `GOGLOBAL_ORIGIN_HOST` 为 Python 源站 HTTPS 地址的主机名。
- `GOGLOBAL_ORIGIN_SECRET` 为同一个至少 32 字符的随机密钥。
- `DEEPSEEK_API_KEY` 是可选的服务端设置。省略时保留完整模拟，使用引擎对照生成复盘。

运行 `docker compose up -d --build`，为 Cloudflare Tunnel 添加源站主机名，指向该云主机的 `http://127.0.0.1:8420`。SQLite 写入 Compose 持久卷 `state`。本机验证可访问 `/healthz`。正式网站发布后，验证两台无登录浏览器能独立开局、推进、保存和刷新，并可在榜单看到匿名成绩。

只改网页时，Pages 自动更新即可。要让 Python 也跟随 `main`，可在云主机用系统定时任务执行 `git pull --ff-only && docker compose up -d --build`。先运行 `git fetch` 比较当前 SHA 与 `origin/main`，仅在 SHA 变化时更新。把 Git 读取凭据和 `.env` 留在主机。
