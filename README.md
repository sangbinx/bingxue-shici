# bingxue-shici

#### 介绍
诗词

#### 软件架构
软件架构说明


#### 安装教程

1.  xxxx
2.  xxxx
3.  xxxx

#### 使用说明

1.  xxxx
2.  xxxx
3.  xxxx

#### 参与贡献

1.  Fork 本仓库
2.  新建 Feat_xxx 分支
3.  提交代码
4.  新建 Pull Request


#### 特技

1.  使用 Readme\_XXX.md 来支持不同的语言，例如 Readme\_en.md, Readme\_zh.md
2.  Gitee 官方博客 [blog.gitee.com](https://blog.gitee.com)
3.  你可以 [https://gitee.com/explore](https://gitee.com/explore) 这个地址来了解 Gitee 上的优秀开源项目
4.  [GVP](https://gitee.com/gvp) 全称是 Gitee 最有价值开源项目，是综合评定出的优秀开源项目
5.  Gitee 官方提供的使用手册 [https://gitee.com/help](https://gitee.com/help)
6.  Gitee 封面人物是一档用来展示 Gitee 会员风采的栏目 [https://gitee.com/gitee-stars/](https://gitee.com/gitee-stars/)


---

## 2026-12-31 前期准备（旧首页，正式切换前）
- 隐藏原首页快捷方式安装提示：`index.html` head 加 `#bx-oldpage-hide-install` 样式，`#installTip,#browserTip{display:none!important}`（保留原 JS 逻辑），并保证编辑按钮 `.button-group .edit-btn` 可见。
- 访客留言/单诗留言切换新「诗词交流区」：新增 `assets/oldpage-talk.js`（talk.js 拷贝）与 `assets/oldpage-talk.css`；删除 Twikoo 脚本与旧 `#guestbookModal`，改为 `#talkModal`+`#toast`；`openGuestbook`/`closeGuestbook`/`togglePoemComment` 改调 `window.BXTalk`；`loadPoemComment` 保留空兼容函数。
- 编辑切新系统：`POEM_EDIT_TOKEN_KEY` 改 `bx_poem_edit_token_v1`；编辑弹窗增加「修改口令」按钮和面板（8–64 位、两次一致，POST /change-password），成功后更新本地口令。
- 保留：页脚访客统计（visitor.bingxue2026.com GET/POST）不变。
- 测试脚本 视频制作/_cache/_test_prep_old_20261231.mjs、_test_prep_online_20261231.mjs 均通过；生产 bingxue2026.com 已部署：编辑按钮可见、安装提示隐藏、talkModal 打开（生产库空）、单诗留言带上下文、编辑口令弹窗正常。
- 提交 bdf16fe（master，已 push）；feature/home-v2 同步新首页安装提示 964412b。
