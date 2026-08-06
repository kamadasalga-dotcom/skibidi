import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
  role: { 
    type: String, 
    enum: ['user', 'assistant', 'system'], 
    required: true 
  },
  content: { 
    type: String, 
    required: true 
  },
  timestamp: { 
    type: Date, 
    default: Date.now 
  },
  metadata: {
    model: String,
    tokens: Number,
    temperature: Number
  }
}, { _id: true });

const chatHistorySchema = new mongoose.Schema({
  projectId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Project', 
    required: true 
  },
  messages: [messageSchema],
  totalTokens: { 
    type: Number, 
    default: 0 
  },
  totalCost: { 
    type: Number, 
    default: 0 
  }
}, { 
  timestamps: true 
});

// Indexes
chatHistorySchema.index({ projectId: 1 });

// Instance methods
chatHistorySchema.methods.addMessage = function(role, content, metadata = {}) {
  this.messages.push({ 
    role, 
    content, 
    metadata,
    timestamp: new Date()
  });
  
  if (metadata.tokens) {
    this.totalTokens += metadata.tokens;
  }
  
  return this.save();
};

chatHistorySchema.methods.clearMessages = function() {
  this.messages = [];
  this.totalTokens = 0;
  return this.save();
};

export default mongoose.model('ChatHistory', chatHistorySchema);
