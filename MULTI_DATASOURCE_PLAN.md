# 多网络地址数据库接入设计与执行记录

日期：2026-12-04

## 1. 设计说明

### 1.1 目标

把当前“固定 `mysql` / `hive` 两个类型”的单实例连接，升级为“按连接 ID
选择不同网络地址数据库”的多实例连接。用户可在前端下拉框切换连接，资源树展示对应库的元数据，查询提交到对应地址的数据库。

### 1.2 核心决策

1. **连接 ID 取代类型值**
    - 前端 Redux 的 `data.datasource` 继续保留字段名，但值从 `mysql` / `hive` 改为连接 ID，例如 `mysql_local`、
      `mysql_prod`、`hive_prod`。
    - 现有 URL 中的 `:datasource` 参数也改为接收连接 ID，避免大规模改路由。

2. **连接注册表**
    - 新增 `backend/config/connections.js`，集中定义连接。
    - 默认内置 `mysql_local`、`hive_local`，保持现有行为。
    - 支持通过环境变量 `DB_CONNECTIONS`（JSON 字符串）追加或覆盖连接，生产密码不写入源码。

3. **执行层按连接 ID 取配置**
    - MySQL：每个连接 ID 一个独立连接池，懒创建并缓存。
    - Hive：每次查询按连接 ID 取 `host / port / auth`，继续使用现有每次新建会话方式。
    - `executeMySQLQuery(sql, database, connectionId)` 与 `executeHiveQuery(query, database, connectionId)` 签名对齐。

4. **元数据缓存隔离**
    - `full_metadata_${datasource}` 改为 `full_metadata_${connectionId}`，避免切换连接后命中旧缓存。

5. **查询任务记录连接**
    - 提交任务时记录 `connectionId` 与解析出的连接类型，日志和任务对象可追溯来源。

6. **前端连接列表**
    - 新增 `GET /rest/connections`，只返回 `id / name / type`，不返回密码。
    - 前端启动时加载连接列表，填充顶部下拉框；默认选中第一个可用连接。
    - 默认 SQL 按连接 ID 配置，找不到时按连接类型回退。

### 1.3 非目标

- 不提供连接的新增/编辑/删除管理界面。
- 不实现真实权限体系，沿用当前演示账号。
- 不加密存储密码，仅通过环境变量避免硬编码。
- 不改造 Hive 会话复用机制。

### 1.4 主要风险

- 环境变量 `DB_CONNECTIONS` JSON 格式错误会导致启动失败，需要在加载时给出明确错误。
- MySQL `USE database` 使用拼接，数据库名来自配置，仍需避免注入风险，后续可改为白名单校验。
- 旧前端若仍传 `mysql` / `hive`，需要兼容映射到默认连接 ID。

---

## 2. 可独立执行的任务清单

| 任务 | 内容                     | 涉及文件                                                                                                       | 验收标准                                   | 验证方式            |
|----|------------------------|------------------------------------------------------------------------------------------------------------|----------------------------------------|-----------------|
| 1  | 后端连接注册与执行层重构           | `backend/config/connections.js`、`backend/config/db.js`                                                     | 能通过连接 ID 获取 MySQL 池和 Hive 配置；默认连接保持原行为 | `node --check`  |
| 2  | 后端元数据链路支持 connectionId | `backend/models/tableModel.js`、`backend/services/tableService.js`、`backend/controllers/tableController.js` | 元数据接口按连接 ID 查询且缓存隔离                    | `node --check`  |
| 3  | 后端查询提交支持 connectionId  | `backend/routes/query.js`                                                                                  | 提交查询按连接 ID 选择执行器；旧参数可回退                | `node --check`  |
| 4  | 后端连接列表接口与挂载            | `backend/routes/connections.js`、`backend/server.js`                                                        | `GET /rest/connections` 返回连接摘要         | `node --check`  |
| 5  | 前端连接状态与默认 SQL          | `frontend/src/store/slices/dataSlice.js`、`frontend/src/constants/defaultSql.js`                            | Redux 保存连接列表，默认 SQL 按连接 ID/类型回退        | `npm run build` |
| 6  | 前端连接选择与请求传播            | `frontend/src/components/MainLayout.jsx`、`ResourceTree.jsx`、`SQLEditor.jsx`、`AIAssistant.jsx`              | 顶部选择连接后，元数据和查询都使用对应 ID                 | `npm run build` |
| 7  | 文档更新与整体回归              | `README.md`                                                                                                | 说明多连接配置、环境变量和使用方式                      | 构建 + 文档核对       |

> 执行规则：每个任务完成后先执行对应验证，验证成功并记录日志，再开始下一个任务。

---

## 3. 执行日志

| 任务 | 状态          | 验证结果                                                                                  | 备注                                                                               |
|----|-------------|---------------------------------------------------------------------------------------|----------------------------------------------------------------------------------|
| 1  | 成功          | `node --check backend/config/connections.js` 与 `node --check backend/config/db.js` 通过 | 默认 `mysql_local` / `hive_local`，支持 `DB_CONNECTIONS` 扩展；旧类型值可回退                   |
| 2  | 成功          | `node --check tableModel.js / tableService.js / tableController.js` 通过                | `getDatabases/getTables/getColumns/getFullMetadata` 均按连接 ID 执行，缓存键加入连接 ID        |
| 3  | 成功          | `node --check backend/routes/query.js` 通过                                             | 提交时按 `connectionId` 选执行器，兼容旧 `datasource`，任务记录连接信息与日志                            |
| 4  | 成功          | `node --check backend/routes/connections.js` 与 `node --check backend/server.js` 通过    | 新增 `GET /rest/connections`，仅返回 `id/name/type`，不暴露密码                              |
| 5  | 成功          | `npm run build` 通过（仅原有 ESLint 警告）                                                     | Redux 新增 `connections/connectionsLoaded`，当前连接默认 `mysql_local`；默认 SQL 支持按 ID/类型回退 |
| 6  | 成功（首次失败后修复） | 首次构建报 `DEFAULT_SQL is not defined`；修复 `handleAddQuery` 后 `npm run build` 通过           | 顶部下拉框展示连接列表；资源树/编辑器/查询提交均使用连接 ID；AI 上下文显示连接名称                                    |
| 7  | 成功          | 全量 `node --check` 通过；`npm run build` 通过（仅原有 ESLint 警告）；构建产物已清理                        | README 已补充连接注册、环境变量示例、接口与使用说明                                                    |

## 4. 执行结论

7 个任务已按清单顺序全部执行完成，并在每个任务验证成功后才进入下一个任务。整体实现支持：

- 通过 `backend/config/connections.js` 注册多个连接，支持环境变量 `DB_CONNECTIONS` 扩展。
- 前端顶部下拉框切换连接实例，资源树、元数据缓存、查询提交和 AI 上下文均按连接 ID 工作。
- 旧参数 `mysql` / `hive` 自动回退到 `mysql_local` / `hive_local`，避免旧请求直接失效。
- 连接列表接口只返回 `id/name/type`，不返回账号密码。

部署时需重启后端；新增远程数据库请按 README 的 `DB_CONNECTIONS` 示例配置，并确保网络、防火墙与数据库账号授权正确。
