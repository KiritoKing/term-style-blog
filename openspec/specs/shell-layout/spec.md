# shell-layout

## Purpose

定义终端壳布局的结构与路由上下文计算行为，确保页面壳一致、导航高亮一致、终端提示符一致。 用于指导后续变更、校验实现行为，并保持与现有终端风格博客约束一致。
## Requirements
### Requirement: 终端壳布局必须稳定装配
系统 MUST 在桌面装配 Sidebar、TopBar、ContentFrame 与 TerminalPanel，并在移动阅读宽度提供可达的折叠导航与终端控制，同时保持已有命令行为。

#### Scenario: 桌面渲染
- **WHEN** 宽屏用户访问任意页面
- **THEN** 既有终端壳区域与交互必须保留

#### Scenario: 移动端阅读
- **WHEN** 用户在 390 CSS 像素宽视口阅读文章
- **THEN** 正文必须优先显示且终端控制仍可访问

### Requirement: 路由上下文必须由 pathname 推导
系统 MUST 基于 `Astro.url.pathname` 推导当前 route，并用于计算 prompt 与导航高亮。

#### Scenario: 首页路由归一化
- **WHEN** 用户访问 `/`
- **THEN** route 必须被归一化为 `home`
- **THEN** promptPath 必须显示为 `~`
- **THEN** TopBar 的 headerPath 必须显示为 `~`

#### Scenario: 子路由归一化
- **WHEN** 用户访问 `/posts/hello-world`
- **THEN** route 必须被归一化为 `posts/hello-world`
- **THEN** promptPath 必须显示为 `~/posts/hello-world`
- **THEN** TopBar 的 headerPath 必须显示为 `~/posts/hello-world`

### Requirement: 侧边栏激活项必须与路由区段一致
系统 MUST 将 route 映射为侧边栏激活项，并保证帖子、分类、标签的详情页仍激活对应列表入口。

#### Scenario: 帖子详情激活 posts
- **WHEN** 用户访问任意 `/posts/<id>` 页面
- **THEN** Sidebar 的 navActive 必须为 `posts`

#### Scenario: 分类详情激活 categories
- **WHEN** 用户访问任意 `/categories/<slug>` 页面
- **THEN** Sidebar 的 navActive 必须为 `categories`

#### Scenario: 标签详情激活 tags
- **WHEN** 用户访问任意 `/tags/<slug>` 页面
- **THEN** Sidebar 的 navActive 必须为 `tags`

### Requirement: 终端背景应在阅读时保持静止
终端外壳 MUST 只使用磷光点阵作为动态背景，静置时仅保留柔和的底色光晕。背景不得截获点击、触摸或键盘焦点。

#### Scenario: 指针或触屏交互结束
- **WHEN** 用户移动指针、点击或轻触页面
- **THEN** 点阵和光晕响应交互，移动端仅在菜单栏内显示
- **AND** 停止交互后点阵淡出并停止动画，不显示背景选择或轮播控件

#### Scenario: 减少动态效果
- **WHEN** 用户开启减少动态效果或强制颜色
- **THEN** 页面停止装饰性动画，导航、主题切换和正文仍可使用
