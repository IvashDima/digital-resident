const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const { getEthPrice } = require('../controllers/ethPriceController');

const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests (max 10 per minute).' }
});

router.get('/eth-price', limiter, getEthPrice);

module.exports = router;