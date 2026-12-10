# dsh-decisive-pack — 果断执行与严格选项增强包

DSH（DeepSeek Harness）桌面版的插件捆绑包，解决两个高频痛点：

1. **提问卡片选项空白**（llama.cpp GBNF 解码下 `ask_user_question` 的选项渲染为空）——用严格 GBNF Schema（`additionalProperties: false`）修复。
2. **果断执行人格预设**——先干活、少客套、直接给结果；提示词很短，不挤占上下文。

## 组成

| 文件 | 作用 |
|---|---|
| `cordis.patch.yml` | 升级内置 standard 预设：严格 ask_user_question + decisive 人格 + 计划模式规则 |
| `index.js` | 宿主侧空壳（patch 即全部宿主工作） |
| `ask-user-strict.js` | 严格 GBNF Schema 的提问工具定义 |
| `locale/` | 中/英显示名与描述（Plugins 面板用） |
| `icon.svg` | 插件图标 |

## 安装

```bash
# 方式一：打包安装
npm pack            # 生成 local-dsh-decisive-pack-1.0.0.tgz
# 在 Plugins > Add plugin 选择目录或 tgz

# 方式二：plugin_manager install_bundle（agent 侧）
# target = 本目录绝对路径
```

## 验证

- `purge_status` 工具可查看清洗进度（当前 64/64 applied，另有数条按设计 disabled/skipped）。
- 新会话中触发 `ask_user_question`，确认选项卡片不再空白。
- 观察回复风格：先结论后依据、无客套铺垫。

## 为什么现在装（生态数据，2026-12）

DSH 上线三个月：DAU 154 万、日耗 Token 约 92 万亿；第三方插件约 3.5 万个，**60% 活跃用户制作或安装过至少一款插件**。分发不是瓶颈——这个包要解决的是「装了框架却问不出选项、Agent 客套绕圈」这两个每天都在损耗的问题。

## 定价（已定稿，真值见 [PRICING.md](./PRICING.md)，可视化页见 [pricing.html](./pricing.html)）

| 档位 | 价格 | 内容 |
|---|---|---|
| **Free · 完整版** | ¥0 | 本包全部内容（GBNF 修复 + 果断执行人格 + 计划模式规则） |
| **Pro · 研究员一键包** | ¥29（早鸟，原价 ¥49） | Free 全部 + 科研四件套 skill 精选配置；Free 档安装 ≥30 即启动上线 |

定价依据：小红书 AI Skill ¥68.8 × 2156 份案例验证「只解决一件事」的付费逻辑；DSH 生态分发充足，宁低勿高换安装量。

- 两周验收：上架 ≥1 个插件（✅ 已完成）、安装量 ≥30 或 ≥3 条有效反馈；同类饱和且下载 <10 → 砍掉。

## 已知限制

- GBNF 修复只在 llama.cpp 本地模型下必要；官方 API 模型无此问题，但预设无害。
- 人格预设只覆盖 standard 预设行；自定义预设需自行引用。