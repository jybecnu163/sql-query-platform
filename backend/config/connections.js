// backend/config/connections.js
// 数据库连接注册表：默认内置本地连接，支持通过 DB_CONNECTIONS 环境变量追加或覆盖。

const DEFAULT_CONNECTIONS = {
  mysql_local: {
    id: 'mysql_local',
    name: '本地 MySQL',
    type: 'mysql',
    host: process.env.MYSQL_HOST || 'localhost',
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || 'pass',
    database: process.env.MYSQL_DATABASE || 'test',
    connectionLimit: Number(process.env.MYSQL_CONNECTION_LIMIT || 10)
  },
  hive_local: {
    id: 'hive_local',
    name: '本地 Hive',
    type: 'hive',
    host: process.env.HIVE_HOST || 'localhost',
    port: Number(process.env.HIVE_PORT || 10000),
    username: process.env.HIVE_USERNAME || '1211',
    password: process.env.HIVE_PASSWORD || '1211',
    database: process.env.HIVE_DATABASE || 'default'
  }
};

let envConnections = {};
if (process.env.DB_CONNECTIONS) {
  try {
    envConnections = JSON.parse(process.env.DB_CONNECTIONS);
  } catch (error) {
    throw new Error(`DB_CONNECTIONS 不是合法 JSON: ${error.message}`);
  }
}

const connections = { ...DEFAULT_CONNECTIONS, ...envConnections };

for (const [id, config] of Object.entries(connections)) {
  connections[id] = {
    ...config,
    id,
    name: config.name || id,
    port: Number(config.port) || (config.type === 'hive' ? 10000 : 3306)
  };
}

const getConnection = (connectionId) => connections[connectionId] || null;

const getConnectionType = (connectionId) => {
  const config = getConnection(connectionId);
  return config ? config.type : null;
};

// 兼容旧前端传来的 mysql / hive 类型值
const resolveConnectionId = (value) => {
  if (!value) return 'mysql_local';
  if (connections[value]) return value;
  if (value === 'mysql') return 'mysql_local';
  if (value === 'hive') return 'hive_local';
  return value;
};

const listConnections = () => Object.values(connections).map(({ id, name, type }) => ({
  id,
  name,
  type
}));

module.exports = {
  connections,
  getConnection,
  getConnectionType,
  resolveConnectionId,
  listConnections
};
