# configurable-about-data

## Purpose

定义 about 页面配置数据的读取与渲染规则，保证关于页描述、技能列表和展示顺序都由统一数据源控制，避免页面模板内散落硬编码内容并降低后续维护成本。

## Requirements

### Requirement: about 页面数据配置化
about 页面 MUST 从统一的配置数据读取展示内容，禁止在页面内硬编码数据列表。

#### Scenario: 读取配置数据
- **WHEN** about 页面渲染
- **THEN** 页面展示内容来自配置数据源

### Requirement: 关于页技能列表由配置驱动
about 的技能列表 MUST 完全由配置数组驱动，展示顺序与配置一致。

#### Scenario: 渲染技能列表
- **WHEN** 配置包含多个技能项
- **THEN** about 页面按配置顺序渲染技能项

### Requirement: 关于页基础信息可配置
about 页面核心描述信息 MUST 可通过配置数据进行调整。

#### Scenario: 更新描述信息
- **WHEN** 配置中的描述信息变更
- **THEN** about 页面展示最新的描述内容

### Requirement: 关于页笑脸支持键盘和触屏
关于页 MUST 保留 ASCII 笑脸，交互不得替代配置中的个人介绍。

#### Scenario: 唤醒笑脸
- **WHEN** 用户以点击、轻触、Enter 或空格激活笑脸三次
- **THEN** 笑脸逐次回应，第三次触发一次背景回波，切换主题后更新回应
- **AND** 减少动态效果时仍展示文字回应，关闭跟随和回波动画
