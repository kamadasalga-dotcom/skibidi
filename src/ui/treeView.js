import FileManager from '../utils/fileManager.js';

const FILE_ICONS = {
  js: '📄', mjs: '📄', cjs: '📄',
  ts: '📘', tsx: '📘', jsx: '📄',
  py: '🐍', java: '☕', cs: '💠', cpp: '⚙️', c: '⚙️',
  go: '🐹', rs: '🦀', php: '🐘', rb: '💎', swift: '🦅',
  kt: '📱', html: '🌐', css: '🎨', scss: '🎨', sass: '🎨',
  json: '{}', yml: '📋', yaml: '📋', toml: '📋',
  sql: '🗄️', sh: '⚡', bash: '⚡', zsh: '⚡',
  md: '📝', txt: '📝', env: '🔑', gitignore: '🚫',
  dockerfile: '🐳', lock: '🔒', svg: '🖼️',
  png: '🖼️', jpg: '🖼️', gif: '🖼️', ico: '🖼️',
  graphql: '◈', proto: '📦', vue: '💚', svelte: '🔶',
};

const LANG_COLORS = {
  javascript: '#f7df1e', typescript: '#3178c6', python: '#3572a5',
  java: '#b07219', csharp: '#239120', cpp: '#f34b7d', c: '#555555',
  go: '#00add8', rust: '#dea584', php: '#4f5d95', ruby: '#701516',
  html: '#e34c26', css: '#563d7c', scss: '#c6538c', json: '#8bc34a',
  markdown: '#083fa1', bash: '#89e051', sql: '#e38c00', yaml: '#cb171e',
  dockerfile: '#384d54', text: '#6b7280',
};

export class TreeView {
  constructor(container) {
    this.container = container;
    this.expandedFolders = new Set();
    this.selectedPath = null;
    this.onFileSelect = null;
    this.searchQuery = '';
    this._contextMenu = null;
    this._render();
    this._setupContextMenuDismiss();
  }

  setTree(treeData) {
    const scrollTop = this.container.scrollTop;
    this._render(treeData);
    this.container.scrollTop = scrollTop;
  }

  setActive(path) {
    this.selectedPath = path;
    this.container.querySelectorAll('.tree-item').forEach(el => {
      el.classList.toggle('active', el.dataset.path === path);
    });
    this._scrollToActive();
  }

  setSearch(query) {
    this.searchQuery = query.toLowerCase().trim();
    if (this.searchQuery) {
      for (const node of FileManager.getAllFiles()) {
        const parts = node.path.split('/');
        let p = '';
        for (let i = 0; i < parts.length - 1; i++) {
          p = p ? `${p}/${parts[i]}` : parts[i];
          this.expandedFolders.add(p);
        }
      }
    }
    this._render(FileManager.getTree());
  }

  _render(treeData) {
    if (!treeData) treeData = FileManager.getTree();

    this.container.innerHTML = '';

    this.container.appendChild(this._createHeader(treeData));

    if (!treeData.children || treeData.children.length === 0) {
      this.container.appendChild(this._createEmpty());
      return;
    }

    const list = document.createElement('div');
    list.className = 'tree-list';
    this._renderChildren(treeData.children, list, 0);
    this.container.appendChild(list);
  }

  _createHeader(treeData) {
    const header = document.createElement('div');
    header.className = 'tree-header';
    const stats = FileManager.getStats();
    header.innerHTML = `
      <div class="tree-project-name">
        <span class="tree-project-icon">📁</span>
        <span class="tree-project-title" title="${treeData.name || 'untitled-project'}">${treeData.name || 'untitled-project'}</span>
      </div>
      <div class="tree-stats">
        <span class="tree-stat">${stats.total} files</span>
        ${stats.generated > 0 ? `<span class="tree-stat generated">${stats.generated} new</span>` : ''}
      </div>`;
    return header;
  }

  _createEmpty() {
    const empty = document.createElement('div');
    empty.className = 'tree-empty';
    empty.innerHTML = `
      <div class="tree-empty-icon">🗂️</div>
      <div class="tree-empty-text">No project loaded</div>
      <div class="tree-empty-hint">Ask AI to build a project</div>`;
    return empty;
  }

  _renderChildren(children, container, depth) {
    for (const node of children) {
      if (this.searchQuery && !this._matchesSearch(node)) continue;

      container.appendChild(this._createItem(node, depth));

      if (node.type === 'folder' && node.children) {
        const sub = document.createElement('div');
        sub.className = 'tree-children';
        sub.dataset.path = node.path;

        const expanded = this.expandedFolders.has(node.path) || !!this.searchQuery;
        if (expanded) sub.classList.add('expanded');

        this._renderChildren(node.children, sub, depth + 1);
        container.appendChild(sub);
      }
    }
  }

  _createItem(node, depth) {
    const item = document.createElement('div');
    item.className = `tree-item tree-item--${node.type}`;
    item.dataset.path = node.path;
    item.dataset.type = node.type;

    if (node.path === this.selectedPath) item.classList.add('active');
    if (node.generated) item.classList.add('generated');

    item.style.paddingLeft = `${8 + depth * 16}px`;

    const arrow = document.createElement('span');
    arrow.className = 'tree-item-arrow';
    if (node.type !== 'folder') {
      arrow.classList.add('hidden');
    } else if (this.expandedFolders.has(node.path)) {
      arrow.classList.add('expanded');
    }
    arrow.textContent = '›';

    const icon = document.createElement('span');
    icon.className = 'tree-item-icon';
    icon.textContent = this._getIcon(node);
    if (node.type === 'file') {
      const color = LANG_COLORS[node.language];
      if (color) icon.style.filter = `drop-shadow(0 0 3px ${color}40)`;
    }

    const name = document.createElement('span');
    name.className = 'tree-item-name';
    name.textContent = node.name;
    name.title = node.path;

    item.appendChild(arrow);
    item.appendChild(icon);
    item.appendChild(name);

    if (node.generated) {
      const badge = document.createElement('span');
      badge.className = 'tree-item-badge';
      badge.textContent = 'new';
      item.appendChild(badge);
    }

    if (node.type === 'file') {
      item.addEventListener('click', () => this._selectFile(node, item));
    } else {
      item.addEventListener('click', () => this._toggleFolder(node.path, item));
    }

    item.addEventListener('contextmenu', e => {
      e.preventDefault();
      this._showContextMenu(e, node);
    });

    return item;
  }

  _selectFile(node, item) {
    this.selectedPath = node.path;
    this.container.querySelectorAll('.tree-item').forEach(el => {
      el.classList.remove('active');
    });
    item.classList.add('active');
    if (this.onFileSelect) this.onFileSelect(node.path);
  }

  _toggleFolder(path, item) {
    const isExpanded = this.expandedFolders.has(path);
    if (isExpanded) {
      this.expandedFolders.delete(path);
    } else {
      this.expandedFolders.add(path);
    }

    const sub = this.container.querySelector(`.tree-children[data-path="${CSS.escape(path)}"]`);
    const arrow = item?.querySelector('.tree-item-arrow');

    sub?.classList.toggle('expanded', !isExpanded);
    arrow?.classList.toggle('expanded', !isExpanded);
  }

  _showContextMenu(e, node) {
    this._dismissContextMenu();

    const menu = document.createElement('div');
    menu.className = 'tree-context-menu';
    menu.style.cssText = `left:${Math.min(e.clientX, window.innerWidth - 180)}px;top:${Math.min(e.clientY, window.innerHeight - 100)}px`;

    const actions = node.type === 'file'
      ? [
          { label: '📋 Copy path', fn: () => navigator.clipboard.writeText(node.path) },
          { label: '⬇️ Download file', fn: () => FileManager.downloadFile(node.path) },
          { label: '🗑️ Remove from project', fn: () => FileManager.deleteFile(node.path), danger: true },
        ]
      : [
          { label: '📂 Expand all inside', fn: () => this._expandSubtree(node) },
          { label: '📁 Collapse all inside', fn: () => this._collapseSubtree(node) },
        ];

    for (const action of actions) {
      const btn = document.createElement('button');
      btn.className = `tree-context-item${action.danger ? ' danger' : ''}`;
      btn.textContent = action.label;
      btn.addEventListener('click', () => {
        action.fn();
        this._dismissContextMenu();
      });
      menu.appendChild(btn);
    }

    document.body.appendChild(menu);
    this._contextMenu = menu;
  }

  _dismissContextMenu() {
    if (this._contextMenu) {
      this._contextMenu.remove();
      this._contextMenu = null;
    }
  }

  _setupContextMenuDismiss() {
    document.addEventListener('click', () => this._dismissContextMenu());
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') this._dismissContextMenu();
    });
  }

  _expandSubtree(node) {
    const walk = n => {
      if (n.type === 'folder') {
        this.expandedFolders.add(n.path);
        n.children?.forEach(walk);
      }
    };
    walk(node);
    this._render();
  }

  _collapseSubtree(node) {
    const walk = n => {
      if (n.type === 'folder') {
        this.expandedFolders.delete(n.path);
        n.children?.forEach(walk);
      }
    };
    walk(node);
    this._render();
  }

  _getIcon(node) {
    if (node.type === 'folder') return this.expandedFolders.has(node.path) ? '📂' : '📁';
    const ext = node.name.split('.').pop()?.toLowerCase() || '';
    const nameLower = node.name.toLowerCase();
    return FILE_ICONS[nameLower] || FILE_ICONS[ext] || '📄';
  }

  _matchesSearch(node) {
    if (node.name.toLowerCase().includes(this.searchQuery)) return true;
    if (node.children) return node.children.some(c => this._matchesSearch(c));
    return false;
  }

  _scrollToActive() {
    const active = this.container.querySelector('.tree-item.active');
    active?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  expandAll() {
    FileManager.getAllFiles().forEach(f => {
      const parts = f.path.split('/');
      let p = '';
      for (let i = 0; i < parts.length - 1; i++) {
        p = p ? `${p}/${parts[i]}` : parts[i];
        this.expandedFolders.add(p);
      }
    });
    this._render();
  }

  collapseAll() {
    this.expandedFolders.clear();
    this._render();
  }
}

export default TreeView;
