# AI Coder Pro - Architecture Documentation

## System Overview

AI Coder Pro is a full-stack application designed for professional AI-powered code generation. The system follows a modern microservices-inspired architecture with clear separation between frontend, backend, and data layers.

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         User Browser                         │
│                      (React Frontend)                        │
└───────────────┬─────────────────────────┬───────────────────┘
                │                         │
                │ HTTP/WebSocket          │ WebSocket
                │                         │
┌───────────────▼─────────────────────────▼───────────────────┐
│                     API Gateway Layer                        │
│           (Express.js + Socket.IO + CORS)                    │
└───────────────┬─────────────────────────┬───────────────────┘
                │                         │
    ┌───────────▼─────────┐   ┌───────────▼──────────┐
    │   Business Logic    │   │   External APIs      │
    │   Layer (Services)  │   │   (OpenRouter)       │
    └───────────┬─────────┘   └──────────────────────┘
                │
    ┌───────────▼─────────┐
    │   Data Layer        │
    │   (MongoDB/Redis)   │
    └─────────────────────┘
```

## Frontend Architecture

### Technology Stack
- **Framework**: React 18
- **Build Tool**: Vite
- **State Management**: Context API + Zustand
- **Styling**: CSS Modules + CSS Variables
- **HTTP Client**: Axios
- **Real-time**: Socket.IO Client
- **Code Highlighting**: Prism.js / React-Syntax-Highlighter

### Component Structure

```
src/
├── components/
│   ├── Chat/               # Chat interface components
│   │   ├── ChatWindow.jsx       # Main chat container
│   │   ├── MessageList.jsx      # Message display
│   │   ├── InputArea.jsx        # User input
│   │   └── ChatSettings.jsx     # Chat-specific settings
│   │
│   ├── Tree/               # File tree visualization
│   │   ├── FileTree.jsx         # Tree container
│   │   ├── TreeNode.jsx         # Individual nodes
│   │   └── TreeControls.jsx     # Search, expand, etc.
│   │
│   ├── Settings/           # Settings panel
│   │   ├── SettingsPanel.jsx    # Main settings
│   │   ├── ModelSelector.jsx    # AI model selection
│   │   ├── TemperatureSlider.jsx# Temperature control
│   │   ├── ThemeToggle.jsx      # Dark/Light theme
│   │   └── TokenCounter.jsx     # Token usage display
│   │
│   └── common/            # Reusable components
│       ├── Button.jsx           # Button component
│       ├── Modal.jsx            # Modal dialog
│       └── Spinner.jsx          # Loading spinner
│
├── contexts/              # React contexts for state
│   ├── ChatContext.jsx          # Chat state management
│   ├── ProjectContext.jsx       # Project state
│   └── SettingsContext.jsx      # Settings state
│
├── hooks/                 # Custom React hooks
│   ├── useChat.js              # Chat operations
│   ├── useTree.js              # Tree operations
│   └── useSettings.js          # Settings operations
│
├── services/             # API and business logic
│   ├── api/
│   │   ├── openRouter.js       # OpenRouter API client
│   │   └── localModel.js       # Local model support
│   ├── treeGenerator.js        # Code tree generation
│   └── fileExporter.js         # Project export
│
└── utils/                # Utility functions
    ├── constants.js            # App constants
    ├── helpers.js              # Helper functions
    └── validators.js           # Input validation
```

### Data Flow

1. **User Interaction** → Component Event Handler
2. **Event Handler** → Custom Hook
3. **Custom Hook** → Context/Service
4. **Service** → API Call (Backend/External)
5. **API Response** → Context Update
6. **Context Update** → Component Re-render

### State Management Strategy

- **Local State**: Component-specific state (useState)
- **Shared State**: Cross-component state (Context API)
- **Global State**: App-wide state (Zustand)
- **Server State**: API data caching (React Query - future)

## Backend Architecture

### Technology Stack
- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **Database**: MongoDB + Mongoose
- **Cache**: Redis
- **Authentication**: JWT
- **Real-time**: Socket.IO
- **Validation**: Joi
- **Logging**: Winston

### Layer Architecture

```
HTTP Request
     ↓
┌────────────────────────────┐
│    Middleware Layer        │  - Auth, CORS, Rate Limit
├────────────────────────────┤
│    Route Layer            │  - Route definitions
├────────────────────────────┤
│    Controller Layer       │  - Request handling
├────────────────────────────┤
│    Service Layer          │  - Business logic
├────────────────────────────┤
│    Model Layer            │  - Data access
├────────────────────────────┤
│    Database Layer         │  - MongoDB/Redis
└────────────────────────────┘
```

### Directory Structure

```
src/
├── controllers/          # Request handlers
│   ├── chatController.js       # Chat endpoints
│   ├── treeController.js       # Tree operations
│   ├── settingsController.js   # Settings management
│   └── projectController.js    # Project CRUD
│
├── routes/              # API routes
│   ├── chatRoutes.js          # /api/chat/*
│   ├── treeRoutes.js          # /api/tree/*
│   ├── settingsRoutes.js      # /api/settings/*
│   └── projectRoutes.js       # /api/projects/*
│
├── services/            # Business logic
│   ├── openRouterService.js   # AI API integration
│   ├── treeService.js         # Tree generation logic
│   ├── promptService.js       # Prompt management
│   └── fileService.js         # File operations
│
├── middlewares/         # Express middlewares
│   ├── auth.js               # JWT verification
│   ├── errorHandler.js       # Global error handler
│   └── rateLimiter.js        # Rate limiting
│
├── models/             # Mongoose models
│   ├── Project.js            # Project schema
│   ├── ChatHistory.js        # Chat history schema
│   └── Settings.js           # Settings schema
│
├── config/             # Configuration
│   ├── database.js           # DB connection
│   ├── openRouter.js         # API config
│   └── systemPrompts.js      # Prompt loader
│
├── utils/              # Utilities
│   ├── logger.js             # Winston logger
│   └── tokenCounter.js       # Token counting
│
└── server.js           # Entry point
```

### API Design Principles

1. **RESTful Routes**: Following REST conventions
2. **Versioning**: /api/v1/* (future-proof)
3. **Error Handling**: Consistent error responses
4. **Validation**: Input validation on all endpoints
5. **Authentication**: JWT-based auth
6. **Rate Limiting**: Prevent abuse
7. **Logging**: Comprehensive request logging

### Request Flow Example

```javascript
POST /api/chat/send
     ↓
middleware: authenticate()
     ↓
middleware: rateLimiter()
     ↓
middleware: validateRequest()
     ↓
controller: chatController.sendMessage()
     ↓
service: openRouterService.generateCode()
     ↓
external: OpenRouter API
     ↓
service: treeService.extractFiles()
     ↓
model: ChatHistory.create()
     ↓
response: { success: true, data: {...} }
```

## Database Schema

### Project Collection
```javascript
{
  _id: ObjectId,
  userId: ObjectId,
  name: String,
  description: String,
  files: {
    "path/to/file.js": {
      content: String,
      language: String,
      createdAt: Date,
      modifiedAt: Date
    }
  },
  settings: {
    model: String,
    temperature: Number,
    maxTokens: Number
  },
  createdAt: Date,
  updatedAt: Date
}
```

### ChatHistory Collection
```javascript
{
  _id: ObjectId,
  projectId: ObjectId,
  messages: [{
    role: String,  // 'user' | 'assistant'
    content: String,
    timestamp: Date,
    metadata: {
      model: String,
      tokens: Number
    }
  }],
  createdAt: Date,
  updatedAt: Date
}
```

### Settings Collection
```javascript
{
  _id: ObjectId,
  userId: ObjectId,
  apiKeys: {
    openRouter: String (encrypted)
  },
  preferences: {
    theme: String,
    defaultModel: String,
    defaultTemperature: Number,
    defaultMaxTokens: Number
  },
  customPrompts: [{
    name: String,
    content: String,
    createdAt: Date
  }],
  updatedAt: Date
}
```

## Security Architecture

### Authentication Flow
```
1. User Login → POST /api/auth/login
2. Backend validates credentials
3. Generate JWT token
4. Return token to client
5. Client stores token (httpOnly cookie or localStorage)
6. Subsequent requests include token in Authorization header
7. Middleware validates token on protected routes
```

### Security Measures

1. **Input Validation**: Joi schemas for all inputs
2. **SQL Injection**: Parameterized queries (Mongoose)
3. **XSS Prevention**: Input sanitization, CSP headers
4. **CSRF Protection**: CSRF tokens for state-changing operations
5. **Rate Limiting**: Prevent brute force and DDoS
6. **HTTPS**: TLS/SSL in production
7. **Secrets Management**: Environment variables, never hardcoded
8. **API Key Encryption**: Encrypt sensitive data at rest

## Real-time Communication

### WebSocket Architecture
```
Client                    Server
  │                         │
  ├──── connect() ─────────>│
  │<──── connected ─────────┤
  │                         │
  ├──── emit('chat') ──────>│
  │                         ├── process
  │<──── on('response') ────┤
  │                         │
  ├──── disconnect() ──────>│
```

### Socket.IO Events

**Client → Server:**
- `chat:send` - Send message to AI
- `tree:refresh` - Request tree update
- `project:save` - Save project changes

**Server → Client:**
- `chat:response` - AI response chunk (streaming)
- `chat:complete` - Message generation complete
- `tree:update` - Tree structure updated
- `error` - Error occurred

## Deployment Architecture

### Production Setup

```
Internet
    │
    ↓
[Load Balancer / Cloudflare]
    │
    ├─────────────┬─────────────┐
    ↓             ↓             ↓
[Frontend]   [Backend]    [Backend]
(CDN/S3)     (Server 1)   (Server 2)
                 │             │
                 └──────┬──────┘
                        ↓
                  [MongoDB Cluster]
                        ↓
                    [Redis Cache]
```

### Scaling Strategy

1. **Horizontal Scaling**: Multiple backend instances
2. **Load Balancing**: Distribute traffic evenly
3. **Database Sharding**: Partition data by user/project
4. **Caching**: Redis for frequently accessed data
5. **CDN**: Static assets served from edge locations
6. **Rate Limiting**: Per-user and global limits

## Monitoring & Observability

### Logging Levels
- **ERROR**: System errors, API failures
- **WARN**: Deprecations, rate limit hits
- **INFO**: Successful operations, milestones
- **DEBUG**: Detailed flow information

### Metrics to Track
- Request rate (per endpoint)
- Response time (P50, P95, P99)
- Error rate
- Token usage (per user, per model)
- Database query performance
- Cache hit/miss ratio
- WebSocket connections

### Health Checks
```
GET /health
{
  "status": "healthy",
  "uptime": 123456,
  "database": "connected",
  "redis": "connected",
  "memory": "512MB/2GB",
  "cpu": "25%"
}
```

## Future Enhancements

1. **Local Model Support**: Run models locally (Ollama, llama.cpp)
2. **Multi-user Collaboration**: Real-time collaborative editing
3. **Plugin System**: Extensible architecture for custom tools
4. **Advanced Caching**: Smart caching of AI responses
5. **Metrics Dashboard**: Real-time usage analytics
6. **A/B Testing**: Compare different prompts/models
7. **Version Control**: Git integration for projects
8. **Export Formats**: More export options (ZIP, Git repo)

## Technology Decisions

### Why React?
- Large ecosystem, excellent tooling
- Component reusability
- Strong community support
- Virtual DOM for performance

### Why Express.js?
- Minimalist, flexible
- Large middleware ecosystem
- Well-documented
- Industry standard

### Why MongoDB?
- Flexible schema for evolving data models
- Excellent performance for document storage
- Built-in sharding and replication
- Good Node.js integration

### Why Redis?
- In-memory speed for caching
- Pub/sub for real-time features
- Simple data structures
- Great for rate limiting

---

**Last Updated**: 2024-01-15
**Version**: 2.0.0
**Maintainer**: AI Coder Pro Team
