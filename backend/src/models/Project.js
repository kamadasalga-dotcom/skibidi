import mongoose from 'mongoose';

const fileSchema = new mongoose.Schema({
  content: { type: String, required: true },
  language: { type: String, required: true },
  size: { type: Number, default: 0 },
  lines: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
  modifiedAt: { type: Date, default: Date.now }
}, { _id: false });

const projectSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null // Allow anonymous users
  },
  name: {
    type: String,
    required: [true, 'Project name is required'],
    trim: true,
    maxlength: [100, 'Project name cannot exceed 100 characters']
  },
  description: {
    type: String,
    trim: true,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  files: {
    type: Map,
    of: fileSchema,
    default: new Map()
  },
  settings: {
    model: { type: String, default: 'nvidia/nemotron-3-ultra-550b-a55b:free' },
    temperature: { type: Number, default: 0.7, min: 0, max: 2 },
    maxTokens: { type: Number, default: 8192, min: 100, max: 200000 },
    systemPrompt: { type: String, default: null }
  },
  metadata: {
    totalFiles: { type: Number, default: 0 },
    totalLines: { type: Number, default: 0 },
    totalChars: { type: Number, default: 0 },
    languages: [{ type: String }]
  },
  isPublic: {
    type: Boolean,
    default: false
  },
  tags: [{
    type: String,
    trim: true
  }]
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
projectSchema.index({ userId: 1, createdAt: -1 });
projectSchema.index({ name: 'text', description: 'text' });
projectSchema.index({ tags: 1 });

// Virtual for file count
projectSchema.virtual('fileCount').get(function() {
  return this.files ? this.files.size : 0;
});

// Instance methods
projectSchema.methods.addFile = function(path, content, language) {
  if (!this.files) {
    this.files = new Map();
  }
  
  const lines = content.split('\n').length;
  const size = content.length;
  
  this.files.set(path, {
    content,
    language,
    size,
    lines,
    modifiedAt: new Date()
  });
  
  this.updateMetadata();
  return this.save();
};

projectSchema.methods.removeFile = function(path) {
  if (this.files && this.files.has(path)) {
    this.files.delete(path);
    this.updateMetadata();
    return this.save();
  }
  return Promise.resolve(this);
};

projectSchema.methods.updateMetadata = function() {
  let totalLines = 0;
  let totalChars = 0;
  const languages = new Set();
  
  if (this.files) {
    for (const [, file] of this.files) {
      totalLines += file.lines || 0;
      totalChars += file.size || 0;
      if (file.language) languages.add(file.language);
    }
  }
  
  this.metadata = {
    totalFiles: this.files ? this.files.size : 0,
    totalLines,
    totalChars,
    languages: Array.from(languages)
  };
};

// Static methods
projectSchema.statics.findByUserId = function(userId, options = {}) {
  const query = userId ? { userId } : { userId: null };
  return this.find(query)
    .sort(options.sort || { updatedAt: -1 })
    .limit(options.limit || 100)
    .select(options.select || '');
};

projectSchema.statics.searchProjects = function(searchTerm, userId) {
  return this.find({
    $and: [
      { $or: [{ userId }, { isPublic: true }] },
      { $text: { $search: searchTerm } }
    ]
  }).sort({ score: { $meta: 'textScore' } });
};

// Pre-save middleware
projectSchema.pre('save', function(next) {
  this.updateMetadata();
  next();
});

const Project = mongoose.model('Project', projectSchema);

export default Project;
