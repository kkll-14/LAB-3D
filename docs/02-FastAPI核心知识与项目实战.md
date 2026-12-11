# FastAPI 核心知识与项目实战（初学者版）

> 目标：只学这个项目用得到的 FastAPI，能看懂、能改、能面试。
> 项目：`D:\AAproject\LAB`，FastAPI 0.115 + Pydantic 2 + SQLAlchemy 2 + MySQL。

---

## 1. FastAPI 是什么，为什么用它

FastAPI 是一个 Python Web 框架，用来写 HTTP API。

它的三个核心能力：

1. **路由**：把 URL 和函数绑定，例如 `POST /api/auth/login` → `login()`。
2. **自动校验**：用 Pydantic 定义请求字段，类型不对自动返回 422。
3. **自动文档**：启动后打开 `/docs`，直接看和测所有接口。

为什么这个项目用它：

- 写接口快，代码量比 Flask 少；
- 类型提示 + Pydantic，字段错一眼能看出来；
- 自带 Swagger 文档，前后端联调方便；
- 依赖注入 `Depends` 很适合做 JWT 鉴权；
- 比 Django 轻，适合中小型 API 项目。

---

## 2. 最小可运行应用

```python
from fastapi import FastAPI

app = FastAPI()

@app.get("/")
def root():
    return {"message": "服务已启动"}
```

启动：

```bash
uvicorn app.main:app --reload --port 8000
```

- `app.main`：`app/main.py` 文件；
- `app`：文件里的 FastAPI 对象；
- `--reload`：改代码自动重启，开发用；
- `/docs`：Swagger 文档；
- `/openapi.json`：OpenAPI 描述。

---

## 3. 路由与请求参数

### 3.1 路由装饰器

```python
@router.get("/list")
@router.post("")
@router.put("/{user_id}")
@router.delete("/{user_id}")
```

- `get` 查询；
- `post` 新增；
- `put` 修改；
- `delete` 删除。

项目里每个模块一个 `APIRouter`：

```python
router = APIRouter(prefix="/user", tags=["用户管理"])
```

然后在 `app/api/__init__.py` 汇总：

```python
api_router = APIRouter(prefix="/api")
api_router.include_router(user_router)
```

最终路径 = `/api` + `/user` + `/list`。

### 3.2 路径参数

```python
@router.get("/{lab_id}")
def get_lab(lab_id: int):
    ...
```

访问 `/api/lab/3`，`lab_id` 自动转成整数；不是整数会 422。

### 3.3 查询参数

```python
@router.get("/list")
def get_user_list(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    keywords: str | None = None,
):
    ...
```

访问 `/api/user/list?page=1&page_size=10&keywords=张`。

- `Query(1, ge=1)`：默认 1，最小 1；
- `le=100`：最大 100；
- `str | None`：可选。

### 3.4 请求体

```python
class LoginRequest(BaseModel):
    username: str
    password: str

@router.post("/login")
def login(data: LoginRequest):
    ...
```

前端发 JSON：

```json
{ "username": "admin", "password": "123456" }
```

FastAPI 自动把 JSON 转成 `LoginRequest` 对象。

---

## 4. Pydantic：请求/响应校验

### 4.1 基本模型

```python
from pydantic import BaseModel, ConfigDict

class UserResponse(BaseModel):
    id: int
    username: str
    name: str
    role: str
    status: int

    model_config = ConfigDict(from_attributes=True)
```

`from_attributes=True` 允许把 SQLAlchemy 对象直接转成响应模型：

```python
UserResponse.model_validate(user)
```

### 4.2 请求模型

```python
class RegisterRequest(BaseModel):
    username: str
    password: str
    confirm_password: str
    name: str | None = None

    @field_validator("username")
    @classmethod
    def username_not_blank(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("用户名不能为空")
        return value
```

### 4.3 常见校验

- `str` / `int` / `float` / `bool` 类型；
- `str | None = None` 可选；
- `Field(..., ge=0, le=100)` 数值范围；
- `@field_validator` 自定义校验；
- `model_config = ConfigDict(from_attributes=True)` ORM 转模型。

### 4.4 为什么不用手写 if 校验

Pydantic 统一处理：

- 缺字段 → 422；
- 类型错 → 422；
- 自定义规则 → 422；
- 前端能拿到统一错误结构。

---

## 5. 响应与统一格式

### 5.1 项目统一响应

`app/common/response.py`：

```python
class Response(BaseModel):
    code: int
    message: str
    data: Any = None

    @classmethod
    def success(cls, message="请求成功", data=None):
        return cls(code=200, message=message, data=data)

    @classmethod
    def error(cls, code=500, message="请求失败"):
        return cls(code=code, message=message)


class PageResponse(BaseModel):
    list: Any = []
    total: int = 0
```

接口返回：

```python
return Response.success(data=UserResponse.model_validate(user))
```

前端统一读 `code/message/data`。

### 5.2 分页

```python
return PageResponse(
    list=[UserResponse.model_validate(u) for u in users],
    total=total,
)
```

- `list`：当前页数据；
- `total`：总条数；
- 前端分页组件需要 `total` 才能算页数。

---

## 6. 依赖注入 Depends：项目鉴权的核心

### 6.1 是什么

`Depends` 表示“这个参数由 FastAPI 先调用一个函数算出来”。

```python
@router.get("/info")
def get_user_info(current_user: User = Depends(get_current_user)):
    ...
```

请求进来时，FastAPI 先执行 `get_current_user()`，把返回值传给 `current_user`。

### 6.2 项目中的认证依赖

`app/dependencies/auth.py`：

```python
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")

def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> User:
    payload = decode_access_token(token)
    user_id = payload.get("user_id")
    user = db.query(User).filter(User.id == user_id).first()
    if user is None:
        raise HTTPException(401, "用户不存在")
    if user.status != 1:
        raise HTTPException(401, "用户被禁用")
    return user
```

`get_current_admin`：

```python
def get_current_admin(
    current_user: User = Depends(get_current_user),
) -> User:
    if current_user.role != "admin":
        raise HTTPException(403, "无权限访问")
    return current_user
```

### 6.3 为什么要“查库”

Token 有效不代表用户还在、没被禁用。  
所以每次受保护请求都要：

1. 解码 token；
2. 拿 `user_id`；
3. 查数据库；
4. 判断 `None` / `status`；
5. 返回用户。

### 6.4 使用

```python
# 登录即可
current_user: User = Depends(get_current_user)

# 仅管理员
_: User = Depends(get_current_admin)
```

学生调管理员接口 → 403；没带 token → 401。

---

## 7. 异常处理

### 7.1 业务异常

`app/common/exceptions.py`：

```python
class BusinessException(Exception):
    def __init__(self, message: str, code: int = 500):
        self.message = message
        self.code = code
```

业务里直接抛：

```python
raise BusinessException(message="该时段已被预约，请换一个时间")
```

全局处理器统一转成：

```json
{ "code": 500, "message": "该时段已被预约，请换一个时间", "data": null }
```

### 7.2 HTTPException

```python
raise HTTPException(status_code=403, detail="无权限访问")
```

适合认证/权限：401、403、404。

### 7.3 三类错误要分清

| 场景 | 状态码/业务码 | 例子 |
|---|---|---|
| 参数格式错 | 422 | 字段缺失、类型错 |
| 未登录/token 无效 | 401 | 没带 token |
| 已登录但无权限 | 403 | 学生调管理员接口 |
| 业务规则失败 | HTTP 200 + code 500 | 重复预约、账号已存在 |

> 本项目业务失败常用 HTTP 200 + 业务 code，前端看 `code` 而不是只看 HTTP 状态。

### 7.4 注册处理器

```python
app.add_exception_handler(BusinessException, business_exception_handler)
app.add_exception_handler(StarletteHTTPException, http_exception_handler)
app.add_exception_handler(RequestValidationError, validation_exception_handler)
app.add_exception_handler(Exception, global_exception_handler)
```

---

## 8. CORS 与中间件

前后端端口不同：

- 前端 `http://127.0.0.1:5173`
- 后端 `http://127.0.0.1:8000`

浏览器会拦跨域请求，需要后端允许：

```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

注意：

- CORS 是后端允许跨域；
- Vite 代理是前端开发服务器转发；
- 两套方案二选一，不要同时用绝对 `baseURL` 又期待代理生效。

---

## 9. 静态文件与文件上传

### 9.1 上传接口

```python
@router.post("/upload")
def upload(file: UploadFile = File(...)):
    ...
```

- `UploadFile` 接收 multipart 文件；
- `file.filename` 原始文件名；
- `file.file.read()` 分块读；
- 保存到 `uploads/`。

### 9.2 静态访问

```python
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")
```

返回 URL `/uploads/xxx.jpg`，前端拼后端地址访问。

### 9.3 安全点

- 限制后缀；
- 限制大小；
- 文件名用 UUID/时间戳，不直接用用户文件名；
- 生产环境不要把所有上传目录公开。

---

## 10. SQLAlchemy：在 FastAPI 里操作数据库

### 10.1 引擎与 Session

`app/database.py`：

```python
engine = create_engine(settings.DATABASE_URL, ...)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
```

### 10.2 模型

```python
class User(Base):
    __tablename__ = "users"
    username: Mapped[str] = mapped_column(String(50), unique=True)
    password: Mapped[str] = mapped_column(String(255))
    role: Mapped[str] = mapped_column(String(50), default="student")
```

### 10.3 查询

```python
user = db.query(User).filter(User.username == username).first()
```

- `.first()` 不能漏，否则拿到 Query 对象；
- 查不到返回 `None`，要判断。

### 10.4 写库

```python
db.add(obj)
db.commit()
db.refresh(obj)
```

- `commit` 提交事务；
- `refresh` 拿数据库生成的主键/默认值；
- 出错要 `rollback()`。

### 10.5 分页

```python
query = db.query(User)
total = query.count()
rows = query.offset((page - 1) * page_size).limit(page_size).all()
```

### 10.6 关系

```python
class Equipment(Base):
    lab_id: Mapped[int] = mapped_column(ForeignKey("labs.id"))
    lab: Mapped[Lab] = relationship()
```

预约响应里可以取 `item.lab.name`、`item.user.username`。

---

## 11. JWT 认证完整流程

```text
1. POST /api/auth/login，提交 username/password
2. 查 User，verify_password
3. create_access_token(user.id)
4. 返回 { token, user }
5. 前端 localStorage 存 token
6. axios 请求拦截器加 Authorization: Bearer token
7. 后端 oauth2_scheme 取出 token
8. decode_access_token 解码
9. 查 User，判断 None/status
10. 返回 current_user
```

签发：

```python
payload = {"user_id": user_id, "exp": expire}
jwt.encode(payload, SECRET_KEY, algorithm="HS256")
```

注意：

- `exp` 用 UTC 时间；
- 密钥不能写死在前端；
- Token 有效期不要过长；
- 改密后旧 token 默认仍有效，需要额外设计 token_version/黑名单。

---

## 12. 项目分层：FastAPI 代码怎么放

```text
api/user.py          # 路由：参数、权限、调 service
services/user_service.py  # 业务：查重、分页、更新
models/user.py       # 表结构
schemas/user.py      # 请求/响应
common/response.py   # 统一响应
dependencies/auth.py # 认证
```

一个接口的标准写法：

```python
@router.get("/list")
def get_user_list(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    keywords: str | None = None,
    _: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    data = user_service.get_user_page_list(db, page, page_size, keywords)
    return Response.success(data=data)
```

路由里只做三件事：

1. 收参数；
2. 调 service；
3. 返回 Response。

---

## 13. 调试方法

1. 打开 `/docs`，先测接口；
2. 登录拿 token，点右上角 Authorize 或手动加 `Authorization: Bearer ...`；
3. 看 HTTP 状态码和返回 `code/message`；
4. 看后端终端日志；
5. 看前端 Network：请求 URL、参数、响应；
6. 422 看请求体字段；
7. 401 看 token；
8. 403 看角色；
9. 500 看后端堆栈。

---

## 14. 常见错误对照表

| 现象 | 原因 | 修复 |
|---|---|---|
| 422 | 字段名/类型不对 | 对照 `/docs` 的 Request body |
| 401 | 没带 token / token 过期 | 重新登录，检查拦截器 |
| 403 | 角色不够 | 用管理员账号，或检查 `get_current_admin` |
| 404 | 路由没注册/路径错 | 检查 `include_router` 和 URL |
| 500 `IntegrityError` | 唯一约束/外键 | 先查重、先删关联数据 |
| 分页 total 不对 | 没先 count | `query.count()` |
| 查询恒为真 | 漏 `.first()` | 加 `.first()` |
| 改模型不生效 | `create_all` 不改旧表 | 迁移或重建表 |
| CORS 报错 | 后端没允许前端源 | 配 CORS 或代理 |
| 上传 404 | `/uploads` 没挂载 | `app.mount` |

---

## 15. 必背代码模板

### 15.1 登录路由

```python
@router.post("/login")
def login(data: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == data.username).first()
    if not user or not verify_password(data.password, user.password):
        raise BusinessException(message="账号或密码错误")
    if user.status != 1:
        raise BusinessException(message="账号被禁用")
    token = create_access_token(user.id)
    return Response.success(
        message="登录成功",
        data=LoginResponse(token=token, user=UserResponse.model_validate(user)),
    )
```

### 15.2 管理员依赖

```python
def get_current_admin(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="无权限访问")
    return current_user
```

### 15.3 分页列表

```python
query = db.query(User)
if keywords:
    like = f"%{keywords}%"
    query = query.filter(or_(User.username.ilike(like), User.name.ilike(like)))
total = query.count()
rows = query.offset((page - 1) * page_size).limit(page_size).all()
return PageResponse(list=[...], total=total)
```

### 15.4 预约冲突

```python
conflict = db.query(Reservation).filter(
    Reservation.lab_id == data.lab_id,
    Reservation.date == data.date,
    Reservation.status.in_([0, 1]),
    Reservation.start_time < data.end_time,
    Reservation.end_time > data.start_time,
)
if data.equipment_id:
    conflict = conflict.filter(Reservation.equipment_id == data.equipment_id)
else:
    conflict = conflict.filter(Reservation.equipment_id.is_(None))
if conflict.first():
    raise BusinessException(message="该时段已被预约")
```

---

## 16. 自测题（附答案）

1. **FastAPI 的 `/docs` 有什么用？**  
   自动生成接口文档，能直接调试接口。

2. **Pydantic 模型和 SQLAlchemy 模型有什么区别？**  
   Pydantic 管接口字段校验，SQLAlchemy 管数据库表。

3. **`Depends` 的作用？**  
   把认证、数据库 Session 等公共逻辑注入到接口，避免重复写。

4. **为什么 `get_current_user` 还要查数据库？**  
   Token 有效不代表用户还在/没被禁用。

5. **401、403、422 分别是什么？**  
   401 未认证；403 无权限；422 参数校验失败。

6. **业务失败为什么用 HTTP 200 + code 500？**  
   项目约定把协议层和业务层分开，前端统一看 `code`。

7. **分页为什么要 `total`？**  
   前端分页组件需要总条数算页数。

8. **预约冲突的条件怎么写？**  
   `旧.start < 新.end AND 旧.end > 新.start`，状态 0/1。

9. **`create_all()` 能改已有表吗？**  
   不能，只建不存在的表；改字段要迁移或重建。

10. **CORS 和 Vite 代理的区别？**  
    CORS 是后端允许跨域；代理是前端 dev server 转发。二选一。

---

## 17. 进一步学习（实习前可选）

- `async def` 与同步 `def` 的区别；
- `lifespan` 启动/关闭事件；
- `APIRouter` 拆分与依赖层级；
- `pytest` + `TestClient` 写接口测试；
- Alembic 数据库迁移；
- 后台任务、WebSocket/SSE（后面 Agent 流式输出会用到）。
