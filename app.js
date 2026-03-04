import { Editor } from 'https://esm.sh/@tiptap/core@2.2.4';
import StarterKit from 'https://esm.sh/@tiptap/starter-kit@2.2.4';

// App State
let notebooks = [];
let currentNotebookId = null;
let currentPageId = null;
let editor = null;

// Initialization
document.addEventListener('DOMContentLoaded', () => {
    initApp();
});

function initApp() {
    loadData();
    setupEventListeners();
    renderNotebooks();
    
    // Automatically select the first notebook and page
    if (notebooks.length > 0) {
        window.loadNotebook(notebooks[0].id);
    }
}

// Data Management
function loadData() {
    const saved = localStorage.getItem('notebookData');
    if (saved) {
        try {
            notebooks = JSON.parse(saved).notebooks || [];
        } catch (e) {
            console.error('Failed to load notebook data:', e);
            notebooks = [];
        }
    }
    
    // Create default notebook if empty
    if (notebooks.length === 0) {
        notebooks = [
            {
                id: generateId(),
                title: 'SQL Learning',
                pages: [
                    {
                        id: generateId(),
                        title: 'Introduction',
                        content: '<h2>Introduction to SQL</h2><p>Structured Query Language is the standard language for dealing with Relational Databases. It can be used to insert, search, update, and delete database records.</p><ul><li><p>Quick to learn</p></li><li><p>Industry standard</p></li></ul>'
                    }
                ]
            }
        ];
        saveData();
    }
}

function saveData() {
    localStorage.setItem('notebookData', JSON.stringify({ notebooks }));
}

function generateId() {
    return Math.random().toString(36).substr(2, 9);
}

function getNotebook(id) {
    return notebooks.find(n => n.id === id);
}

function getPage(notebookId, pageId) {
    const nb = getNotebook(notebookId);
    return nb ? nb.pages.find(p => p.id === pageId) : null;
}

// Event Listeners
function setupEventListeners() {
    document.getElementById('add-notebook-btn').addEventListener('click', window.createNotebook);
    document.getElementById('add-page-btn').addEventListener('click', window.createPage);
    
    // Page Title Change
    const titleInput = document.getElementById('page-title-input');
    titleInput.addEventListener('input', (e) => {
        if (!currentNotebookId || !currentPageId) return;
        const page = getPage(currentNotebookId, currentPageId);
        if (page) {
            page.title = e.target.value || 'Untitled';
            saveData();
            renderPages(); // Refresh sidebar to show new title
        }
    });

    // Editor Toolbar Buttons
    document.querySelectorAll('.toolbar-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            if (!editor) return;
            e.preventDefault(); // Keep focus in editor
            
            const action = btn.dataset.action;
            const level = btn.dataset.level;
            
            switch (action) {
                case 'bold': editor.chain().focus().toggleBold().run(); break;
                case 'italic': editor.chain().focus().toggleItalic().run(); break;
                case 'heading': editor.chain().focus().toggleHeading({ level: parseInt(level) }).run(); break;
                case 'bulletList': editor.chain().focus().toggleBulletList().run(); break;
                case 'orderedList': editor.chain().focus().toggleOrderedList().run(); break;
                case 'blockquote': editor.chain().focus().toggleBlockquote().run(); break;
                case 'codeBlock': editor.chain().focus().toggleCodeBlock().run(); break;
                case 'undo': editor.chain().focus().undo().run(); break;
                case 'redo': editor.chain().focus().redo().run(); break;
            }
        });
    });
}

// Core Functions (Attached to window for potential external access and as requested)
window.createNotebook = function() {
    const title = prompt('Enter notebook name:');
    if (title && title.trim()) {
        const newNotebook = {
            id: generateId(),
            title: title.trim(),
            pages: []
        };
        notebooks.push(newNotebook);
        saveData();
        renderNotebooks();
        window.loadNotebook(newNotebook.id);
    }
};

window.createPage = function() {
    if (!currentNotebookId) return;
    
    const title = prompt('Enter page name:');
    if (title && title.trim()) {
        const newPage = {
            id: generateId(),
            title: title.trim(),
            content: ''
        };
        const notebook = getNotebook(currentNotebookId);
        notebook.pages.push(newPage);
        saveData();
        renderPages();
        window.loadPage(currentNotebookId, newPage.id);
    }
};

window.loadNotebook = function(id) {
    currentNotebookId = id;
    renderNotebooks();
    renderPages();
    
    const notebook = getNotebook(id);
    if (notebook && notebook.pages.length > 0) {
        // Automatically select the first page when opening a notebook
        window.loadPage(id, notebook.pages[0].id);
    } else {
        hideEditor();
    }
};

window.loadPage = function(notebookId, pageId) {
    if (currentNotebookId !== notebookId) {
        currentNotebookId = notebookId;
        renderNotebooks();
    }
    currentPageId = pageId;
    renderPages();
    showEditor();
};

window.savePage = function(content) {
    if (!currentNotebookId || !currentPageId) return;
    const page = getPage(currentNotebookId, currentPageId);
    if (page) {
        page.content = content;
        saveData(); // Save to LocalStorage
    }
};

// UI Rendering
function renderNotebooks() {
    const list = document.getElementById('notebook-list');
    list.innerHTML = '';
    
    notebooks.forEach(notebook => {
        const div = document.createElement('div');
        div.className = `list-item ${notebook.id === currentNotebookId ? 'active' : ''}`;
        div.innerHTML = `<i class="ri-book-3-line"></i><span>${escapeHTML(notebook.title)}</span>`;
        div.addEventListener('click', () => window.loadNotebook(notebook.id));
        list.appendChild(div);
    });
}

function renderPages() {
    const list = document.getElementById('page-list');
    list.innerHTML = '';
    const btn = document.getElementById('add-page-btn');
    const titleEl = document.getElementById('current-notebook-title');
    
    if (!currentNotebookId) {
        titleEl.textContent = 'Pages';
        btn.disabled = true;
        return;
    }
    
    const notebook = getNotebook(currentNotebookId);
    titleEl.textContent = notebook.title;
    btn.disabled = false;
    
    notebook.pages.forEach(page => {
        const div = document.createElement('div');
        div.className = `list-item ${page.id === currentPageId ? 'active' : ''}`;
        div.innerHTML = `<i class="ri-file-text-line"></i><span>${escapeHTML(page.title)}</span>`;
        div.addEventListener('click', () => window.loadPage(currentNotebookId, page.id));
        list.appendChild(div);
    });
}

function hideEditor() {
    document.getElementById('editor-header').style.display = 'none';
    document.getElementById('editor-container').style.display = 'none';
    document.getElementById('empty-state').style.display = 'flex';
    currentPageId = null;
    if (editor) {
        editor.destroy();
        editor = null;
    }
}

function showEditor() {
    document.getElementById('editor-header').style.display = 'block';
    document.getElementById('editor-container').style.display = 'block';
    document.getElementById('empty-state').style.display = 'none';
    
    const page = getPage(currentNotebookId, currentPageId);
    if (!page) return;
    
    document.getElementById('page-title-input').value = page.title;
    
    initTipTap(page.content);
}

// Editor Initialization
function initTipTap(content) {
    const container = document.getElementById('editor-container');
    container.innerHTML = '';
    
    if (editor) {
        editor.destroy();
    }
    
    editor = new Editor({
        element: container,
        extensions: [
            StarterKit,
        ],
        content: content,
        onUpdate: ({ editor }) => {
            const html = editor.getHTML();
            // Core requirement: Autosave content on editor update
            window.savePage(html);
            updateToolbarState();
        },
        onSelectionUpdate: () => {
            updateToolbarState();
        }
    });
    
    // Delay initialization of toolbar state slightly to ensure TipTap is ready
    setTimeout(() => updateToolbarState(), 50);
}

function updateToolbarState() {
    if (!editor) return;
    document.querySelectorAll('.toolbar-btn').forEach(btn => {
        const action = btn.dataset.action;
        const level = btn.dataset.level;
        let isActive = false;
        
        switch (action) {
            case 'bold': isActive = editor.isActive('bold'); break;
            case 'italic': isActive = editor.isActive('italic'); break;
            case 'heading': isActive = editor.isActive('heading', { level: parseInt(level) }); break;
            case 'bulletList': isActive = editor.isActive('bulletList'); break;
            case 'orderedList': isActive = editor.isActive('orderedList'); break;
            case 'blockquote': isActive = editor.isActive('blockquote'); break;
            case 'codeBlock': isActive = editor.isActive('codeBlock'); break;
        }
        
        btn.classList.toggle('is-active', isActive);
        
        // Adjust opacity for purely functional undo/redo buttons
        if (action === 'undo') {
            btn.disabled = !editor.can().undo();
            btn.style.opacity = btn.disabled ? 0.4 : 1;
        }
        if (action === 'redo') {
            btn.disabled = !editor.can().redo();
            btn.style.opacity = btn.disabled ? 0.4 : 1;
        }
    });
}

// Utility
function escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}
