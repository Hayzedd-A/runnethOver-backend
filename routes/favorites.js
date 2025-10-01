const express = require('express');
const Joi = require('joi');
const auth = require('../middleware/auth');
const User = require('../models/User');
const Product = require('../models/Product');

const router = express.Router();

// Validation schemas
const addFavoriteSchema = Joi.object({
  productId: Joi.string().required()
});

// Add to favorites
router.post('/', auth, async (req, res) => {
  try {
    const { error } = addFavoriteSchema.validate(req.body);
    if (error) return res.status(400).json({ message: error.details[0].message });

    const { productId } = req.body;

    if (req.user.favorites.includes(productId)) {
      return res.status(400).json({ message: 'Product already in favorites' });
    }

    req.user.favorites.push(productId);
    await req.user.save();

    res.status(201).json({ message: 'Added to favorites' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get user's favorites
router.get('/', auth, async (req, res) => {
  try {
    const productIds = req.user.favorites;
    const products = await Product.find({ id: { $in: productIds } });

    res.json({ favorites: products });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Remove from favorites
router.delete('/:productId', auth, async (req, res) => {
  try {
    const { productId } = req.params;

    const index = req.user.favorites.indexOf(productId);
    if (index === -1) {
      return res.status(404).json({ message: 'Product not in favorites' });
    }

    req.user.favorites.splice(index, 1);
    await req.user.save();

    res.json({ message: 'Removed from favorites' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;