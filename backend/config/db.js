// backend/config/db.js
const mysql = require('mysql2');
const hive = require('hive-driver');
const { TCLIService, TCLIService_types } = hive.thrift;
const { getConnection, resolveConnectionId } = require('./connections');

const mysqlPools = new Map();

function getMysqlPool(connectionId) {
  const id = resolveConnectionId(connectionId);
  const config = getConnection(id);
  if (!config || config.type !== 'mysql') {
    throw new Error(`MySQL 连接不存在或类型错误: ${id}`);
  }
  if (!mysqlPools.has(id)) {
    mysqlPools.set(id, mysql.createPool({
      host: config.host,
      port: Number(config.port) || 3306,
      user: config.user,
      password: config.password,
      database: config.database,
      waitForConnections: true,
      connectionLimit: config.connectionLimit || 10
    }).promise());
  }
  return mysqlPools.get(id);
}

async function executeMySQLQuery(sql, database, connectionId) {
  const id = resolveConnectionId(connectionId);
  const config = getConnection(id);
  if (!config || config.type !== 'mysql') {
    throw new Error(`MySQL 连接不存在或类型错误: ${id}`);
  }
  const pool = getMysqlPool(id);
  const targetDatabase = database || config.database;

  try {
    if (targetDatabase) {
      await pool.query(`USE ${targetDatabase}`);
    }
    const [rows] = await pool.query(sql);
    return rows;
  } catch (error) {
    console.error('MySQL query error:', error);
    throw error;
  }
}

function createHiveAuth(config) {
  const username = config.username !== undefined ? config.username : config.auth && config.auth.username;
  const password = config.password !== undefined ? config.password : config.auth && config.auth.password;

  if (!username && !password) {
    return new hive.auth.NoSaslAuthentication();
  }
  return new hive.auth.PlainTcpAuthentication({
    username: username || '',
    password: password || ''
  });
}

async function executeHiveQuery(query, database, connectionId) {
  const id = resolveConnectionId(connectionId);
  const config = getConnection(id);
  if (!config || config.type !== 'hive') {
    throw new Error(`Hive 连接不存在或类型错误: ${id}`);
  }

  const targetDatabase = database || config.database || 'default';
  let client = null;
  let session = null;
  let pendingError = null;

  try {
    client = new hive.HiveClient(TCLIService, TCLIService_types);
    await client.connect(
      { host: config.host, port: Number(config.port) || 10000 },
      new hive.connections.TcpConnection(),
      createHiveAuth(config)
    );

    session = await client.openSession({
      client_protocol: TCLIService_types.TProtocolVersion.HIVE_CLI_SERVICE_PROTOCOL_V10
    });

    if (targetDatabase) {
      await session.executeStatement(`USE ${targetDatabase}`);
    }

    const operation = await session.executeStatement(query);
    const utils = new hive.HiveUtils(TCLIService_types);
    await utils.waitUntilReady(operation, false, () => { });
    await utils.fetchAll(operation);
    const result = utils.getResult(operation).getValue();
    await operation.close();
    return result;
  } catch (error) {
    pendingError = error;
    console.error('ERROR in queryHive:', error);
  } finally {
    if (session) {
      try { await session.close(); } catch (error) { console.error('session close error', error); }
    }
    if (client) {
      try { await client.close(); } catch (error) { console.error('client close error', error); }
    }
  }

  if (pendingError) throw pendingError;
  return [];
}

module.exports = {
  getMysqlPool,
  executeHiveQuery,
  executeMySQLQuery,
  getConnection,
  resolveConnectionId
};
