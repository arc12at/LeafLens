const express = require('express');
const { saveLanguage } = require('../controllers/userController');

const router = express.Router();

router.post('/language', saveLanguage);

module.exports = router;
