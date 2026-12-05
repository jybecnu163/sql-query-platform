const express = require('express');
const router = express.Router();
const auth = require('./auth');
const grantService = require('../services/grantService');

const requireAdmin = (req, res, next) => {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ success: false, message: '仅管理员可管理表授权' });
  }
  next();
};

router.get('/', requireAdmin, (req, res) => {
  res.json({ success: true, data: grantService.listGrants() });
});

router.get('/users', requireAdmin, (req, res) => {
  res.json({ success: true, data: auth.listUsers() });
});

router.post('/', requireAdmin, (req, res) => {
  try {
    const grant = grantService.createGrant(req.body);
    res.status(201).json({ success: true, data: grant });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.put('/:id', requireAdmin, (req, res) => {
  const grant = grantService.updateGrant(req.params.id, req.body);
  if (!grant) {
    return res.status(404).json({ success: false, message: '授权记录不存在' });
  }
  res.json({ success: true, data: grant });
});

router.delete('/:id', requireAdmin, (req, res) => {
  const deleted = grantService.deleteGrant(req.params.id);
  if (!deleted) {
    return res.status(404).json({ success: false, message: '授权记录不存在' });
  }
  res.json({ success: true, message: '授权已删除' });
});

module.exports = router;
