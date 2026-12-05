const fs = require('fs');
const path = require('path');
const { getUserByUsername } = require('../routes/auth');

const DATA_DIR = path.join(__dirname, '..', 'data');
const GRANT_FILE = path.join(DATA_DIR, 'table-grants.json');

const now = () => new Date().toISOString();

const defaultGrants = () => {
  const timestamp = now();
  return [
    {
      id: 'grant_admin_all',
      username: 'admin',
      connectionId: '*',
      database: '*',
      tableName: '*',
      createdAt: timestamp,
      updatedAt: timestamp
    },
    {
      id: 'grant_testuser_mysql',
      username: 'testuser',
      connectionId: 'mysql_local',
      database: '*',
      tableName: '*',
      createdAt: timestamp,
      updatedAt: timestamp
    },
    {
      id: 'grant_viewer_hive',
      username: 'viewer',
      connectionId: 'hive_local',
      database: '*',
      tableName: '*',
      createdAt: timestamp,
      updatedAt: timestamp
    }
  ];
};

function ensureFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(GRANT_FILE)) {
    fs.writeFileSync(GRANT_FILE, JSON.stringify(defaultGrants(), null, 2), 'utf8');
  }
}

function readGrants() {
  ensureFile();
  try {
    const content = fs.readFileSync(GRANT_FILE, 'utf8');
    const data = JSON.parse(content);
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error('读取表授权失败:', error);
    return [];
  }
}

function writeGrants(grants) {
  ensureFile();
  fs.writeFileSync(GRANT_FILE, JSON.stringify(grants, null, 2), 'utf8');
}

function normalizePayload(payload = {}) {
  const username = String(payload.username || '').trim();
  const connectionId = String(payload.connectionId || '').trim();
  const database = String(payload.database || '*').trim() || '*';
  const tableName = String(payload.tableName || '*').trim() || '*';
  if (!username || !connectionId) {
    throw new Error('用户和连接不能为空');
  }
  return { username, connectionId, database, tableName };
}

function listGrants() {
  return readGrants().sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || ''));
}

function createGrant(payload) {
  const grants = readGrants();
  const record = {
    id: `grant_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    ...normalizePayload(payload),
    createdAt: now(),
    updatedAt: now()
  };
  grants.push(record);
  writeGrants(grants);
  return record;
}

function updateGrant(id, payload) {
  const grants = readGrants();
  const index = grants.findIndex(item => item.id === id);
  if (index === -1) return null;
  grants[index] = {
    ...grants[index],
    ...normalizePayload(payload),
    updatedAt: now()
  };
  writeGrants(grants);
  return grants[index];
}

function deleteGrant(id) {
  const grants = readGrants();
  const next = grants.filter(item => item.id !== id);
  if (next.length === grants.length) return false;
  writeGrants(next);
  return true;
}

const matches = (pattern, value) => {
  const p = String(pattern || '*').trim();
  return p === '*' || p === String(value);
};

// 数据库 / 表名匹配：支持 * 通配、? 单字符、逗号分隔多值，以及 /正则/
const matchesPattern = (pattern, value) => {
  const raw = String(pattern || '*').trim();
  if (!raw || raw === '*') return true;

  const parts = raw.split(',').map(item => item.trim()).filter(Boolean);
  if (parts.length === 0) return true;

  const target = String(value ?? '');
  return parts.some(part => {
    if (part === '*') return true;

    if (part.startsWith('/') && part.endsWith('/') && part.length > 2) {
      try {
        return new RegExp(part.slice(1, -1)).test(target);
      } catch (error) {
        console.warn('无效的表授权正则:', part, error.message);
        return false;
      }
    }

    const escaped = part
      .replace(/[.+^${}()|[\]\\]/g, '\\$&')
      .replace(/\*/g, '.*')
      .replace(/\?/g, '.');
    return new RegExp(`^${escaped}$`, 'i').test(target);
  });
};

const isAdmin = (username) => getUserByUsername(username)?.role === 'admin';

function isAllowedWithGrants(grants, username, connectionId, database, tableName) {
  if (!username) return true;
  if (isAdmin(username)) return true;
  return grants.some(grant =>
    matches(grant.username, username) &&
    matches(grant.connectionId, connectionId) &&
    matchesPattern(grant.database, database) &&
    matchesPattern(grant.tableName, tableName)
  );
}

function isTableAllowed(username, connectionId, database, tableName) {
  if (!username) return true;
  if (isAdmin(username)) return true;
  return isAllowedWithGrants(readGrants(), username, connectionId, database, tableName);
}

function filterDatabases(username, connectionId, databases) {
  if (!username || isAdmin(username)) return databases;
  const grants = readGrants();
  return databases.filter(db => grants.some(grant =>
    matches(grant.username, username) &&
    matches(grant.connectionId, connectionId) &&
    matchesPattern(grant.database, db.database)
  ));
}

function filterTables(username, connectionId, database, tables) {
  if (!username || isAdmin(username)) return tables;
  const grants = readGrants();
  return tables.filter(table => isAllowedWithGrants(
    grants,
    username,
    connectionId,
    database,
    table.table
  ));
}

function filterMetadata(username, connectionId, metadata) {
  if (!username || isAdmin(username)) return metadata;
  const grants = readGrants();
  return metadata
    .map(db => ({
      ...db,
      tables: db.tables.filter(table => isAllowedWithGrants(
        grants,
        username,
        connectionId,
        db.name,
        table.name
      ))
    }))
    .filter(db => db.tables.length > 0);
}

module.exports = {
  listGrants,
  createGrant,
  updateGrant,
  deleteGrant,
  isTableAllowed,
  filterDatabases,
  filterTables,
  filterMetadata,
  matchesPattern
};
