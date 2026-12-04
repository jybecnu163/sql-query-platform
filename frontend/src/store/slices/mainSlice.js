import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  querys: [
    {
      tabId: 1,
      name: '查询-1',
      sql: 'select * from test_part_table',
      tasks: [],
      activeTask: 0,
      isSaved: false,
      fileId: -1
    }
  ],
  activeIndex: 0,
  tabId: 1
};

const mainSlice = createSlice({
  name: 'main',
  initialState,
  reducers: {
    addQuery: (state, action) => {
      const newTabId = state.tabId + 1;
      state.querys.push({
        tabId: newTabId,
        name: `查询-${newTabId}`,
        sql: action.payload || '',
        tasks: [],
        activeTask: 0,
        isSaved: false,
        fileId: -1
      });
      state.activeIndex = state.querys.length - 1;
      state.tabId = newTabId;
    },
    changeTab: (state, action) => { state.activeIndex = action.payload; },
    closeQuery: (state, action) => {
      if (state.querys.length <= 1) return;
      const tabId = action.payload;
      const index = state.querys.findIndex(q => q.tabId === tabId);
      if (index === -1) return;
      state.querys.splice(index, 1);
      if (state.activeIndex >= state.querys.length) {
        state.activeIndex = state.querys.length - 1;
      } else if (index < state.activeIndex) {
        state.activeIndex -= 1;
      } else if (index === state.activeIndex) {
        state.activeIndex = Math.min(index, state.querys.length - 1);
      }
    },
    setActiveTask: (state, action) => {
      const query = state.querys[state.activeIndex];
      if (!query) return;
      const taskIndex = action.payload;
      if (taskIndex >= 0 && taskIndex < query.tasks.length) {
        query.activeTask = taskIndex;
      }
    },
    changeQuery: (state, action) => { state.querys[state.activeIndex].sql = action.payload; },

    executeQuerySuccess: (state, action) => {
      const { id, tabId, sql, engine, role } = action.payload;
      const query = state.querys.find(q => q.tabId === tabId);
      if (query) {
        query.tasks.push({
          id, name: `任务ID-${id}`, status: 'RUNNING', sql, engine, role, result: {}
        });
        query.activeTask = query.tasks.length - 1;
      }
    },
    updateTaskResult: (state, action) => {
      const { taskId, status, data, columnNames, log } = action.payload;
      const query = state.querys.find(q => q.tasks.some(t => t.id === taskId));
      if (query) {
        const task = query.tasks.find(t => t.id === taskId);
        if (task) {
          task.status = status;
          task.result = { tableData: data, columnNames, log };
        }
      }
    },
    closeTask: (state, action) => {
      const query = state.querys[state.activeIndex];
      if (!query) return;
      const index = action.payload;
      if (index < 0 || index >= query.tasks.length) return;
      query.tasks.splice(index, 1);
      if (query.tasks.length === 0) {
        query.activeTask = 0;
      } else if (index < query.activeTask) {
        query.activeTask -= 1;
      } else if (index === query.activeTask) {
        query.activeTask = Math.min(index, query.tasks.length - 1);
      }
    },
    appendSqlToCurrent: (state, action) => {
      const sqlToAppend = action.payload;
      const currentIndex = state.activeIndex;
      const currentSql = state.querys[currentIndex].sql || '';
      // 如果当前SQL不为空，先加换行，再追加新语句；否则直接设置
      const newSql = currentSql ? `${currentSql}\n\n${sqlToAppend}` : sqlToAppend;
      state.querys[currentIndex].sql = newSql;
    }

  }
});

export const { addQuery, changeTab, closeQuery, setActiveTask, changeQuery, executeQuerySuccess,
  updateTaskResult, closeTask, appendSqlToCurrent } = mainSlice.actions;
export default mainSlice.reducer;
