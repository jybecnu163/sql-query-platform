import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  // 连接 ID，例如 mysql_local / mysql_prod / hive_local
  datasource: 'mysql_local',
  connections: [],
  connectionsLoaded: false,
  elementData: [],               // [{ database }]
  favoriteTreeData: [],
  tablesData: {},               // { database: [tableName1, tableName2, ...] }
  columnsData: {},              // { "database.tableName": [{ name, type }] }
  selectedTable: null,
};

const dataSlice = createSlice({
  name: 'data',
  initialState,
  reducers: {
    setDatasource: (state, action) => { state.datasource = action.payload; },
    setConnections: (state, action) => {
      state.connections = action.payload || [];
      state.connectionsLoaded = true;
      if (
        state.connections.length > 0 &&
        !state.connections.some(item => item.id === state.datasource)
      ) {
        state.datasource = state.connections[0].id;
      }
    },
    setElementData: (state, action) => { state.elementData = action.payload; },
    setSelectedTable: (state, action) => { state.selectedTable = action.payload; },

    setFullMetadata: (state, action) => {
      const metadata = action.payload;
      const databases = metadata.map(db => ({ database: db.name }));
      const tablesData = {};
      const columnsData = {};
      for (const db of metadata) {
        const dbName = db.name;
        tablesData[dbName] = db.tables.map(t => t.name);
        for (const tbl of db.tables) {
          columnsData[`${dbName}.${tbl.name}`] = tbl.columns;
        }
      }
      state.elementData = databases;
      state.tablesData = tablesData;
      state.columnsData = columnsData;
    },

    setTablesData: (state, action) => {
      const { database, tables } = action.payload;
      state.tablesData[database] = tables;
    },
    setColumnsData: (state, action) => {
      const { tableKey, columns } = action.payload;
      state.columnsData[tableKey] = columns;
    },
    clearTablesData: (state) => {
      state.tablesData = {};
      state.columnsData = {};
    }
  }
});

export const {
  setDatasource,
  setConnections,
  setElementData,
  setSelectedTable,
  setFullMetadata,
  setTablesData,
  setColumnsData,
  clearTablesData
} = dataSlice.actions;

export default dataSlice.reducer;
