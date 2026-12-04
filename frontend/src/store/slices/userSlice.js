import { createSlice } from '@reduxjs/toolkit';

export const TOKEN_KEY = 'sql_platform_token';

const initialState = {
  token: '',
  currentUser: null,
  name: '',
  avatar: '',
  role: '',
  roleText: '',
  status: '',
  statusText: '',
  engine: 'HIVE',
  accountType: 'public',
  setting: { shortcutKeys: { execute: 'Ctrl-Enter' }, saveTab: false }
};

const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    setCredentials: (state, action) => {
      const { token = '', user = null } = action.payload || {};
      state.token = token;
      state.currentUser = user;
      state.name = user?.name || '';
      state.avatar = user?.avatar || '';
      state.role = user?.role || '';
      state.roleText = user?.roleText || '';
      state.status = user?.status || '';
      state.statusText = user?.statusText || '';
    },
    clearCredentials: (state) => {
      state.token = '';
      state.currentUser = null;
      state.name = '';
      state.avatar = '';
      state.role = '';
      state.roleText = '';
      state.status = '';
      state.statusText = '';
    },
    setUserInfo: (state, action) => { return { ...state, ...action.payload }; },
    changeEngine: (state, action) => { state.engine = action.payload; }
  }
});

export const { setCredentials, clearCredentials, setUserInfo, changeEngine } = userSlice.actions;
export default userSlice.reducer;
