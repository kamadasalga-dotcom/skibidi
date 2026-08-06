import logger from '../utils/logger.js';

class TreeService {
  /**
   * Extract code files from AI response
   */
  extractFiles(content) {
    const files = {};
    
    // Regex to match code blocks with optional filename
    // Matches: ```language\n// filename: path/to/file.ext\ncode```
    // Or: ```language\ncode```
    const codeBlockRegex = /```(\w+)?\s*\n(?:\/\/\s*filename:\s*(.+?)\s*\n)?([\s\S]*?)```/g;
    
    let match;
    let fileIndex = 1;

    while ((match = codeBlockRegex.exec(content)) !== null) {
      const language = match[1] || 'text';
      let filename = match[2]?.trim();
      const code = match[3].trim();

      // If no filename specified, try to extract from first line
      if (!filename) {
        const firstLine = code.split('\n')[0];
        const filenameMatch = firstLine.match(/(?:\/\/|#|\/\*)\s*(?:filename:)?\s*(.+?\.\w+)/i);
        
        if (filenameMatch) {
          filename = filenameMatch[1].trim();
        } else {
          // Generate filename based on language
          const ext = this.getExtensionForLanguage(language);
          filename = `file${fileIndex}.${ext}`;
          fileIndex++;
        }
      }

      // Clean filename (remove leading slashes, etc.)
      filename = filename.replace(/^[\/\\]+/, '');

      // Store file
      files[filename] = {
        content: code,
        language: language,
        size: code.length,
        lines: code.split('\n').length
      };

      logger.debug('File extracted', {
        filename,
        language,
        size: code.length,
        lines: code.split('\n').length
      });
    }

    if (Object.keys(files).length > 0) {
      logger.info(`Extracted ${Object.keys(files).length} file(s) from response`);
    }

    return files;
  }

  /**
   * Get file extension for programming language
   */
  getExtensionForLanguage(lang) {
    const extensionMap = {
      javascript: 'js',
      js: 'js',
      typescript: 'ts',
      ts: 'ts',
      python: 'py',
      py: 'py',
      java: 'java',
      cpp: 'cpp',
      'c++': 'cpp',
      c: 'c',
      csharp: 'cs',
      'c#': 'cs',
      go: 'go',
      rust: 'rs',
      php: 'php',
      ruby: 'rb',
      swift: 'swift',
      kotlin: 'kt',
      html: 'html',
      css: 'css',
      scss: 'scss',
      sql: 'sql',
      shell: 'sh',
      bash: 'sh',
      powershell: 'ps1',
      assembly: 'asm',
      asm: 'asm',
      lua: 'lua',
      r: 'r',
      dart: 'dart',
      scala: 'scala',
      json: 'json',
      yaml: 'yml',
      yml: 'yml',
      xml: 'xml',
      markdown: 'md',
      md: 'md',
      text: 'txt'
    };

    return extensionMap[lang.toLowerCase()] || 'txt';
  }

  /**
   * Build file tree structure from files
   */
  buildTreeStructure(files) {
    const tree = {
      type: 'folder',
      name: 'root',
      path: '',
      children: {}
    };

    Object.entries(files).forEach(([filepath, fileData]) => {
      const parts = filepath.split('/').filter(p => p);
      let current = tree;

      parts.forEach((part, index) => {
        if (index === parts.length - 1) {
          // It's a file
          current.children[part] = {
            type: 'file',
            name: part,
            path: filepath,
            ...fileData
          };
        } else {
          // It's a folder
          if (!current.children[part]) {
            current.children[part] = {
              type: 'folder',
              name: part,
              path: parts.slice(0, index + 1).join('/'),
              children: {}
            };
          }
          current = current.children[part];
        }
      });
    });

    return tree;
  }

  /**
   * Calculate tree statistics
   */
  calculateTreeStats(tree) {
    let folders = 0;
    let files = 0;
    let totalLines = 0;
    let totalSize = 0;
    const languages = new Set();

    const traverse = (node) => {
      if (node.type === 'folder') {
        folders++;
        Object.values(node.children).forEach(traverse);
      } else if (node.type === 'file') {
        files++;
        totalLines += node.lines || 0;
        totalSize += node.size || 0;
        if (node.language) languages.add(node.language);
      }
    };

    traverse(tree);

    return {
      folders: folders - 1, // Exclude root
      files,
      totalLines,
      totalSize,
      languages: Array.from(languages)
    };
  }

  /**
   * Flatten tree to file list
   */
  flattenTree(tree) {
    const files = [];

    const traverse = (node) => {
      if (node.type === 'file') {
        files.push({
          path: node.path,
          name: node.name,
          language: node.language,
          size: node.size,
          lines: node.lines
        });
      } else if (node.type === 'folder') {
        Object.values(node.children).forEach(traverse);
      }
    };

    traverse(tree);
    return files;
  }

  /**
   * Search files in tree
   */
  searchFiles(tree, searchTerm) {
    const results = [];
    const term = searchTerm.toLowerCase();

    const traverse = (node) => {
      if (node.type === 'file' && node.name.toLowerCase().includes(term)) {
        results.push(node);
      } else if (node.type === 'folder') {
        Object.values(node.children).forEach(traverse);
      }
    };

    traverse(tree);
    return results;
  }
}

export default new TreeService();
