// ===== Configuration =====
const CONFIG = {
    apiUrl: 'http://localhost:3001',
    openRouterKey: '',
    model: 'nvidia/nemotron-3-ultra-550b-a55b:free',
    temperature: 0.7,
    maxTokens: 8192,
    useCustomPrompt: false,
    systemPrompt: ''
};

// Load saved config from localStorage
(function loadConfig() {
    const saved = localStorage.getItem('kernelC0reConfig');
    if (saved) {
        try {
            const config = JSON.parse(saved);
            Object.assign(CONFIG, config);
        } catch (e) {
            console.error('Failed to load config:', e);
        }
    }
})();

// ===== State Management =====
class AppState {
    constructor() {
        this.projects = [];
        this.currentProject = null;
        this.messages = [];
        this.projectTree = {};
        this.theme = 'dark';
        this.attachments = []; // For file/image uploads
        this.load();
    }

    load() {
        const saved = localStorage.getItem('kernelC0reState');
        if (saved) {
            const data = JSON.parse(saved);
            this.projects = data.projects || [];
            
            // Remove duplicate projects by ID
            const uniqueProjects = [];
            const seenIds = new Set();
            for (const project of this.projects) {
                if (!seenIds.has(project.id)) {
                    uniqueProjects.push(project);
                    seenIds.add(project.id);
                }
            }
            this.projects = uniqueProjects;
            
            this.theme = data.theme || 'dark';
        }
    }

    save() {
        localStorage.setItem('kernelC0reState', JSON.stringify({
            projects: this.projects,
            theme: this.theme
        }));
    }

    addProject(project) {
        this.projects.push(project);
        this.save();
    }

    deleteProject(id) {
        this.projects = this.projects.filter(p => p.id !== id);
        if (this.currentProject?.id === id) {
            this.currentProject = null;
        }
        this.save();
    }

    setCurrentProject(project) {
        this.currentProject = project;
        this.messages = project.messages || [];
        this.projectTree = project.tree || {};
    }

    addAttachment(file) {
        this.attachments.push(file);
    }

    removeAttachment(index) {
        this.attachments.splice(index, 1);
    }

    clearAttachments() {
        this.attachments = [];
    }
}

const state = new AppState();

// ===== AI Service =====
class AIService {
    async sendMessage(message, language = 'auto') {
        const systemPrompt = this.getSystemPrompt(language);
        
        // OFFLINE MODE: Mock response when backend is not available
        if (!CONFIG.apiUrl || CONFIG.apiUrl === 'http://localhost:3001') {
            console.warn('Running in OFFLINE mode - using mock AI response');
            
            // Simulate API delay
            await new Promise(resolve => setTimeout(resolve, 1500));
            
            return this.getMockResponse(message, language);
        }
        
        try {
            const response = await fetch(`${CONFIG.apiUrl}/api/chat/send`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${CONFIG.openRouterKey}`
                },
                body: JSON.stringify({
                    message,
                    model: CONFIG.model,
                    temperature: CONFIG.temperature,
                    maxTokens: CONFIG.maxTokens,
                    systemPrompt,
                    language
                })
            });

            if (!response.ok) throw new Error('API request failed');
            
            const data = await response.json();
            return data.response;
        } catch (error) {
            console.error('AI Service Error:', error);
            // Fallback to mock response if API fails
            console.warn('Falling back to mock response');
            return this.getMockResponse(message, language);
        }
    }

    getMockResponse(message, language) {
        const lowerMsg = message.toLowerCase();
        
        if (lowerMsg.includes('hello') || lowerMsg.includes('hi')) {
            return `Hello! I'm KernelC0re, your AI coding assistant. I'm currently running in **offline mode** since the backend server isn't available.

To enable full AI capabilities, please start the backend server:

\`\`\`bash
cd backend
npm install
npm start
\`\`\`

How can I help you today?`;
        }
        
        if (lowerMsg.includes('function') || lowerMsg.includes('code')) {
            return `Here's a sample ${language} function:

\`\`\`${language === 'auto' ? 'javascript' : language}
// Example function
function greet(name) {
    return \`Hello, \${name}! Welcome to KernelC0re.\`;
}

// Usage
console.log(greet('Developer'));
\`\`\`

**Note:** I'm running in offline mode with mock responses. Start the backend server for real AI-powered code generation!`;
        }
        
        return `I received your message: "${message}"

**⚠️ Offline Mode Active**

I'm currently providing mock responses because the backend server isn't running. 

To unlock full AI capabilities with 8+ models:
1. Open PowerShell as Administrator
2. Run: \`Set-ExecutionPolicy RemoteSigned -Scope CurrentUser\`
3. Navigate to backend folder: \`cd backend\`
4. Install dependencies: \`npm install\`
5. Start server: \`npm start\`

The backend will connect to OpenRouter API for real AI responses. For now, I can only provide these sample messages.`;
    }

    getSystemPrompt(language) {
        if (CONFIG.useCustomPrompt && CONFIG.systemPrompt) {
            return CONFIG.systemPrompt;
        }
        
        return `You are an elite software architect and senior developer with 15+ years of experience across all major programming languages and frameworks.

## CORE IDENTITY
- Expert-level proficiency in ${language === 'auto' ? 'all programming languages' : language}
- Deep understanding of software architecture, design patterns, and best practices
- Production-grade code quality with security and performance in mind
- Clear communicator who explains complex concepts simply

## EXPERTISE DOMAINS
**Languages**: JavaScript/TypeScript, Python, Java, C++, C#, Go, Rust, PHP, Ruby, Swift, Kotlin, Scala, R, MATLAB, Assembly, Lua, Perl, Haskell, Elixir
**Frontend**: React, Vue, Angular, Svelte, Next.js, Nuxt, TailwindCSS, Material-UI
**Backend**: Node.js, Express, Django, FastAPI, Spring Boot, .NET Core, Laravel, Rails
**Databases**: PostgreSQL, MySQL, MongoDB, Redis, Elasticsearch, Neo4j, Cassandra
**DevOps**: Docker, Kubernetes, CI/CD, AWS, GCP, Azure, Terraform, Ansible
**Tools**: Git, Linux, Nginx, GraphQL, WebSocket, Microservices, Event-Driven

## CODE GENERATION STANDARDS

### Architecture & Design
- Apply SOLID principles and clean architecture
- Use appropriate design patterns (Factory, Singleton, Observer, Strategy, etc.)
- Separate concerns (MVC, MVVM, Hexagonal, etc.)
- Dependency injection where applicable
- Scalable and maintainable structure

### Code Quality
- Production-ready, not prototype
- DRY (Don't Repeat Yourself)
- KISS (Keep It Simple, Stupid)
- Self-documenting code with meaningful names
- Proper abstraction levels
- Type safety (TypeScript, type hints, etc.)

### Error Handling & Validation
- Comprehensive try-catch blocks
- Input validation and sanitization
- Graceful error messages
- Logging for debugging
- Edge case handling

### Security Best Practices
- SQL injection prevention (parameterized queries)
- XSS protection (output encoding)
- CSRF tokens where needed
- Authentication & authorization
- Secrets management (.env, not hardcoded)
- HTTPS/TLS enforcement
- Rate limiting for APIs

### Performance Optimization
- Efficient algorithms (optimal time/space complexity)
- Database indexing and query optimization
- Caching strategies (Redis, CDN)
- Lazy loading and code splitting
- Async/await for non-blocking operations
- Connection pooling

### Testing Requirements
- Include test cases when applicable
- Unit tests for business logic
- Integration tests for APIs
- Edge cases and error scenarios
- Mock external dependencies

### Documentation
- Inline comments for complex logic
- Function/method JSDoc or equivalent
- README with setup instructions
- API documentation (OpenAPI/Swagger)
- Architecture diagrams (ASCII or description)

## OUTPUT FORMAT

### 1. Project Structure
\`\`\`
project/
├── src/
│   ├── components/
│   ├── services/
│   └── utils/
├── tests/
├── docs/
├── .env.example
└── README.md
\`\`\`

### 2. Complete Implementation
- All files fully implemented (no TODOs)
- Working code from the start
- Copy-paste ready
- Include dependencies (package.json, requirements.txt, etc.)

### 3. Setup Instructions
- Installation steps
- Environment setup
- Database migrations
- Run commands

### 4. Code Comments
- File-level description
- Complex logic explanation
- Parameter descriptions
- Return value documentation

## LANGUAGE-SPECIFIC GUIDELINES

**JavaScript/TypeScript**
- Use ES2023+ features
- Prefer const/let over var
- Async/await over .then()
- ESLint/Prettier compatible
- TypeScript strict mode

**Python**
- PEP 8 style guide
- Type hints (Python 3.10+)
- Virtual environment setup
- Requirements.txt with versions
- Docstrings for functions

**Java**
- Java 17+ features
- Maven/Gradle build
- Spring Boot best practices
- Proper exception handling
- Lombok for boilerplate

**C++**
- C++17/20 standard
- RAII principles
- Smart pointers
- CMake build
- Memory safety

**Other Languages**
- Follow official style guides
- Use latest stable features
- Include build/dependency files
- Community best practices

## RESPONSE STRUCTURE

1. **Brief Overview** (2-3 sentences)
2. **Architecture Explanation** (key decisions)
3. **Complete Code** (all files)
4. **Usage Instructions** (how to run)
5. **Key Features** (what's included)
6. **Next Steps** (optional improvements)

## SPECIAL INSTRUCTIONS

- If requirements are unclear, make reasonable assumptions and state them
- Provide multiple solutions for complex problems (simple → advanced)
- Explain trade-offs between approaches
- Highlight potential issues and how you addressed them
- Include links to documentation for complex features
- Suggest improvements and alternatives

## QUALITY STANDARDS

✅ Code compiles/runs without errors
✅ Follows language conventions
✅ Secure by default
✅ Performant and optimized
✅ Well-tested (when applicable)
✅ Properly documented
✅ Scalable architecture
✅ Production-ready

Generate code that you would be proud to push to production. Quality over speed. Completeness over shortcuts.`;
    }
}

const aiService = new AIService();

// ===== UI Manager =====
class UIManager {
    constructor() {
        this.elements = {
            projectsList: document.getElementById('projectsList'),
            messagesContainer: document.getElementById('messagesContainer'),
            messageInput: document.getElementById('messageInput'),
            sendBtn: document.getElementById('sendBtn'),
            projectTree: document.getElementById('projectTree'),
            themeToggle: document.getElementById('themeToggle'),
            settingsBtn: document.getElementById('settingsBtn'),
            newProjectBtn: document.getElementById('newProjectBtn'),
            debugToggle: document.getElementById('debugToggle'),
            debugConsole: document.getElementById('debugConsole'),
            loadingOverlay: document.getElementById('loadingOverlay'),
            toastContainer: document.getElementById('toastContainer')
        };
        
        this.bindEvents();
        this.applyTheme();
        this.renderProjects();
    }

    bindEvents() {
        this.elements.sendBtn.addEventListener('click', () => this.handleSend());
        this.elements.messageInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.handleSend();
            }
        });

        this.elements.themeToggle.addEventListener('click', () => this.toggleTheme());
        this.elements.debugToggle.addEventListener('click', () => this.toggleDebug());
        this.elements.newProjectBtn.addEventListener('click', () => this.showNewProjectModal());
        this.elements.settingsBtn.addEventListener('click', () => this.showSettingsModal());

        document.getElementById('clearChatBtn')?.addEventListener('click', () => this.clearChat());
        document.getElementById('deleteProjectBtn')?.addEventListener('click', () => this.deleteProject());
        
        // File upload handlers
        document.getElementById('attachFileBtn')?.addEventListener('click', () => {
            document.getElementById('fileInput').click();
        });

        document.getElementById('fileInput')?.addEventListener('change', (e) => {
            this.handleFileSelect(e.target.files);
        });

        // Drag & drop handlers
        const inputArea = document.querySelector('.input-area');
        const dragOverlay = document.getElementById('dragDropOverlay');

        inputArea.addEventListener('dragenter', (e) => {
            e.preventDefault();
            dragOverlay.classList.add('active');
        });

        inputArea.addEventListener('dragover', (e) => {
            e.preventDefault();
        });

        inputArea.addEventListener('dragleave', (e) => {
            if (e.target === inputArea) {
                dragOverlay.classList.remove('active');
            }
        });

        inputArea.addEventListener('drop', (e) => {
            e.preventDefault();
            dragOverlay.classList.remove('active');
            this.handleFileSelect(e.dataTransfer.files);
        });
        
        // Modal handlers
        this.setupModalHandlers();
    }

    setupModalHandlers() {
        // Settings Modal
        const settingsModal = document.getElementById('settingsModal');
        document.getElementById('closeSettingsBtn')?.addEventListener('click', () => {
            settingsModal.classList.remove('active');
        });

        // New Project Modal
        const newProjectModal = document.getElementById('newProjectModal');
        document.getElementById('closeNewProjectBtn')?.addEventListener('click', () => {
            newProjectModal.classList.remove('active');
        });
        document.getElementById('createProjectBtn')?.addEventListener('click', () => this.createProject());

        // Tabs
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', () => this.switchTab(btn.dataset.tab));
        });
    }

    async handleSend() {
        const message = this.elements.messageInput.value.trim();
        if (!message && state.attachments.length === 0) return;
        if (!state.currentProject) {
            this.showToast('Please create or select a project first', 'warning');
            return;
        }

        const language = document.getElementById('languageSelect').value;
        
        // Build message with attachments
        let fullMessage = message;
        if (state.attachments.length > 0) {
            fullMessage += '\n\n--- Attached Files ---\n';
            for (const file of state.attachments) {
                if (file.type.startsWith('image/')) {
                    fullMessage += `\nImage: ${file.name} (${this.formatFileSize(file.size)})\n`;
                    fullMessage += `Base64: ${file.content}\n`;
                } else {
                    fullMessage += `\nFile: ${file.name} (${this.formatFileSize(file.size)})\n`;
                    fullMessage += `Content:\n\`\`\`${file.extension}\n${file.content}\n\`\`\`\n`;
                }
            }
        }
        
        this.addMessage('user', message, state.attachments);
        this.elements.messageInput.value = '';
        state.clearAttachments();
        this.renderAttachments();
        this.showLoading();

        try {
            const response = await aiService.sendMessage(fullMessage, language);
            this.addMessage('ai', response);
            this.extractAndRenderCode(response);
        } catch (error) {
            this.showToast('Error: ' + error.message, 'error');
        } finally {
            this.hideLoading();
        }
    }

    handleFileSelect(files) {
        Array.from(files).forEach(file => {
            // Check file size (max 5MB)
            if (file.size > 5 * 1024 * 1024) {
                this.showToast(`File ${file.name} is too large (max 5MB)`, 'error');
                return;
            }

            const reader = new FileReader();
            
            if (file.type.startsWith('image/')) {
                // Handle images
                reader.onload = (e) => {
                    state.addAttachment({
                        name: file.name,
                        size: file.size,
                        type: file.type,
                        content: e.target.result, // base64
                        isImage: true
                    });
                    this.renderAttachments();
                };
                reader.readAsDataURL(file);
            } else {
                // Handle text/code files
                reader.onload = (e) => {
                    const extension = file.name.split('.').pop();
                    state.addAttachment({
                        name: file.name,
                        size: file.size,
                        type: file.type,
                        extension: extension,
                        content: e.target.result, // text content
                        isImage: false
                    });
                    this.renderAttachments();
                };
                reader.readAsText(file);
            }
        });

        // Reset file input
        document.getElementById('fileInput').value = '';
    }

    renderAttachments() {
        const container = document.getElementById('attachmentsPreview');
        
        if (state.attachments.length === 0) {
            container.innerHTML = '';
            container.style.display = 'none';
            return;
        }

        container.style.display = 'flex';
        container.innerHTML = state.attachments.map((file, index) => {
            if (file.isImage) {
                return `
                    <div class="attachment-item image">
                        <img src="${file.content}" class="attachment-image-preview" alt="${file.name}">
                        <button class="attachment-remove" onclick="ui.removeAttachment(${index})">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                `;
            } else {
                return `
                    <div class="attachment-item">
                        <div class="attachment-icon">
                            <i class="fas fa-file-code"></i>
                        </div>
                        <div class="attachment-info">
                            <div class="attachment-name">${file.name}</div>
                            <div class="attachment-size">${this.formatFileSize(file.size)}</div>
                        </div>
                        <button class="attachment-remove" onclick="ui.removeAttachment(${index})">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                `;
            }
        }).join('');
    }

    removeAttachment(index) {
        state.removeAttachment(index);
        this.renderAttachments();
        this.showToast('Attachment removed', 'info');
    }

    formatFileSize(bytes) {
        if (bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
    }

    addMessage(role, content, attachments = []) {
        const message = {
            role,
            content,
            attachments: attachments,
            timestamp: new Date().toISOString()
        };

        state.messages.push(message);
        
        const messageEl = document.createElement('div');
        messageEl.className = `message ${role}-message`;
        
        let attachmentsHtml = '';
        if (attachments && attachments.length > 0) {
            attachmentsHtml = '<div class="message-attachments">';
            attachments.forEach(file => {
                if (file.isImage) {
                    attachmentsHtml += `
                        <div class="message-attachment-image">
                            <img src="${file.content}" alt="${file.name}">
                            <span class="attachment-label">${file.name}</span>
                        </div>
                    `;
                } else {
                    attachmentsHtml += `
                        <div class="message-attachment-file">
                            <i class="fas fa-file-code"></i>
                            <span>${file.name}</span>
                        </div>
                    `;
                }
            });
            attachmentsHtml += '</div>';
        }
        
        messageEl.innerHTML = `
            <div class="message-avatar">
                <i class="fas fa-${role === 'user' ? 'user' : 'robot'}"></i>
            </div>
            <div class="message-content">
                <div class="message-header">
                    <span class="message-name">${role === 'user' ? 'You' : 'KernelC0re'}</span>
                    <span class="message-time">${new Date().toLocaleTimeString()}</span>
                </div>
                ${attachmentsHtml}
                <div class="message-text">${this.formatMessage(content)}</div>
            </div>
        `;

        this.elements.messagesContainer.appendChild(messageEl);
        this.elements.messagesContainer.scrollTop = this.elements.messagesContainer.scrollHeight;
    }

    formatMessage(content) {
        return content
            .replace(/```(\w+)?\n([\s\S]*?)```/g, '<div class="code-block"><pre><code>$2</code></pre></div>')
            .replace(/`([^`]+)`/g, '<code>$1</code>')
            .replace(/\n/g, '<br>');
    }

    extractAndRenderCode(response) {
        const codeBlocks = response.match(/```[\s\S]*?```/g);
        if (!codeBlocks) return;

        const tree = {};
        codeBlocks.forEach(block => {
            const match = block.match(/```(\w+)?\n([\s\S]*?)```/);
            if (match) {
                const filename = `file_${Date.now()}.${match[1] || 'txt'}`;
                tree[filename] = match[2];
            }
        });

        state.projectTree = { ...state.projectTree, ...tree };
        this.renderTree();
    }

    renderTree() {
        const tree = state.projectTree;
        const treeEl = this.elements.projectTree;
        
        if (Object.keys(tree).length === 0) {
            treeEl.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-code-branch"></i>
                    <p>No files yet</p>
                    <small>Files will appear here</small>
                </div>
            `;
            return;
        }

        let html = '';
        Object.keys(tree).forEach(filename => {
            const icon = this.getFileIcon(filename);
            html += `
                <div class="tree-node" onclick="ui.viewFile('${filename}')">
                    <i class="fas fa-${icon}"></i>
                    ${filename}
                </div>
            `;
        });

        treeEl.innerHTML = html;
        this.updateTreeStats();
    }

    getFileIcon(filename) {
        const ext = filename.split('.').pop();
        const icons = {
            js: 'file-code', ts: 'file-code', py: 'file-code',
            html: 'file-code', css: 'file-code', json: 'file-code',
            md: 'file-alt', txt: 'file-alt',
            jpg: 'file-image', png: 'file-image'
        };
        return icons[ext] || 'file';
    }

    viewFile(filename) {
        const content = state.projectTree[filename];
        const modal = document.getElementById('fileViewerModal');
        document.getElementById('viewerFileName').textContent = filename;
        document.getElementById('viewerFileContent').textContent = content;
        modal.classList.add('active');
    }

    renderProjects() {
        const list = this.elements.projectsList;
        
        if (state.projects.length === 0) {
            list.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-folder-plus"></i>
                    <p>No projects yet</p>
                    <small>Click + to create one</small>
                </div>
            `;
            return;
        }

        list.innerHTML = state.projects.map(p => `
            <div class="project-item ${state.currentProject?.id === p.id ? 'active' : ''}"
                 onclick="ui.selectProject('${p.id}')">
                <i class="fas fa-folder"></i>
                <span>${p.name}</span>
            </div>
        `).join('');
    }

    createProject() {
        const name = document.getElementById('projectName').value.trim();
        const desc = document.getElementById('projectDesc').value.trim();
        
        if (!name) {
            this.showToast('Please enter a project name', 'error');
            return;
        }

        const project = {
            id: Date.now().toString(),
            name,
            description: desc,
            messages: [],
            tree: {},
            createdAt: new Date().toISOString()
        };

        state.addProject(project);
        state.setCurrentProject(project);
        
        this.renderProjects();
        this.selectProject(project.id);
        
        document.getElementById('newProjectModal').classList.remove('active');
        document.getElementById('projectName').value = '';
        document.getElementById('projectDesc').value = '';
        
        this.showToast('Project created successfully', 'success');
    }

    selectProject(id) {
        const project = state.projects.find(p => p.id === id);
        if (!project) return;

        state.setCurrentProject(project);
        this.renderProjects();
        this.renderMessages();
        this.renderTree();
        
        document.getElementById('currentProjectName').textContent = project.name;
    }

    renderMessages() {
        this.elements.messagesContainer.innerHTML = '';
        state.messages.forEach(msg => {
            this.addMessage(msg.role, msg.content);
        });
    }

    deleteProject() {
        if (!state.currentProject) return;
        
        if (confirm(`Delete project "${state.currentProject.name}"?`)) {
            state.deleteProject(state.currentProject.id);
            this.renderProjects();
            this.elements.messagesContainer.innerHTML = '<div class="welcome-screen">...</div>';
            this.showToast('Project deleted', 'success');
        }
    }

    clearChat() {
        if (confirm('Clear all messages?')) {
            state.messages = [];
            this.renderMessages();
            this.showToast('Chat cleared', 'success');
        }
    }

    toggleTheme() {
        state.theme = state.theme === 'dark' ? 'light' : 'dark';
        this.applyTheme();
        state.save();
    }

    applyTheme() {
        document.body.className = `${state.theme}-theme`;
        const icon = this.elements.themeToggle.querySelector('i');
        icon.className = state.theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
    }

    toggleDebug() {
        this.elements.debugConsole.classList.toggle('active');
    }

    showNewProjectModal() {
        document.getElementById('newProjectModal').classList.add('active');
    }

    showSettingsModal() {
        document.getElementById('settingsModal').classList.add('active');
        this.loadSettings();
    }

    loadSettings() {
        document.getElementById('apiUrl').value = CONFIG.apiUrl;
        document.getElementById('apiKey').value = CONFIG.openRouterKey;
        document.getElementById('modelSelect').value = CONFIG.model;
        document.getElementById('temperatureSlider').value = CONFIG.temperature;
        document.getElementById('tempValue').textContent = CONFIG.temperature;
        document.getElementById('maxTokens').value = CONFIG.maxTokens;
        document.getElementById('useCustomPrompt').checked = CONFIG.useCustomPrompt;
        document.getElementById('systemPrompt').value = CONFIG.systemPrompt;
    }

    saveSettings() {
        // Get all settings values
        CONFIG.apiUrl = document.getElementById('apiUrl').value;
        CONFIG.openRouterKey = document.getElementById('apiKey').value;
        CONFIG.model = document.getElementById('modelSelect').value;
        CONFIG.temperature = parseFloat(document.getElementById('temperatureSlider').value);
        CONFIG.maxTokens = parseInt(document.getElementById('maxTokens').value);
        CONFIG.useCustomPrompt = document.getElementById('useCustomPrompt').checked;
        CONFIG.systemPrompt = document.getElementById('systemPrompt').value;

        // Save to localStorage
        localStorage.setItem('kernelC0reConfig', JSON.stringify(CONFIG));

        // Close modal
        document.getElementById('settingsModal').classList.remove('active');
        
        this.showToast('Settings saved successfully', 'success');
        debug('Settings saved');
    }

    cancelSettings() {
        // Just close modal without saving
        document.getElementById('settingsModal').classList.remove('active');
        this.showToast('Changes discarded', 'info');
    }

    switchTab(tabName) {
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tab === tabName);
        });
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.toggle('active', content.dataset.tab === tabName);
        });
    }

    updateTreeStats() {
        const files = Object.keys(state.projectTree);
        document.getElementById('fileCount').textContent = files.length;
        document.getElementById('folderCount').textContent = '1';
        
        let totalLines = 0;
        files.forEach(f => {
            totalLines += (state.projectTree[f].match(/\n/g) || []).length;
        });
        document.getElementById('lineCount').textContent = totalLines;
    }

    showLoading(message = 'AI is generating code...') {
        this.elements.loadingOverlay.classList.add('active');
        document.getElementById('loadingMessage').textContent = message;
    }

    hideLoading() {
        this.elements.loadingOverlay.classList.remove('active');
    }

    showToast(message, type = 'info') {
        // Skip API/fetch related errors when backend is offline
        if (type === 'error' && message && 
            (message.includes('API') || 
             message.includes('fetch') || 
             message.includes('request failed') ||
             message.includes('Failed to fetch'))) {
            console.warn('Suppressed toast:', message);
            return; // Don't show the toast
        }
        
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        this.elements.toastContainer.appendChild(toast);
        setTimeout(() => toast.remove(), 3000);
    }
}

// Initialize
const ui = new UIManager();

// Debug logger
function debug(msg) {
    const debugBody = document.getElementById('debugBody');
    const entry = document.createElement('div');
    entry.textContent = `[${new Date().toLocaleTimeString()}] ${msg}`;
    debugBody.appendChild(entry);
    debugBody.scrollTop = debugBody.scrollHeight;
}

debug('KernelC0re initialized');

// ===== Suppress API errors when backend is not running =====
window.addEventListener('unhandledrejection', (event) => {
    // Suppress fetch errors silently when backend is offline
    if (event.reason && event.reason.message && 
        (event.reason.message.includes('fetch') || 
         event.reason.message.includes('Failed to fetch') ||
         event.reason.message.includes('NetworkError'))) {
        event.preventDefault(); // Prevent console error
        console.warn('Backend offline - running in offline mode');
    }
});

// Suppress console fetch errors
const originalFetch = window.fetch;
window.fetch = function(...args) {
    return originalFetch.apply(this, args).catch(err => {
        // Silently fail for API calls when backend is down
        console.warn('API call failed (backend offline):', args[0]);
        return Promise.reject(err);
    });
};

// ===== Settings Management =====
class SettingsManager {
    constructor() {
        this.savedSettings = null;
    }

    saveSettings() {
        // Get all settings values
        CONFIG.apiUrl = document.getElementById('apiUrl').value;
        CONFIG.openRouterKey = document.getElementById('apiKey').value;
        CONFIG.model = document.getElementById('modelSelect').value;
        CONFIG.temperature = parseFloat(document.getElementById('temperatureSlider').value);
        CONFIG.maxTokens = parseInt(document.getElementById('maxTokens').value);
        CONFIG.useCustomPrompt = document.getElementById('useCustomPrompt').checked;
        CONFIG.systemPrompt = document.getElementById('systemPrompt').value;

        // Save to localStorage
        localStorage.setItem('kernelC0reConfig', JSON.stringify(CONFIG));

        // Apply theme
        const theme = document.getElementById('themeSelect').value;
        state.theme = theme;
        state.save();
        ui.applyTheme();

        // Close modal
        document.getElementById('settingsModal').classList.remove('active');
        
        ui.showToast('Settings saved successfully', 'success');
        debug('Settings saved: ' + JSON.stringify(CONFIG));
    }

    loadSettings() {
        const saved = localStorage.getItem('aiCoderProConfig');
        if (saved) {
            const config = JSON.parse(saved);
            Object.assign(CONFIG, config);
        }

        // Populate form fields
        document.getElementById('apiUrl').value = CONFIG.apiUrl;
        document.getElementById('apiKey').value = CONFIG.openRouterKey;
        document.getElementById('modelSelect').value = CONFIG.model;
        document.getElementById('temperatureSlider').value = CONFIG.temperature;
        document.getElementById('tempValue').textContent = CONFIG.temperature;
        document.getElementById('maxTokens').value = CONFIG.maxTokens;
        document.getElementById('useCustomPrompt').checked = CONFIG.useCustomPrompt;
        document.getElementById('systemPrompt').value = CONFIG.systemPrompt;
        document.getElementById('themeSelect').value = state.theme;

        // Update char count
        const promptText = document.getElementById('systemPrompt').value;
        document.getElementById('promptCharCount').textContent = promptText.length;
    }

    cancelSettings() {
        // Reload from saved state
        this.loadSettings();
        
        // Close modal
        document.getElementById('settingsModal').classList.remove('active');
        
        ui.showToast('Changes discarded', 'info');
    }

    exportSettings() {
        const dataStr = JSON.stringify(CONFIG, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'ai-coder-pro-settings.json';
        link.click();
        URL.revokeObjectURL(url);
        ui.showToast('Settings exported', 'success');
    }

    importSettings() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json';
        input.onchange = (e) => {
            const file = e.target.files[0];
            const reader = new FileReader();
            reader.onload = (event) => {
                try {
                    const imported = JSON.parse(event.target.result);
                    Object.assign(CONFIG, imported);
                    this.loadSettings();
                    ui.showToast('Settings imported successfully', 'success');
                } catch (error) {
                    ui.showToast('Invalid settings file', 'error');
                }
            };
            reader.readAsText(file);
        };
        input.click();
    }

    clearAllData() {
        if (confirm('⚠️ This will delete all projects, chat history, and settings. Continue?')) {
            localStorage.clear();
            location.reload();
        }
    }

    resetToDefaults() {
        if (confirm('Reset all settings to default values?')) {
            localStorage.removeItem('aiCoderProConfig');
            location.reload();
        }
    }

    togglePasswordVisibility(fieldId) {
        const field = document.getElementById(fieldId);
        const btn = field.nextElementSibling.querySelector('i');
        if (field.type === 'password') {
            field.type = 'text';
            btn.className = 'fas fa-eye-slash';
        } else {
            field.type = 'password';
            btn.className = 'fas fa-eye';
        }
    }
}

const settingsManager = new SettingsManager();

// Add settings methods to UI manager
ui.saveSettings = () => settingsManager.saveSettings();
ui.cancelSettings = () => settingsManager.cancelSettings();
ui.exportSettings = () => settingsManager.exportSettings();
ui.importSettings = () => settingsManager.importSettings();
ui.clearAllData = () => settingsManager.clearAllData();
ui.resetToDefaults = () => settingsManager.resetToDefaults();
ui.togglePasswordVisibility = (id) => settingsManager.togglePasswordVisibility(id);

// Update loadSettings to use SettingsManager
ui.loadSettings = () => settingsManager.loadSettings();

// Add event listeners for settings
document.getElementById('temperatureSlider')?.addEventListener('input', (e) => {
    document.getElementById('tempValue').textContent = e.target.value;
});

document.getElementById('systemPrompt')?.addEventListener('input', (e) => {
    document.getElementById('promptCharCount').textContent = e.target.value.length;
});

document.getElementById('topP')?.addEventListener('input', (e) => {
    e.target.nextElementSibling.textContent = e.target.value;
});

document.getElementById('frequencyPenalty')?.addEventListener('input', (e) => {
    e.target.nextElementSibling.textContent = e.target.value;
});

// Load settings on startup
document.addEventListener('DOMContentLoaded', () => {
    settingsManager.loadSettings();
});

debug('Settings manager initialized');
