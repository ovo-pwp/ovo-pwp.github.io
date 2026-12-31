# 小白的作品集

[访问作品集](https://0012.cc.cd/) · [GitHub 主页](https://github.com/ovo-pwp) · [检查状态](https://github.com/ovo-pwp/ovo-pwp.github.io/actions/workflows/verify.yml)

[![作品集首页预览](assets/preview.jpg)](https://0012.cc.cd/)

## 浏览作品

按[应用与工具](https://0012.cc.cd/?tag=app#projects)、[数据分析](https://0012.cc.cd/?tag=analysis#projects)或[交互看板](https://0012.cc.cd/?tag=visual#projects)筛选，刷新后保留分类。项目详情里可复制直达链接、查看原图和源码。支持键盘导航、深浅色切换和减少动画。

- [应收回款看板](https://0012.cc.cd/#project-cloud-dashboard) · [项目仓库](https://github.com/ovo-pwp/cloud-dashboard)
- [ACP Room](https://0012.cc.cd/#project-acp-room) · [项目仓库](https://github.com/ovo-pwp/acp-room)
- [心屿 · MindHarbor](https://0012.cc.cd/#project-mindharbor) · [项目仓库](https://github.com/ovo-pwp/mindharbor)
- [电商订单量预测](https://0012.cc.cd/#project-sales-forecasting) · [项目仓库](https://github.com/ovo-pwp/sales-forecasting)
- [电商客户价值分层](https://0012.cc.cd/#project-ecommerce-analytics) · [项目仓库](https://github.com/ovo-pwp/ecommerce-analytics)
- [共享单车骑行分析](https://0012.cc.cd/#project-bike-share-analysis) · [项目仓库](https://github.com/ovo-pwp/bike-share-analysis)
- [双校区校园看板](https://0012.cc.cd/#project-campus-dashboard) · [项目仓库](https://github.com/ovo-pwp/campus-dashboard)

[应收看板演示](demos/receivables.html)仅使用虚构客户和单据，不连接 WPS 或业务数据库。[ACP Room 演示](demos/acp-room.html)使用预设脚本，不接入真实代理或本机工具。两页都是独立的静态示例，可返回原来的分类和项目卡片。上翻对话或切到后台时，ACP Room 会自动暂停回放。

[心屿的手机截图](https://0012.cc.cd/#project-mindharbor)来自[演示库](https://github.com/ovo-pwp/mindharbor/tree/main/docs/screenshots)。展开“手机界面预览”即可免登录查看，即使在线服务暂时离线也能看。

## 本地预览

这是一个无需编译的静态站点。下载后用浏览器打开 `index.html`，或从仓库根目录启动本地服务。

```bash
python -m http.server 8000 --bind 127.0.0.1
```

浏览 [本地页面](http://127.0.0.1:8000/)。运行 `python -m unittest discover -s tests` 检查详情入口、资源和页面链接，运行 `node --check app.js` 检查脚本语法，运行 `node --test tests/acp-playback.test.cjs` 检查回放暂停与恢复。

## 如何更新

- [index.html](index.html) 包含介绍、项目卡片和详情模板，卡片的 `data-slug` 对应详情链接后缀。
- [style.css](style.css) 定义主题色、版式及响应式规则，[app.js](app.js) 控制主题偏好、筛选和弹窗。
- [assets](assets/) 存放原创书桌插画、项目封面和演示截图。四个数据项目使用模拟或估算数据，心屿截图来自隔离演示环境。
- 不依赖第三方统计或字体服务，仅将主题偏好保存在当前浏览器。

[0012.cc.cd](https://0012.cc.cd/) 由 Cloudflare Pages 从主分支自动部署。[GitHub Pages](https://ovo-pwp.github.io/) 保留为备用入口。四个数据看板和心屿继续使用各自的地址。
