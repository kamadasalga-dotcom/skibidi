const Templates = {
  webapp: {
    label: 'Web App',
    icon: '🌐',
    prompt: 'Build a complete web application with HTML, CSS, and JavaScript. Include: responsive layout, navigation, main content area, and interactive features.',
  },
  restapi: {
    label: 'REST API',
    icon: '⚡',
    prompt: 'Build a complete REST API with Node.js and Express. Include: routes, controllers, middleware, error handling, input validation, and proper HTTP status codes.',
  },
  react: {
    label: 'React App',
    icon: '⚛️',
    prompt: 'Build a complete React application. Include: components, hooks, state management, routing, and proper folder structure.',
  },
  cli: {
    label: 'CLI Tool',
    icon: '💻',
    prompt: 'Build a command-line tool. Include: argument parsing, help text, input validation, error handling, and colored output.',
  },
  crud: {
    label: 'CRUD App',
    icon: '🗄️',
    prompt: 'Build a complete CRUD application with database integration. Include: create, read, update, delete operations, data validation, and error handling.',
  },
  auth: {
    label: 'Auth System',
    icon: '🔐',
    prompt: 'Build a complete authentication system. Include: registration, login, logout, JWT tokens, password hashing, refresh tokens, and protected routes.',
  },
  scraper: {
    label: 'Web Scraper',
    icon: '🕷️',
    prompt: 'Build a web scraper. Include: HTTP requests, HTML parsing, data extraction, rate limiting, error handling, and output to JSON/CSV.',
  },
  chatbot: {
    label: 'Chatbot',
    icon: '🤖',
    prompt: 'Build a chatbot application. Include: conversation flow, intent detection, response generation, session management, and a clean chat UI.',
  },
};

export function getTemplates() {
  return Templates;
}

export function getTemplatePrompt(key) {
  return Templates[key]?.prompt || '';
}

export default Templates;
