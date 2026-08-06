import mongoose from 'mongoose';

const settingsSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  apiKeys: {
    openRouter: {
      type: String,
      select: false // Don't return in queries by default
    }
  },
  preferences: {
    theme: {
      type: String,
      enum: ['dark', 'light', 'auto'],
      default: 'dark'
    },
    defaultModel: {
      type: String,
      default: 'nvidia/nemotron-3-ultra-550b-a55b:free'
    },
    defaultTemperature: {
      type: Number,
      default: 0.7,
      min: 0,
      max: 2
    },
    defaultMaxTokens: {
      type: Number,
      default: 8192,
      min: 100,
      max: 200000
    },
    language: {
      type: String,
      default: 'en'
    }
  },
  customPrompts: [{
    name: {
      type: String,
      required: true,
      trim: true
    },
    content: {
      type: String,
      required: true
    },
    isActive: {
      type: Boolean,
      default: false
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  usage: {
    totalTokens: {
      type: Number,
      default: 0
    },
    totalRequests: {
      type: Number,
      default: 0
    },
    lastUsed: {
      type: Date
    }
  }
}, {
  timestamps: true
});

// Indexes
settingsSchema.index({ userId: 1 }, { unique: true, sparse: true });

// Instance methods
settingsSchema.methods.addCustomPrompt = function(name, content) {
  this.customPrompts.push({ name, content, isActive: false });
  return this.save();
};

settingsSchema.methods.removeCustomPrompt = function(promptId) {
  this.customPrompts = this.customPrompts.filter(p => p._id.toString() !== promptId);
  return this.save();
};

settingsSchema.methods.setActivePrompt = function(promptId) {
  this.customPrompts.forEach(p => {
    p.isActive = p._id.toString() === promptId;
  });
  return this.save();
};

settingsSchema.methods.incrementUsage = function(tokens) {
  this.usage.totalTokens += tokens;
  this.usage.totalRequests += 1;
  this.usage.lastUsed = new Date();
  return this.save();
};

// Static methods
settingsSchema.statics.getOrCreate = async function(userId = null) {
  let settings = await this.findOne({ userId });
  if (!settings) {
    settings = await this.create({ userId });
  }
  return settings;
};

const Settings = mongoose.model('Settings', settingsSchema);

export default Settings;
