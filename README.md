# 智能实验室预约系统 · LAB-3D

FastAPI + Vue3 + Element Plus + MySQL 的实验室预约系统，包含 Three.js 交互式 3D 工作台、实验室与设备预约、管理员审核及 AI 助手。

## 学生演示

| 账号 | 密码 | 角色 |
| --- | --- | --- |
| `student_demo` | `Lab3D-Demo!` | 学生 |

首次体验时，克隆仓库并安装下文的后端和前端依赖。保持两个终端运行。

1. 在已激活 Python 虚拟环境的 `backend` 目录运行 `python -m scripts.run_student_demo`。它会自动创建演示账号、实验室和设备，预约写入临时 SQLite 数据库，重启后重新初始化。
2. 在 `frontend` 目录运行 `npm run dev`，打开 [本机演示页面](http://127.0.0.1:5174)，用表中的账号登录。

登录后可在 3D 首页打开「仪器设备预约」，选择演示实验室和设备，提交后在「我的预约」查看状态。实时 AI 对话需要额外配置模型服务。

## 1. 启动

### 后端

```bash
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

- 接口文档：http://127.0.0.1:8000/docs
- 启动前创建 `backend/.env`，配置 `DATABASE_URL`、`JWT_SECRET_KEY`、`LLM_API_KEY`、`LLM_BASE_URL` 和 `LLM_MODEL`。数据库使用 MySQL，联调时可用 `sqlite:///./lab.sqlite`。

### 前端

```bash
cd frontend
npm install
npm run dev
```

- 前端地址：http://127.0.0.1:5174
- 本地开发通过 Vite 代理连接到 `127.0.0.1:8000`。如果后端独立部署，可设置 `VITE_API_BASE_URL`。

## 2. 创建账号

可以在注册页创建学生账号。

需要管理员时，先注册一个账号，再由数据库维护者将 `users` 表中该账号的 `role` 改为 `admin`，然后重新登录。

## 3. 已完成功能（p12~p20）

### 用户

- 修改个人资料：姓名、邮箱、手机号、头像
- 修改密码：校验旧密码、bcrypt 哈希
- 用户列表：分页、关键词搜索、管理员鉴权
- 用户增删改：角色、状态、重置密码；不能删除当前登录账号

### 实验室

- 列表/详情：登录即可查看，学生只看开放中的
- 新增/编辑/删除：管理员
- 字段：名称、位置、容纳人数、开放时间、简介、封面、状态

### 设备

- 列表：登录即可查看，可按实验室筛选
- 新增/编辑/删除：管理员
- 字段：所属实验室、名称、型号、数量、说明、图片、状态（正常/维修）
- 同一实验室下设备名称唯一

### 预约

- 提交预约：只约实验室或预约实验室设备
- 校验：实验室开放、时间合法、设备正常且属于该实验室
- 冲突检测：同一资源同一时段不能重复预约
- 我的预约：学生查看自己的预约、取消待审核预约
- 预约审核：管理员查看全部、通过/拒绝
- 状态：`0 待审核 / 1 已通过 / 2 已拒绝 / 3 已取消`

### 前端页面

管理员菜单：

- 系统首页
- 用户管理
- 实验室管理
- 设备列表管理
- 预约审核
- 个人中心

学生菜单：

- 系统首页
- 实验室列表（含查看设备、预约）
- 我的预约
- 个人中心

路由守卫会按角色拦截越权访问。

## 4. 主要接口

| 方法 | 路径 | 权限 |
|---|---|---|
| POST | `/api/auth/login` | 公开 |
| POST | `/api/auth/register` | 公开 |
| GET | `/api/user/info` | 登录 |
| PUT | `/api/user/update` | 登录 |
| PUT | `/api/user/password` | 登录 |
| GET | `/api/user/list` | 管理员 |
| POST | `/api/user` | 管理员 |
| PUT | `/api/user/{id}` | 管理员 |
| DELETE | `/api/user/{id}` | 管理员 |
| GET | `/api/lab/list` | 登录 |
| GET | `/api/lab/{id}` | 登录 |
| POST/PUT/DELETE | `/api/lab`、`/api/lab/{id}` | 管理员 |
| GET | `/api/equipment/list` | 登录 |
| POST/PUT/DELETE | `/api/equipment`、`/api/equipment/{id}` | 管理员 |
| POST | `/api/reservation` | 登录 |
| GET | `/api/reservation/my` | 登录 |
| PUT | `/api/reservation/{id}/cancel` | 本人 |
| GET | `/api/reservation/list` | 管理员 |
| PUT | `/api/reservation/{id}/audit` | 管理员 |

## 5. 数据库

- 当前使用 MySQL，表由 `Base.metadata.create_all()` 自动创建：
  `users`、`labs`、`equipments`、`reservations`
- 新增模型必须在 `app/main.py` 的 `create_all()` 之前导入，否则不会建表。
- `create_all()` 只建新表，不会自动修改已有表结构；改字段需要手动迁移或删表重建。

## 6. 注意事项

- 预约冲突目前是**应用层先查后插**，SQLite/MySQL 下高并发仍可能重复；生产环境建议加资源行锁、时间槽唯一约束或分布式锁。
- 管理员接口依赖 `get_current_admin`，学生直接调会返回 403。
- 前端 `request.js` 统一处理 `code/message/data`，业务失败时 HTTP 状态仍可能是 200，要看 `code`。
