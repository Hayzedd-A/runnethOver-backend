const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const otpSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    lowercase: true,
    trim: true
  },
  token: {
    type: String,
    required: true
  },
  expiresAt: {
    type: Date,
    required: true,
    default: () => new Date(Date.now() + 15 * 60 * 1000) // 15 minutes from now
  }
}, {
  timestamps: true
});

// Hash token before saving
otpSchema.pre('save', async function(next) {
  if (!this.isModified('token')) return next();
  this.token = await bcrypt.hash(this.token, 12);
  next();
});

// Compare token method
otpSchema.methods.compareToken = async function(candidateToken) {
  return bcrypt.compare(candidateToken, this.token);
};

// Remove expired tokens
otpSchema.statics.removeExpired = async function() {
  await this.deleteMany({ expiresAt: { $lt: new Date() } });
};

module.exports = mongoose.model('OTP', otpSchema);
