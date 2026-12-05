export const DEFAULT_SQL_BY_CONNECTION = {
  mysql_local: 'SELECT * FROM articles LIMIT 15;',
  hive_local: '-- 后端自动去除;\nselect * from test_part_table;'
};

export const DEFAULT_SQL_BY_TYPE = {
  mysql: 'SELECT * FROM articles LIMIT 15;',
  hive: '-- 后端自动去除;\nselect * from test_part_table;'
};

export const getDefaultSql = (connectionId, type) => {
  return DEFAULT_SQL_BY_CONNECTION[connectionId]
    || DEFAULT_SQL_BY_TYPE[type]
    || DEFAULT_SQL_BY_TYPE.mysql;
};

// 兼容旧引用
export const DEFAULT_SQL = DEFAULT_SQL_BY_CONNECTION;
