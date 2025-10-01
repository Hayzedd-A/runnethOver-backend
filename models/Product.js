const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  id: {
    type: String,
    required: true,
    unique: true
  },
  title: {
    type: String,
    required: true
  },
  description: String,
  price: {
    amount: String,
    currency: String
  },
  advertiserId: String,
  catalogId: String,
  linkCode: {
    clickUrl: String
  },
  category: String,
  imageUrl: String,
  // Additional fields from CJ API
  advertiserName: String,
  lastUpdated: Date
}, {
  timestamps: true
});

// Index for search
productSchema.index({ title: 'text', description: 'text' });

module.exports = mongoose.model('Product', productSchema);