const express = require('express');
const router = express.Router();
const { listConnections } = require('../config/connections');

router.get('/', (req, res) => {
  res.json({
    success: true,
    data: listConnections()
  });
});

module.exports = router;
