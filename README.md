# SQL 查询平台

一个基于 React + Node.js/Express 的本地 Web SQL 查询工具，支持 MySQL / Hive 数据源浏览、SQL 编辑与执行、结果表格展示，并可接入本地 Ollama 模型辅助生成 SQL。

> 当前项目以本地开发 / 内部工具为主：数据库连接可通过配置文件与 `DB_CONNECTIONS` 环境变量注册，端口等参数仍以源码配置为主；查询任务和部分业务数据保存在内存中；登录使用演示账号与内存 token，权限仍为模拟实现。使用前请先阅读「配置说明」和「已知限制」。

## 功能特性

- **多地址数据库连接**：顶部下拉框展示后端注册的连接实例（如本地 / 远程 MySQL、Hive），切换后资源树、SQL 执行和 AI 上下文均使用对应连接；支持通过环境变量扩展连接。
- **用户登录**：提供登录 / 退出界面与接口，使用内存 token 鉴权；主页面右上角展示当前用户、角色和在线状态。
- **表授权管理**：管理员可通过 `/grants` 页面增删查改「用户 + 连接 + 数据库 + 表」授权，数据库/表字段支持逗号分隔多值、`*` / `?` 通配符与 `/正则/` 匹配；资源树只展示当前用户被授权的表。
- **可调整布局**：左侧数据源面板默认显示、AI 助手面板默认隐藏；两者均可通过顶部按钮收起/展开，并支持拖拽调整宽度。SQL 编辑器与结果区之间也有可拖动分隔条，可调整两者高度。面板隐藏后，查询与结果区自动扩展填充空间。
- **元数据浏览**：左侧资源树一次性加载全部库、表、字段（带 5 分钟缓存）；双击表名自动生成带别名的 `SELECT` 语句，并将该表加入 AI 关注表列表。
- **查询工作区多标签页**：中间区域以 Tab 组织「SQL 编辑器 + 查询结果」，支持新建、切换和关闭多个查询工作区；每个工作区保留独立的 SQL、结果 Tab 与选中状态。
- **SQL 编辑器**：基于 Ace Editor（MySQL 语法高亮、xcode 主题），支持选中语句 / 光标所在语句执行、`Ctrl+Enter`（macOS 为 `Command+Enter`）执行或停止、SQL 格式化、库表字段与关键字补全。
- **结果展示**：结果区采用多 Tab 模式，每次执行语句都会新增一个结果 Tab；基于 AG Grid，支持排序、过滤和分页（每页 10 行）；后端提供查询结果 CSV 导出接口。
- **AI 助手**：右侧内嵌面板接入 Ollama，默认隐藏，展开后可与查询区同时操作；支持模型选择、多轮对话、FIFO 任务队列（提交后可继续下达命令，后端依次执行并返回）、把关注表的字段结构写入上下文、双击回答中的 SQL 代码块插入到编辑器；语音输入依赖浏览器 Web Speech API（建议使用 Chrome / Edge）。
- **页面**：`/` 为查询工作台，`/grants` 为管理员表授权页，`/history` 为查询历史占位页。

## 技术栈

### 前端

| 类别       | 依赖                                  |
|----------|-------------------------------------|
| 框架       | React 18、React Router v6            |
| 状态管理     | Redux Toolkit、react-redux           |
| UI       | Material-UI 5、Emotion               |
| 编辑器 / 表格 | Ace Editor（`react-ace`）、AG Grid     |
| 工具       | axios、`sql-formatter`               |
| 构建       | Create React App（`react-scripts 5`） |

### 后端

| 类别   | 依赖                                                    |
|------|-------------------------------------------------------|
| 服务框架 | Express 4、`cors`、`body-parser`                        |
| 数据库  | `mysql2`、HiveServer2 Thrift（`hive-driver` + `thrift`） |
| 工具   | `node-cache`、`json2csv`、`uuid`                        |

后端无 ORM、无构建步骤，也没有自动化测试脚本。

## 目录结构

```text
dot/
├── backend/
│   ├── config/connections.js       # 数据库连接注册表与环境变量扩展
│   ├── config/db.js                # 按连接 ID 创建 MySQL 连接池与 Hive 执行器
│   ├── controllers/tableController.js
│   ├── models/tableModel.js        # 元数据查询 SQL
│   ├── services/tableService.js    # 元数据聚合、缓存与收藏表 stub
│   ├── services/grantService.js    # 表授权持久化与元数据过滤
│   ├── data/table-grants.json      # 首次运行时生成的表授权数据
│   ├── routes/
│   │   ├── table.js                # 库 / 表 / 字段元数据
│   │   ├── query.js                # 提交、轮询、停止、导出
│   │   ├── ollama.js               # AI 模型列表与生成
│   │   ├── auth.js                 # 登录、当前用户与退出
│   │   ├── grants.js               # 表授权 CRUD 与用户列表
│   │   ├── connections.js          # 可用连接列表
│   │   ├── file.js                 # 模拟 SQL 收藏
│   │   ├── user.js                 # 模拟用户信息
│   │   └── engineRole.js           # 模拟引擎角色
│   ├── test/                       # Hive 连接测试脚本
│   ├── press-test.md               # 压测记录
│   ├── server.js                   # 服务入口，端口 3001
│   └── package.json
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── MainLayout.jsx      # 主布局与数据源切换
│   │   │   ├── ResourceTree.jsx    # 左侧元数据树
│   │   │   ├── SQLEditor.jsx       # SQL 编辑器、执行、格式化、补全
│   │   │   ├── ResultTable.jsx     # AG Grid 结果表
│   │   │   └── AIAssistant.jsx     # Ollama 对话与语音输入
│   │   ├── pages/Login.jsx         # 登录页
│   │   ├── pages/GrantManagement.jsx # 表授权管理页
│   │   ├── pages/History.jsx       # 历史页占位
│   │   ├── services/api.js         # axios 封装
│   │   ├── constants/defaultSql.js # 各数据源默认 SQL
│   │   ├── store/                  # Redux slices
│   │   ├── App.js                  # 路由与 MUI 主题
│   │   └── index.js                # 渲染入口
│   ├── .env                        # GENERATE_SOURCEMAP=false
│   └── package.json
├── dot.bmp                         # 界面截图
├── todo.MD                         # 功能清单与待办
└── LICENSE                         # MIT
```

## 环境准备

- **Node.js**：建议 16+（项目未配置 `engines` 强制版本）。
- **MySQL**：默认连接 `localhost:3306`，使用 `root / pass`，默认库 `test`。
- **HiveServer2**：使用 Hive 时需要在 `localhost:10000` 提供服务，当前代码使用 PLAIN 认证 `1211 / 1211`。
- **Ollama**：使用 AI 功能时，需要本机运行 Ollama（默认 `http://localhost:11434`）并已拉取至少一个模型。
- **浏览器**：语音输入建议使用 Chrome 或 Edge。

## 快速开始

```bash
git clone https://github.com/jybecnu163/dot.git
cd dot
```

也可使用 SSH 地址：`git@github.com:jybecnu163/dot.git`。

### 1. 启动后端

```bash
cd backend
npm install
npm start
```

后端运行在 <http://localhost:3001>。调试模式：

```bash
npm run start:debug
```

### 2. 启动前端

另开一个终端窗口：

```bash
cd frontend
npm install
npm start
```

前端运行在 <http://localhost:3000>。首次访问会跳转到 `/login`，可使用演示账号 `admin`、`testuser`、`viewer`（密码均为 `123456`）登录。右上角显示当前用户、角色与在线状态，并可退出登录。

![SQL 查询平台界面](dot.bmp)

### 3. 构建前端

```bash
cd frontend
npm run build
```

产物输出到 `frontend/build/`。后端目前未配置静态资源托管，生产部署时需单独托管前端构建产物。

## 配置说明

数据库连接在 `backend/config/connections.js` 注册，默认包含 `mysql_local` 与 `hive_local`。可通过环境变量 `DB_CONNECTIONS` 追加或覆盖连接，密码等敏感信息建议放在环境变量中。

| 配置项          | 位置                                 | 默认值 / 说明                                                     |
|--------------|------------------------------------|----------------------------------------------------------------|
| 后端端口         | `backend/server.js`                | `3001`                                                         |
| 前端请求地址       | `frontend/src/services/api.js`     | `http://localhost:3001`                                        |
| 连接注册表        | `backend/config/connections.js`    | `mysql_local` / `hive_local`                                   |
| 扩展连接         | 环境变量 `DB_CONNECTIONS`             | JSON 字符串，键为连接 ID，可覆盖默认连接                                    |
| 默认 MySQL 参数   | `MYSQL_HOST/PORT/USER/PASSWORD/DATABASE` | `localhost:3306` / `root` / `pass` / `test`                   |
| 默认 Hive 参数    | `HIVE_HOST/PORT/USERNAME/PASSWORD/DATABASE` | `localhost:10000` / PLAIN `1211:1211` / `default`             |
| Ollama 地址      | `backend/routes/ollama.js`         | `http://localhost:11434`                                       |
| CORS           | `backend/server.js`                | `origin: true`，`credentials: true`                            |
| source map     | `frontend/.env`                    | `GENERATE_SOURCEMAP=false`                                     |

追加远程连接的示例（PowerShell）：

```powershell
$env:DB_CONNECTIONS='{"mysql_prod":{"id":"mysql_prod","name":"生产 MySQL","type":"mysql","host":"10.0.12.8","port":3306,"user":"query_user","password":"xxx","database":"bi"}}'
cd backend
npm start
```

Linux / macOS 使用 `export DB_CONNECTIONS='...'`。Hive 连接可使用扁平的 `username/password`，也可使用嵌套 `auth: { username, password }`。修改连接配置后需要重启后端。

修改后端端口时，需要同步修改 `frontend/src/services/api.js` 中的 `baseURL`（以及 `backend/routes/user.js` 中的模拟 `role_bind_host` 返回值）。

## 使用说明

1. 在右上角选择已注册的连接实例（如本地 / 远程 MySQL、Hive）；切换连接会重新加载资源树。顶部「数据源」按钮可收起/展开左侧资源树，「AI 助手」按钮可收起/展开右侧面板，拖动面板边缘可调整宽度。
2. 左侧资源树双击数据库可展开；双击表名会在编辑器追加一条全字段 `SELECT`，并把该表加入 AI 上下文。
3. 在编辑器中编写 SQL：
   - 选中文本后执行：仅运行选中内容；
   - 未选中时执行：运行光标所在分号语句；
   - `Ctrl+Enter` / `Command+Enter`：执行；运行中再次按下则调用停止接口。
4. 点击「格式化」可使用 `sql-formatter` 格式化 SQL。
5. 点击中间区域右上角的 `+` 可新建查询工作区 Tab，每个 Tab 内都有独立的 SQL 编辑器和结果区。每次执行会在当前工作区的结果区新增一个结果 Tab，点击可切换查看，点击关闭按钮可移除；当前结果在 AG Grid 中展示，支持排序、过滤和分页。
6. 点击顶部「AI 助手」展开右侧面板，选择 Ollama 模型后对话；提交任务后可继续输入下一条命令，面板顶部会显示任务队列和各任务状态，后端按提交顺序依次返回；双击回答中的 SQL 代码块可插入到当前编辑器。
7. 管理员从右上角进入 `/grants` 页面配置表授权；非管理员只能看到授权范围内的库表。

### 表授权匹配规则

授权记录中「数据库」和「表」字段的匹配规则如下（用户名与连接 ID 仍为精确匹配或 `*`，表名匹配不区分大小写）：

| 写法 | 含义 | 示例 |
|------|------|------|
| `*` 或留空 | 匹配全部 | 默认授权 |
| `users` | 精确匹配 | 仅 `users` 表 |
| `users,orders,im_*` | 逗号分隔多个规则，任一命中即授权 | 多表 + 通配 |
| `im_*` | `*` 匹配任意长度字符 | `im_user`、`im_order_log` |
| `im_u?er` | `?` 匹配单个字符 | `im_user` |
| `/^im_/` | 两个 `/` 之间为 JavaScript 正则表达式 | 所有以 `im_` 开头的表 |

正则可使用完整 JS 语法，例如 `/^ods_.*_(di|df)$/i`；无效正则会在后端记录警告并视为不匹配。修改授权后需重新登录或重新加载资源树才能生效。

## API 接口

后端统一前缀见 `backend/server.js`，以下为已挂载路由。

| 模块   | 方法       | 路径                                                     | 说明                                                                              |
|------|----------|--------------------------------------------------------|---------------------------------------------------------------------------------|
| 连接   | GET      | `/rest/connections`                                    | 获取可用连接列表（`id/name/type`）                                                       |
| 元数据  | GET      | `/rest/table/showDatabases/:datasource`                | 获取数据库列表，路径参数实际为连接 ID                                                           |
| 元数据  | GET      | `/rest/table/showTables/:datasource/:database`         | 获取表列表                                                                           |
| 元数据  | GET      | `/rest/table/showColumns/:datasource/:database/:table` | 获取字段列表                                                                          |
| 元数据  | GET      | `/rest/table/full-metadata/:datasource`                | 获取完整元数据（5 分钟缓存）                                                                 |
| 元数据  | POST     | `/rest/table/saveonetable`                             | 收藏表（当前为 stub）                                                                   |
| 元数据  | POST     | `/rest/table/deleteSavetable`                          | 取消收藏表（当前为 stub）                                                                 |
| 查询   | POST     | `/rest/query/submit`                                   | 提交 SQL，返回 `queryId`                                                             |
| 查询   | GET      | `/rest/query/result/:queryId`                          | 轮询任务状态、列名与数据                                                                    |
| 查询   | GET      | `/rest/query/stop/:queryId`                            | 停止任务                                                                            |
| 查询   | GET      | `/rest/query/export/:queryId`                          | 导出已完成任务的 CSV                                                                    |
| AI   | GET      | `/rest/ollama/models`                                  | 获取 Ollama 模型列表                                                                  |
| AI   | GET      | `/rest/ollama/queue`                                   | 查询 AI 生成队列状态（运行中 / 排队中）                                                        |
| AI   | POST     | `/rest/ollama/generate`                                | 提交 Ollama 生成任务，按队列顺序返回                                                           |
| 认证   | POST     | `/rest/auth/login`                                     | 登录，返回 token 与用户信息                                                             |
| 认证   | GET      | `/rest/auth/current`                                   | 根据 token 获取当前登录用户                                                                 |
| 认证   | POST     | `/rest/auth/logout`                                    | 退出登录并销毁 token                                                                    |
| 授权   | GET      | `/rest/grants`                                         | 查询表授权列表（管理员）                                                                      |
| 授权   | GET      | `/rest/grants/users`                                   | 查询可授权用户列表（管理员）                                                                    |
| 授权   | POST     | `/rest/grants`                                         | 新增表授权（管理员）                                                                        |
| 授权   | PUT      | `/rest/grants/:id`                                     | 更新表授权（管理员）                                                                        |
| 授权   | DELETE   | `/rest/grants/:id`                                     | 删除表授权（管理员）                                                                        |
| 模拟收藏 | GET/POST | `/rest/file/*`                                         | `getallfile`、`saveonefile`、`updateonefile`、`getonefile/:id`、`deleteonefile/:id` |
| 模拟用户 | GET      | `/rest/currentUser/*`                                  | `avatar`、`employeeCnName`、`role_bind_host`                                      |
| 模拟角色 | GET      | `/rest/enginerole/*`                                   | `/`、`default`、`userRule`                                                        |

提交查询示例：

```json
{
  "hql": "SELECT * FROM articles LIMIT 15",
  "datasource": "mysql",
  "execMode": "HIVE",
  "roleName": "default",
  "isPersonal": false
}
```

响应：

```json
{ "success": true, "data": { "id": 123, "sql": "SELECT * FROM articles LIMIT 15" } }
```

随后使用 `GET /rest/query/result/123` 轮询，直到 `currentStatus` 为 `FINISHED`、`FAILED` 或 `STOPPED`。

## 已知限制

- 查询任务保存在后端内存的 `Map` 中，进程重启后丢失；`queryId` 为 `0~9999` 的随机数，存在碰撞风险。
- 停止查询只把任务状态改为 `STOPPED`，不会真正中断底层数据库查询。
- Hive 每次查询都会新建连接与会话，尚未复用。
- 元数据缓存 5 分钟，期间可能无法立即看到数据库结构变更。
- 登录、SQL 收藏、引擎角色目前都是内存 mock；登录 token 保存在后端内存中，进程重启后失效，权限校验尚未接入真实业务体系。
- 前端提交时 `execMode` 等字段仍硬编码为 `HIVE`；后端实际根据 `connectionId` 对应的连接类型选择 MySQL 或 Hive 执行器。
- 连接列表不支持前端动态新增 / 编辑；修改连接需要调整配置文件或环境变量并重启后端。
- 表授权目前只作用于资源树与元数据接口展示，不解析 SQL 语句阻止用户手动查询未授权表；正则匹配使用 JavaScript `RegExp`，过于复杂的表达式可能增加元数据过滤开销。
- 管理员默认可见全部表；即使删除管理员授权记录，权限仍按管理员角色放行。
- `/history` 页面仅为占位；CSV 导出只有后端接口，前端尚未接入下载按钮。
- CORS 当前允许任意来源携带凭证，生产环境应收紧。
- 语音输入依赖浏览器实现，不同浏览器 / 系统表现不一致。
- 后端未托管前端构建产物，前后端需分别部署。

更多待办与规划见 [todo.MD](todo.MD)，包括查询队列、SQL 语法检查、错误日志、查询历史、收藏夹、数据源管理界面、CSV 导出界面和真实登录权限管理等。

## License

[MIT](LICENSE) © 2026 jybecnu163
