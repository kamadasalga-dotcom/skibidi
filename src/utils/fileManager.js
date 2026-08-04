import { getFileLanguage } from '../core/parser.js';

const DB_NAME = 'ai-code-writer';
const DB_VERSION = 1;
const STORE_FILES = 'files';
const STORE_META = 'meta';

class FileManager {
  constructor() {
    this.files = new Map();
    this.activeFile = null;
    this.projectName = 'untitled-project';
    this.onFileChange = null;
    this.onActiveChange = null;
    this.onTreeChange = null;
    this._db = null;
    this._dbReady = this._initDB();
  }

  async _initDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);

      req.onupgradeneeded = e => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_FILES)) {
          db.createObjectStore(STORE_FILES, { keyPath: 'path' });
        }
        if (!db.objectStoreNames.contains(STORE_META)) {
          db.createObjectStore(STORE_META, { keyPath: 'key' });
        }
      };

      req.onsuccess = e => {
        this._db = e.target.result;
        resolve(this._db);
      };

      req.onerror = () => {
        console.warn('IndexedDB unavailable, falling back to memory-only storage.');
        resolve(null);
      };
    });
  }

  async _tx(storeName, mode, fn) {
    if (!this._db) return null;
    return new Promise((resolve, reject) => {
      const tx = this._db.transaction(storeName, mode);
      const store = tx.objectStore(storeName);
      const req = fn(store);
      if (req) {
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      } else {
        tx.oncomplete = () => resolve(null);
        tx.onerror = () => reject(tx.error);
      }
    });
  }

  async _persistFile(file) {
    await this._tx(STORE_FILES, 'readwrite', s => s.put({ ...file }));
  }

  async _deletePersistedFile(path) {
    await this._tx(STORE_FILES, 'readwrite', s => s.delete(path));
  }

  async _persistMeta() {
    await this._tx(STORE_META, 'readwrite', s =>
      s.put({ key: 'project', name: this.projectName, activeFile: this.activeFile })
    );
  }

  async _clearPersisted() {
    if (!this._db) return;
    await new Promise((resolve, reject) => {
      const tx = this._db.transaction([STORE_FILES, STORE_META], 'readwrite');
      tx.objectStore(STORE_FILES).clear();
      tx.objectStore(STORE_META).clear();
      tx.oncomplete = resolve;
      tx.onerror = reject;
    });
  }

  async restoreSession() {
    await this._dbReady;
    if (!this._db) return false;

    const allFiles = await new Promise((resolve, reject) => {
      const tx = this._db.transaction(STORE_FILES, 'readonly');
      const req = tx.objectStore(STORE_FILES).getAll();
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve([]);
    });

    if (allFiles.length === 0) return false;

    const meta = await this._tx(STORE_META, 'readonly', s => s.get('project'));

    this.files.clear();
    for (const f of allFiles) {
      this.files.set(f.path, f);
    }

    this.projectName = meta?.name || 'untitled-project';
    this.activeFile = meta?.activeFile || (allFiles[0]?.path ?? null);

    if (this.onTreeChange) this.onTreeChange(this.getTree());
    if (this.activeFile && this.onActiveChange) {
      this.onActiveChange(this.activeFile, this.files.get(this.activeFile) || null);
    }

    return true;
  }

  async setProject(projectName, treeData, fileBlocks) {
    await this._dbReady;
    this.files.clear();
    this.activeFile = null;
    this.projectName = projectName || 'untitled-project';

    const treeFiles = this._flattenTreeData(treeData);
    for (const f of treeFiles) {
      if (f.type === 'file') {
        this.files.set(f.path, {
          path: f.path,
          name: f.path.split('/').pop(),
          language: getFileLanguage(f.path),
          content: '',
          generated: false,
          modified: false,
        });
      }
    }

    for (const block of fileBlocks) {
      const existing = this.files.get(block.path);
      if (existing) {
        existing.content = block.content;
        existing.generated = true;
      } else {
        this.files.set(block.path, {
          path: block.path,
          name: block.path.split('/').pop(),
          language: getFileLanguage(block.path),
          content: block.content,
          generated: true,
          modified: false,
        });
      }
    }

    await this._clearPersisted();
    for (const f of this.files.values()) {
      await this._persistFile(f);
    }

    if (this.onTreeChange) this.onTreeChange(this.getTree());

    const firstGenerated = [...this.files.values()].find(f => f.generated);
    if (firstGenerated) await this.setActive(firstGenerated.path);

    await this._persistMeta();
  }

  async addFile(path, content = '', generated = false) {
    await this._dbReady;
    const existing = this.files.get(path);
    const file = {
      path,
      name: path.split('/').pop(),
      language: getFileLanguage(path),
      content,
      generated,
      modified: !!existing,
    };
    this.files.set(path, file);
    await this._persistFile(file);
    if (this.onTreeChange) this.onTreeChange(this.getTree());
    if (this.onFileChange) this.onFileChange(path, content);
  }

  async updateFile(path, content) {
    await this._dbReady;
    const file = this.files.get(path);
    if (!file) return;
    file.content = content;
    file.modified = true;
    await this._persistFile(file);
    if (this.onFileChange) this.onFileChange(path, content);
  }

  async deleteFile(path) {
    await this._dbReady;
    this.files.delete(path);
    await this._deletePersistedFile(path);
    if (this.activeFile === path) {
      const next = [...this.files.keys()][0] || null;
      this.activeFile = next;
      await this._persistMeta();
      if (this.onActiveChange) this.onActiveChange(next, this.files.get(next) || null);
    }
    if (this.onTreeChange) this.onTreeChange(this.getTree());
  }

  async setActive(path) {
    this.activeFile = path;
    const file = this.files.get(path);
    await this._persistMeta();
    if (this.onActiveChange) this.onActiveChange(path, file || null);
  }

  getActive() {
    if (!this.activeFile) return null;
    return this.files.get(this.activeFile) || null;
  }

  getFile(path) {
    return this.files.get(path) || null;
  }

  getAllFiles() {
    return [...this.files.values()];
  }

  getTree() {
    const tree = { name: this.projectName, type: 'root', children: [] };
    const nodeMap = new Map();
    nodeMap.set('', tree);

    const sortedPaths = [...this.files.keys()].sort();

    for (const filePath of sortedPaths) {
      const parts = filePath.split('/');
      let currentPath = '';

      for (let i = 0; i < parts.length; i++) {
        const part = parts[i];
        const parentPath = currentPath;
        currentPath = currentPath ? `${currentPath}/${part}` : part;

        if (nodeMap.has(currentPath)) continue;

        const isFile = i === parts.length - 1;
        const node = {
          name: part,
          path: currentPath,
          type: isFile ? 'file' : 'folder',
          language: isFile ? getFileLanguage(currentPath) : null,
          children: isFile ? null : [],
          generated: isFile ? (this.files.get(filePath)?.generated || false) : false,
        };

        nodeMap.set(currentPath, node);
        const parent = nodeMap.get(parentPath);
        if (parent?.children) parent.children.push(node);
      }
    }

    this._sortTreeChildren(tree);
    return tree;
  }

  _sortTreeChildren(node) {
    if (!node.children) return;
    node.children.sort((a, b) => {
      if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    for (const child of node.children) this._sortTreeChildren(child);
  }

  _flattenTreeData(treeObj, basePath = '') {
    const result = [];
    if (!treeObj || typeof treeObj !== 'object') return result;
    for (const [name, value] of Object.entries(treeObj)) {
      const fullPath = basePath ? `${basePath}/${name}` : name;
      if (value === 'file') {
        result.push({ path: fullPath, type: 'file' });
      } else if (typeof value === 'object') {
        result.push({ path: fullPath, type: 'folder' });
        result.push(...this._flattenTreeData(value, fullPath));
      }
    }
    return result;
  }

  async clear() {
    await this._dbReady;
    this.files.clear();
    this.activeFile = null;
    this.projectName = 'untitled-project';
    await this._clearPersisted();
    if (this.onTreeChange) this.onTreeChange(this.getTree());
    if (this.onActiveChange) this.onActiveChange(null, null);
  }

  exportAllFiles() {
    const output = {};
    for (const [p, file] of this.files) output[p] = file.content;
    return output;
  }

  downloadFile(path) {
    const file = this.files.get(path);
    if (!file) return;
    const blob = new Blob([file.content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement('a'), { href: url, download: file.name });
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  downloadAll() {
    const files = [...this.files.values()];
    if (files.length === 0) return;

    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js';
    script.onload = () => {
      const zip = new window.JSZip();
      for (const file of files) zip.file(file.path, file.content);
      zip.generateAsync({ type: 'blob' }).then(blob => {
        const url = URL.createObjectURL(blob);
        const a = Object.assign(document.createElement('a'), {
          href: url,
          download: `${this.projectName}.zip`,
        });
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        document.head.removeChild(script);
      });
    };
    script.onerror = () => {
      this._downloadAllFallback(files);
      document.head.removeChild(script);
    };
    document.head.appendChild(script);
  }

  _downloadAllFallback(files) {
    for (const file of files) this.downloadFile(file.path);
  }

  getStats() {
    const all = [...this.files.values()];
    return {
      total: all.length,
      generated: all.filter(f => f.generated).length,
      modified: all.filter(f => f.modified).length,
      byLanguage: all.reduce((acc, f) => {
        acc[f.language] = (acc[f.language] || 0) + 1;
        return acc;
      }, {}),
    };
  }
}

export default new FileManager();
