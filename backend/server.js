const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const tableRoutes = require('./routes/table');
const queryRoutes = require('./routes/query');
const fileRoutes = require('./routes/file');
const userRoutes = require('./routes/user');
const engineRoleRoutes = require('./routes/engineRole');
const ollamaRoutes = require('./routes/ollama')
const authRoutes = require('./routes/auth');
const { authenticate } = require('./routes/auth');
const connectionRoutes = require('./routes/connections');
const grantRoutes = require('./routes/grants');

const app = express();

app.use(cors({
  origin: true,
  credentials: true
}));
app.use(bodyParser.json());

// 公共接口
app.use('/rest/auth', authRoutes);
app.use('/rest/connections', connectionRoutes);

// 需要登录的接口
app.use('/rest/table', authenticate, tableRoutes);
app.use('/rest/query', authenticate, queryRoutes);
app.use('/rest/grants', authenticate, grantRoutes);

// 其余 mock 接口保留默认用户
app.use((req, res, next) => {
  if (!req.user) {
    req.user = { employeeId: 'testuser', username: 'testuser', name: '测试用户', role: 'developer' };
  }
  next();
});

app.use('/rest/file', fileRoutes);
app.use('/rest/currentUser', userRoutes);
app.use('/rest/enginerole', engineRoleRoutes);
app.use('/rest/ollama', ollamaRoutes);

const PORT = 3001;
app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});
