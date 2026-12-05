const tableModel = require('../models/tableModel');
const NodeCache = require('node-cache');
const { getConnectionType, resolveConnectionId } = require('../config/connections');
const grantService = require('./grantService');

const metadataCache = new NodeCache({ stdTTL: 300, checkperiod: 60 }); // 5分钟缓存

const resolveType = (connectionId) => getConnectionType(resolveConnectionId(connectionId));

// 将 Hive 的原始结果（字符串或数组）统一转换成 array
function normalizeHiveResult(resultSet, mapping) {
  let list = [];
  if (typeof resultSet === 'string') {
    list = resultSet.split('\n')
      .filter(line => line.trim().length > 0)
      .map(line => line.trim());
  } else if (Array.isArray(resultSet)) {
    list = resultSet.map(row => (typeof row === 'object' ? (Object.values(row)[0] || '') : row));
  }
  return list.map(item => mapping(item));
}

// 获取数据库列表
exports.getDatabases = async (connectionId, username) => {
  const id = resolveConnectionId(connectionId);
  const type = resolveType(id);
  try {
    let data = [];
    if (type === 'mysql') {
      data = await tableModel.getMySQLDatabases(id);
    } else if (type === 'hive') {
      const raw = await tableModel.getHiveDatabases(id);
      data = normalizeHiveResult(raw, db => ({ database: db }));
    } else {
      return { success: false, msg: `Unsupported connection: ${id}`, data: [] };
    }
    return { success: true, data: grantService.filterDatabases(username, id, data) };
  } catch (err) {
    console.error('getDatabases error:', err);
    return { success: false, msg: err.message, data: [] };
  }
};

// 获取表列表
exports.getTables = async (connectionId, database, username) => {
  const id = resolveConnectionId(connectionId);
  const type = resolveType(id);
  try {
    let data = [];
    if (type === 'mysql') {
      data = await tableModel.getMySQLTables(id, database);
    } else if (type === 'hive') {
      const raw = await tableModel.getHiveTables(id, database);
      data = normalizeHiveResult(raw, tbl => ({ table: tbl }));
    } else {
      return { success: false, msg: `Unsupported connection: ${id}`, data: [] };
    }
    return { success: true, data: grantService.filterTables(username, id, database, data) };
  } catch (err) {
    console.error('getTables error:', err);
    return { success: false, msg: err.message, data: [] };
  }
};

// 获取列信息
exports.getColumns = async (connectionId, database, table, username) => {
  const id = resolveConnectionId(connectionId);
  const type = resolveType(id);
  if (!grantService.isTableAllowed(username, id, database, table)) {
    return { success: true, data: [] };
  }
  try {
    let data = [];
    if (type === 'mysql') {
      data = await tableModel.getMySQLColumns(id, database, table);
    } else if (type === 'hive') {
      const raw = await tableModel.getHiveColumns(id, database, table);
      if (typeof raw === 'string') {
        data = raw.split('\n')
          .filter(line => line.trim().length > 0 && !line.includes('#'))
          .map(line => {
            const parts = line.trim().split(/\s+/);
            return parts.length >= 2 ? { name: parts[0], type: parts[1] } : null;
          })
          .filter(Boolean);
      } else if (Array.isArray(raw)) {
        data = raw.map(row => ({
          name: row.col_name || row[0],
          type: row.data_type || row[1]
        }));
      }
    } else {
      return { success: false, msg: `Unsupported connection: ${id}`, data: [] };
    }
    return { success: true, data };
  } catch (err) {
    console.error('getColumns error:', err);
    return { success: false, msg: err.message, data: [] };
  }
};

exports.saveOneTable = async (tableInfo) => {
  return { success: true, msg: '收藏成功' };
};

exports.deleteSaveTable = async (tableInfo) => {
  return { success: true, msg: '取消收藏成功' };
};

async function getMySQLFullMetadata(connectionId) {
  const rows = await tableModel.getMySQLFullMetadata(connectionId);
  const map = new Map();
  for (const row of rows) {
    const { db, table, column, type } = row;
    if (!map.has(db)) map.set(db, { name: db, tables: new Map() });
    const dbObj = map.get(db);
    if (!dbObj.tables.has(table)) dbObj.tables.set(table, { name: table, columns: [] });
    dbObj.tables.get(table).columns.push({ name: column, type });
  }
  return Array.from(map.values()).map(dbObj => ({
    name: dbObj.name,
    tables: Array.from(dbObj.tables.values()).map(tbl => ({
      name: tbl.name,
      columns: tbl.columns
    }))
  }));
}

async function getHiveFullMetadata(connectionId) {
  const databasesResult = await exports.getDatabases(connectionId);
  if (!databasesResult.success) throw new Error(databasesResult.msg);
  const databases = databasesResult.data.map(d => d.database);
  const result = [];
  for (const dbName of databases) {
    const tablesResult = await exports.getTables(connectionId, dbName);
    if (!tablesResult.success) continue;
    const tables = tablesResult.data.map(t => t.table);
    const dbObj = { name: dbName, tables: [] };
    for (const tableName of tables) {
      const columnsResult = await exports.getColumns(connectionId, dbName, tableName);
      dbObj.tables.push({
        name: tableName,
        columns: columnsResult.success ? columnsResult.data : []
      });
    }
    result.push(dbObj);
  }
  return result;
}

// 获取完整元数据（缓存原始数据，按当前用户过滤后返回）
exports.getFullMetadata = async (connectionId, username) => {
  const id = resolveConnectionId(connectionId);
  const type = resolveType(id);
  if (!type) {
    return { success: false, msg: `Unsupported connection: ${id}`, data: [] };
  }

  const cacheKey = `full_metadata_${id}`;
  const cached = metadataCache.get(cacheKey);
  if (cached) {
    console.log(`[Cache hit] Returning cached metadata for ${id}`);
    return { success: true, data: grantService.filterMetadata(username, id, cached) };
  }

  console.log(`[Cache miss] Fetching metadata for ${id} (${type})`);
  try {
    const data = type === 'mysql'
      ? await getMySQLFullMetadata(id)
      : await getHiveFullMetadata(id);
    metadataCache.set(cacheKey, data);
    return { success: true, data: grantService.filterMetadata(username, id, data) };
  } catch (err) {
    console.error('getFullMetadata error:', err);
    return { success: false, msg: err.message, data: [] };
  }
};
