# 🚀 AI Coder Pro - Ultra Advanced Code Generation System

> **Professional full-stack AI code generator with React frontend, Node.js backend, and sophisticated system prompts**

[![Version](https://img.shields.io/badge/version-2.0.0-blue.svg)](https://github.com/yourusername/ai-coder-pro)
[![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen.svg)](https://nodejs.org)
[![React](https://img.shields.io/badge/react-18.2.0-blue.svg)](https://reactjs.org)

## 🌟 Features

### 🎯 Core Capabilities
- **Multi-Model Support**: Nemotron Ultra 550B, Claude, GPT-4, Gemini, and more
- **Advanced System Prompts**: Ultra-sophisticated prompts optimized for code generation
- **Real-time Chat Interface**: WebSocket-powered instant communication
- **Project Tree Visualization**: Interactive file explorer with search and filtering
- **Unlimited Tokens**: Configure up to 200K tokens per request
- **Custom Prompts**: Create and save your own system prompts
- **Multi-Project Management**: Work on multiple projects simultaneously
- **Code Export**: Download projects as ZIP or JSON

### 🎨 Frontend Features
- **React 18 + Vite**: Lightning-fast development experience
- **Context API**: Efficient state management
- **Dark/Light Themes**: Beautiful, customizable themes
- **Responsive Design**: Works perfectly on all devices
- **Syntax Highlighting**: Code blocks with line numbers
- **Auto-save**: Never lose your work
- **Debug Console**: Built-in debugging tools

### ⚡ Backend Features
- **Express.js**: Fast, unopinionated web framework
- **MongoDB**: Flexible document database
- **JWT Authentication**: Secure user sessions
- **Rate Limiting**: Prevent API abuse
- **Error Handling**: Comprehensive error management
- **Logging**: Winston-powered logging system
- **Docker Support**: Easy deployment

## 📁 Project Structure

```
ai-coder-pro/
├── frontend/               # React frontend application
│   ├── public/            # Static assets
│   ├── src/
│   │   ├── components/    # React components
│   │   ├── contexts/      # React contexts
│   │   ├── hooks/         # Custom hooks
│   │   ├── services/      # API services
│   │   ├── styles/        # CSS/themes
│   │   └── utils/         # Utility functions
│   └── package.json
│
├── backend/               # Node.js backend API
│   ├── src/
│   │   ├── controllers/   # Request handlers
│   │   ├── routes/        # API routes
│   │   ├── services/      # Business logic
│   │   ├── middlewares/   # Express middlewares
│   │   ├── models/        # Database models
│   │   ├── config/        # Configuration
│   │   └── utils/         # Utilities
│   └── package.json
│
├── system_prompts/        # System prompt templates
│   ├── default/          # Default prompts
│   ├── custom/           # User custom prompts
│   └── templates/        # Prompt templates
│
├── models/               # Model configurations
│   ├── openrouter/      # OpenRouter configs
│   └── local/           # Local model configs
│
├── docs/                # Documentation
├── tests/               # Test suites
└── docker-compose.yml   # Docker configuration
```

## 🚀 Quick Start

### Prerequisites
- Node.js >= 18.0.0
- npm or yarn
- MongoDB (local or Atlas)
- OpenRouter API Key

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/yourusername/ai-coder-pro.git
cd ai-coder-pro
```

2. **Install dependencies**
```bash
# Install frontend dependencies
cd frontend
npm install

# Install backend dependencies
cd ../backend
npm install
```

3. **Configure environment variables**

Create `.env` files in both `frontend` and `backend` directories:

**frontend/.env**
```env
VITE_API_URL=http://localhost:3001
VITE_WS_URL=ws://localhost:3001
```

**backend/.env**
```env
PORT=3001
MONGODB_URI=mongodb://localhost:27017/ai-coder-pro
JWT_SECRET=your-super-secret-jwt-key
OPENROUTER_API_KEY=sk-or-v1-...
NODE_ENV=development
```

4. **Start the development servers**

```bash
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
cd frontend
npm run dev
```

5. **Open the app**
Navigate to `http://localhost:5173`

## 🐳 Docker Deployment

```bash
# Build and run with Docker Compose
docker-compose up -d

# View logs
docker-compose logs -f

# Stop containers
docker-compose down
```

## 📖 Usage Guide

### Creating a Project

1. Click the **"New Project"** button
2. Enter project name and description
3. Start chatting with AI

### Configuring Settings

1. Click the **Settings** icon (⚙️)
2. Add your OpenRouter API key
3. Select your preferred model
4. Adjust temperature and max tokens
5. Optionally add a custom system prompt
6. Save settings

### Generating Code

1. Select your preferred programming language
2. Type your request in the chat input
3. AI will generate code with proper structure
4. Files automatically appear in the project tree
5. Click files to view/edit content

### System Prompts

Located in `system_prompts/`:
- **default/**: Pre-built professional prompts
- **custom/user_prompts/**: Your custom prompts
- **templates/**: Prompt templates for different use cases

Example custom prompt:
```
You are a senior React developer specializing in TypeScript and Tailwind CSS.
Always use functional components with hooks, implement proper error boundaries,
and follow React best practices.
```

## 🔧 Configuration

### Models

Edit `models/openrouter/nemotron_3_ultra_config.json`:
```json
{
  "model": "nvidia/nemotron-3-ultra-550b-a55b:free",
  "max_tokens": 8192,
  "temperature": 0.7,
  "top_p": 0.95,
  "frequency_penalty": 0,
  "presence_penalty": 0
}
```

### System Prompts

Edit `system_prompts/default/system_prompt_v3.txt` to customize AI behavior.

## 🛠️ API Documentation

### Chat Endpoints

```
POST   /api/chat/send           # Send message to AI
GET    /api/chat/history/:id    # Get chat history
DELETE /api/chat/:id            # Delete chat
```

### Project Endpoints

```
POST   /api/projects            # Create project
GET    /api/projects            # List projects
GET    /api/projects/:id        # Get project
PUT    /api/projects/:id        # Update project
DELETE /api/projects/:id        # Delete project
```

### Settings Endpoints

```
GET    /api/settings            # Get settings
PUT    /api/settings            # Update settings
```

Full API documentation: [docs/api.md](docs/api.md)

## 🧪 Testing

```bash
# Run unit tests
npm run test

# Run integration tests
npm run test:integration

# Run with coverage
npm run test:coverage
```

## 📚 Documentation

- [Architecture Guide](docs/architecture.md)
- [API Reference](docs/api.md)
- [System Prompt Guide](docs/system_prompt_guide.md)

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **OpenRouter** - API platform
- **NVIDIA** - Nemotron Ultra model
- **React Team** - Amazing frontend framework
- **Express.js** - Excellent backend framework

## 📧 Support

- 📧 Email: support@ai-coder-pro.com
- 💬 Discord: [Join our community](https://discord.gg/ai-coder-pro)
- 🐛 Issues: [GitHub Issues](https://github.com/yourusername/ai-coder-pro/issues)

---

**Made with ❤️ by developers, for developers**

⭐ Star this repo if you find it useful!
