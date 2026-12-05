const express = require('express');
const crypto = require('crypto');
const router = express.Router();

// 演示账号：密码统一为 123456，实际项目应替换为数据库与密码哈希校验
const USERS = [
  {
    id: 1,
    username: 'admin',
    password: '123456',
    name: '系统管理员',
    role: 'admin',
    roleText: '管理员',
    status: 'online',
    statusText: '在线'
  },
  {
    id: 2,
    username: 'testuser',
    password: '123456',
    name: '测试用户',
    role: 'developer',
    roleText: '开发者',
    status: 'online',
    statusText: '在线'
  },
  {
    id: 3,
    username: 'viewer',
    password: '123456',
    name: '只读用户',
    role: 'viewer',
    roleText: '只读',
    status: 'online',
    statusText: '在线'
  }
];

// token -> username（进程内保存，重启后失效）
const tokens = new Map();

const toPublicUser = (user) => ({
  id: user.id,
  username: user.username,
  name: user.name,
  role: user.role,
  roleText: user.roleText,
  status: user.status,
  statusText: user.statusText,
  avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=E6F7F5&color=00877F`
});

const getToken = (req) => {
  const header = req.headers.authorization || '';
  return header.startsWith('Bearer ') ? header.slice(7).trim() : null;
};

const getRequestUser = (req) => {
  const token = getToken(req);
  const username = token ? tokens.get(token) : null;
  return username ? USERS.find(user => user.username === username) : null;
};

const authenticate = (req, res, next) => {
  const user = getRequestUser(req);
  if (!user) {
    return res.status(401).json({ success: false, message: '请先登录' });
  }
  req.user = toPublicUser(user);
  next();
};

const listUsers = () => USERS.map(toPublicUser);

const getUserByUsername = (username) => {
  const user = USERS.find(item => item.username === username);
  return user ? toPublicUser(user) : null;
};

// 登录
router.post('/login', (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ success: false, message: '账号和密码不能为空' });
  }

  const user = USERS.find(item => item.username === username);
  if (!user || user.password !== password) {
    return res.status(401).json({ success: false, message: '账号或密码错误' });
  }

  const token = crypto.randomBytes(24).toString('hex');
  tokens.set(token, user.username);

  res.json({
    success: true,
    data: {
      token,
      user: toPublicUser(user)
    }
  });
});

// 获取当前登录用户
router.get('/current', (req, res) => {
  const user = getRequestUser(req);
  if (!user) {
    return res.status(401).json({ success: false, message: '登录状态已失效，请重新登录' });
  }
  res.json({ success: true, data: toPublicUser(user) });
});

// 退出登录
router.post('/logout', (req, res) => {
  const token = getToken(req);
  if (token) tokens.delete(token);
  res.json({ success: true, message: '已退出登录' });
});

module.exports = router;
module.exports.authenticate = authenticate;
module.exports.getRequestUser = getRequestUser;
module.exports.listUsers = listUsers;
module.exports.getUserByUsername = getUserByUsername;
