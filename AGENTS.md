# AGENTS.md

## 项目概览

**备胎辅助器** - 约会聊天进度追踪应用。帮助用户记录和管理与多个目标的聊天进度、个人信息和每日互动状态。

## 版本技术栈

- **Framework**: Next.js 16 (App Router)
- **Core**: React 19
- **Language**: TypeScript 5
- **UI 组件**: shadcn/ui (基于 Radix UI)
- **Styling**: Tailwind CSS 4
- **Database**: Supabase (PostgreSQL)

## 目录结构

```
├── public/                 # 静态资源
├── scripts/                # 构建与启动脚本
├── src/
│   ├── app/                # 页面路由与布局
│   │   ├── api/characters/ # 目标 CRUD API
│   │   │   └── [id]/       # 目标详情/更新/删除
│   │   │       ├── notes/  # 趣事记录 CRUD
│   │   │       └── daily-records/ # 每日记录 CRUD
│   │   ├── characters/[id]/ # 目标详情页
│   │   ├── globals.css     # 全局样式（暗色主题）
│   │   ├── layout.tsx      # 根布局
│   │   └── page.tsx        # 首页（目标列表）
│   ├── components/ui/      # Shadcn UI 组件库
│   ├── hooks/              # 自定义 Hooks
│   ├── lib/
│   │   ├── constants.ts    # 业务常量（15基础字段/20话题/情绪状态/评分规则/互动字段）
│   │   └── utils.ts        # 通用工具函数
│   └── storage/database/   # Supabase 客户端与 Schema
│       └── shared/schema.ts # Drizzle 表结构定义
├── DESIGN.md               # 设计规范
├── next.config.ts          # Next.js 配置
└── package.json
```

## 数据模型

### characters 表
- `id`: serial PK
- `nickname`: 昵称/代号
- `avatar_emoji`: 头像 emoji（已弃用，UI 不再展示，仅数据库字段保留）
- `basic_info`: JSONB - 15个基础信息字段（键值对）
- `topics`: JSONB - 20个常用话题及回答（键值对）
- 最多50条记录

### custom_notes 表
- `id`: serial PK
- `character_id`: FK -> characters (CASCADE)
- `content`: 趣事记录内容（你们还聊了什么有趣的事）

### daily_records 表
- `id`: serial PK
- `character_id`: FK -> characters (CASCADE)
- `record_date`: 记录日期
- `chat_progress`: 聊天进度
- `did_ask_back`: 是否有反问
- `did_find_topic`: 是否主动寻找话题
- `used_emoji`: 是否使用可爱表情包
- `shared_photo`: 是否主动分享照片
- `sent_voice`: 是否主动发语音信息
- `emotional_state`: 情绪状态
- `notes`: 备注

## 评分算法

进度评分满分100+分，计算规则：
- **基础信息**（15字段）：每项2分，满分30分
- **常用话题**（20话题）：总分20分，按填写比例计算
- **趣事记录**：每条5分，3条满15分
- **每日记录基础**：每7天20分，按天数比例计算
- **每日记录加分**：超过7天后每满7天加10分（无上限）
- **互动信号加分**（每日记录中）：反问+3、找话题+2、表情包+1、分享照片+3、语音+2
- **情绪状态加分**：热情+3、开心+1、平淡+0、冷淡-1、烦躁-3、暧昧+2

等级标签：0-19=初步了解，20-39=加深印象，40-59=建立联系，60-79=可以邀约，80+=增进暧昧

## API 路由

| 路由 | 方法 | 功能 |
|------|------|------|
| /api/characters | GET | 获取目标列表（含进度评分） |
| /api/characters | POST | 创建目标 |
| /api/characters/[id] | GET/PUT/DELETE | 目标详情/更新/删除 |
| /api/characters/[id]/notes | GET/POST | 趣事记录列表/创建 |
| /api/characters/[id]/notes/[noteId] | PUT/DELETE | 趣事记录更新/删除 |
| /api/characters/[id]/daily-records | GET/POST | 每日记录列表/创建 |
| /api/characters/[id]/daily-records/[recordId] | PUT/DELETE | 记录更新/删除 |

## 构建与测试命令

- 开发: `pnpm dev` 或 `coze dev`
- 构建: `pnpm build`
- 类型检查: `pnpm ts-check`
- Lint: `pnpm lint`
- 启动: `pnpm start`

## 编码规范

- 严格 TypeScript，禁止隐式 any
- 字段名统一 snake_case（Supabase SDK 规范）
- 所有 Supabase 调用检查 `{ data, error }`，遇到 error 必须 throw
- `.delete()` 和 `.update()` 必须带 filter
- 不要删除或修改 health_check 系统表
- UI 文案统一使用"目标"而非"角色"

## 设计风格

- 暗色主题：深灰黑底 + 琥珀金强调色
- 不使用粉色/爱心等直白恋爱符号（但允许丘比特简笔画装饰）
- 不使用头像 emoji，用昵称首字做头像
- 卡片式布局，信息密度高
- 已填写/未填写字段通过颜色明暗和边框样式区分
- 首页含丘比特简笔画装饰和爱情名言警句
- 每张目标卡片展示进度评分和等级标签
- 详见 DESIGN.md

## 后续规划

- AI 情感进度评分
- 邀约指数计算
- 达到阈值时邀约提醒
