const API_BASE = 'http://localhost:3770/api';

const icons = {
  home: '🏠',
  box: '📦',
  settings: '⚙️',
  message: '💬',
  star: '⭐',
  circle: '⭕',
  heart: '❤️',
  bell: '🔔',
  user: '👤',
  search: '🔍',
  bookmark: '🔖',
  folder: '📁',
  file: '📄',
  music: '🎵',
  photo: '🖼️',
  video: '🎬'
};

let currentState = null;
let selectedGroupId = null;
let selectedIcon = 'circle';

async function fetchState() {
  try {
    const response = await fetch(`${API_BASE}/state`);
    const data = await response.json();
    currentState = data;
    if (!selectedGroupId && data.groups.length > 0) {
      selectedGroupId = data.groups[0].id;
    }
    render();
  } catch (error) {
    console.error('获取状态失败:', error);
  }
}

async function addGroup(name) {
  try {
    const response = await fetch(`${API_BASE}/group/add`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name })
    });
    const data = await response.json();
    if (data.success) {
      currentState = data.state;
      selectedGroupId = data.group.id;
      render();
    }
  } catch (error) {
    console.error('添加分组失败:', error);
  }
}

async function updateGroup(groupId, updates) {
  try {
    const response = await fetch(`${API_BASE}/group/update`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ groupId, ...updates })
    });
    const data = await response.json();
    if (data.success) {
      currentState = data.state;
      render();
    }
  } catch (error) {
    console.error('更新分组失败:', error);
  }
}

async function deleteGroup(groupId) {
  if (!confirm('确定要删除这个分组吗？组内的所有标签也会被删除。')) return;
  
  try {
    const response = await fetch(`${API_BASE}/group/delete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ groupId })
    });
    const data = await response.json();
    if (data.success) {
      currentState = data.state;
      if (selectedGroupId === groupId) {
        selectedGroupId = currentState.groups.length > 0 ? currentState.groups[0].id : null;
      }
      render();
    }
  } catch (error) {
    console.error('删除分组失败:', error);
  }
}

async function addTab(groupId, label, icon) {
  try {
    const response = await fetch(`${API_BASE}/tab/add`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ groupId, label, icon })
    });
    const data = await response.json();
    if (data.success) {
      currentState = data.state;
      render();
    }
  } catch (error) {
    console.error('添加标签失败:', error);
  }
}

async function updateTab(tabId, updates) {
  try {
    const response = await fetch(`${API_BASE}/tab/update`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tabId, ...updates })
    });
    const data = await response.json();
    if (data.success) {
      currentState = data.state;
      render();
    }
  } catch (error) {
    console.error('更新标签失败:', error);
  }
}

async function deleteTab(tabId) {
  if (!confirm('确定要删除这个标签吗？')) return;
  
  try {
    const response = await fetch(`${API_BASE}/tab/delete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tabId })
    });
    const data = await response.json();
    if (data.success) {
      currentState = data.state;
      render();
    }
  } catch (error) {
    console.error('删除标签失败:', error);
  }
}

async function updateConfig(config) {
  try {
    const response = await fetch(`${API_BASE}/config/update`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config)
    });
    const data = await response.json();
    if (data.success) {
      currentState = data.state;
    }
  } catch (error) {
    console.error('更新配置失败:', error);
  }
}

function render() {
  if (!currentState) return;
  
  renderGroupList();
  renderTabGroupSelect();
  renderTabList();
  renderConfig();
}

function renderGroupList() {
  const groupList = document.getElementById('groupList');
  groupList.innerHTML = '';
  
  if (currentState.groups.length === 0) {
    groupList.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">📂</div>
        <div class="empty-state-text">暂无分组，点击上方按钮创建</div>
      </div>
    `;
    return;
  }
  
  currentState.groups.forEach(group => {
    const groupEl = document.createElement('div');
    groupEl.className = `group-item ${selectedGroupId === group.id ? 'selected' : ''}`;
    groupEl.dataset.groupId = group.id;
    
    groupEl.innerHTML = `
      <div class="group-item-header">
        <div class="group-name">
          <span>${group.visible ? '📁' : '📁'}</span>
          <span>${group.name}</span>
        </div>
        <div class="group-actions">
          <button class="visibility-btn" data-action="toggle-visibility" title="${group.visible ? '隐藏' : '显示'}">
            ${group.visible ? '👁️' : '🙈'}
          </button>
          <button class="icon-btn" data-action="edit-group" title="编辑">✏️</button>
          <button class="icon-btn delete" data-action="delete-group" title="删除">🗑️</button>
        </div>
      </div>
      <div class="group-info">${group.tabs.length} 个标签</div>
    `;
    
    groupEl.addEventListener('click', (e) => {
      if (e.target.closest('[data-action]')) return;
      selectedGroupId = group.id;
      render();
    });
    
    groupEl.querySelector('[data-action="toggle-visibility"]').addEventListener('click', (e) => {
      e.stopPropagation();
      updateGroup(group.id, { visible: !group.visible });
    });
    
    groupEl.querySelector('[data-action="edit-group"]').addEventListener('click', (e) => {
      e.stopPropagation();
      showEditGroupModal(group);
    });
    
    groupEl.querySelector('[data-action="delete-group"]').addEventListener('click', (e) => {
      e.stopPropagation();
      deleteGroup(group.id);
    });
    
    groupList.appendChild(groupEl);
  });
}

function renderTabGroupSelect() {
  const select = document.getElementById('tabGroupSelect');
  select.innerHTML = '';
  
  currentState.groups.forEach(group => {
    const option = document.createElement('option');
    option.value = group.id;
    option.textContent = group.name;
    if (group.id === selectedGroupId) {
      option.selected = true;
    }
    select.appendChild(option);
  });
}

function renderTabList() {
  const tabList = document.getElementById('tabList');
  tabList.innerHTML = '';
  
  const group = currentState.groups.find(g => g.id === selectedGroupId);
  
  if (!group || group.tabs.length === 0) {
    tabList.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">🏷️</div>
        <div class="empty-state-text">暂无标签，点击上方按钮添加</div>
      </div>
    `;
    return;
  }
  
  group.tabs.forEach(tab => {
    const tabEl = document.createElement('div');
    tabEl.className = 'tab-item-admin';
    tabEl.dataset.tabId = tab.id;
    
    tabEl.innerHTML = `
      <div class="tab-icon-admin">${icons[tab.icon] || icons.circle}</div>
      <div class="tab-label-admin">${tab.label}</div>
      <div class="tab-actions">
        <button class="icon-btn" data-action="edit-tab" title="编辑">✏️</button>
        <button class="icon-btn delete" data-action="delete-tab" title="删除">🗑️</button>
      </div>
    `;
    
    tabEl.querySelector('[data-action="edit-tab"]').addEventListener('click', () => {
      showEditTabModal(tab);
    });
    
    tabEl.querySelector('[data-action="delete-tab"]').addEventListener('click', () => {
      deleteTab(tab.id);
    });
    
    tabList.appendChild(tabEl);
  });
}

function renderConfig() {
  const config = currentState.config;
  
  document.querySelectorAll('input[name="animation"]').forEach(input => {
    input.checked = input.value === config.animation;
  });
  
  document.querySelectorAll('input[name="activeStyle"]').forEach(input => {
    input.checked = input.value === config.activeStyle;
  });
  
  document.getElementById('showIcon').checked = config.showIcon;
  document.getElementById('iconPosition').value = config.iconPosition;
  
  document.querySelectorAll('.view-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.view === config.viewMode);
  });
}

function showModal(title, content) {
  document.getElementById('modalTitle').textContent = title;
  document.getElementById('modalBody').innerHTML = content;
  document.getElementById('modal').classList.add('show');
}

function hideModal() {
  document.getElementById('modal').classList.remove('show');
}

function showAddGroupModal() {
  showModal('新建分组', `
    <div class="form-group">
      <label>分组名称</label>
      <input type="text" id="groupNameInput" placeholder="请输入分组名称" value="新分组">
    </div>
    <div class="modal-footer">
      <button class="btn btn-default" id="cancelGroupBtn">取消</button>
      <button class="btn btn-primary" id="confirmGroupBtn">创建</button>
    </div>
  `);
  
  document.getElementById('cancelGroupBtn').addEventListener('click', hideModal);
  document.getElementById('confirmGroupBtn').addEventListener('click', () => {
    const name = document.getElementById('groupNameInput').value.trim();
    if (name) {
      addGroup(name);
      hideModal();
    }
  });
  
  document.getElementById('groupNameInput').focus();
  document.getElementById('groupNameInput').select();
}

function showEditGroupModal(group) {
  showModal('编辑分组', `
    <div class="form-group">
      <label>分组名称</label>
      <input type="text" id="groupNameInput" placeholder="请输入分组名称" value="${group.name}">
    </div>
    <div class="modal-footer">
      <button class="btn btn-default" id="cancelGroupBtn">取消</button>
      <button class="btn btn-primary" id="confirmGroupBtn">保存</button>
    </div>
  `);
  
  document.getElementById('cancelGroupBtn').addEventListener('click', hideModal);
  document.getElementById('confirmGroupBtn').addEventListener('click', () => {
    const name = document.getElementById('groupNameInput').value.trim();
    if (name) {
      updateGroup(group.id, { name });
      hideModal();
    }
  });
  
  document.getElementById('groupNameInput').focus();
  document.getElementById('groupNameInput').select();
}

function showAddTabModal() {
  if (!selectedGroupId) {
    alert('请先选择一个分组');
    return;
  }
  
  selectedIcon = 'circle';
  
  showModal('添加标签', `
    <div class="form-group">
      <label>标签名称</label>
      <input type="text" id="tabLabelInput" placeholder="请输入标签名称" value="新标签">
    </div>
    <div class="form-group">
      <label>选择图标</label>
      <div class="icon-picker" id="iconPicker">
        ${Object.entries(icons).map(([key, value]) => `
          <div class="icon-option ${key === selectedIcon ? 'selected' : ''}" data-icon="${key}">${value}</div>
        `).join('')}
      </div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-default" id="cancelTabBtn">取消</button>
      <button class="btn btn-primary" id="confirmTabBtn">添加</button>
    </div>
  `);
  
  setupIconPicker();
  
  document.getElementById('cancelTabBtn').addEventListener('click', hideModal);
  document.getElementById('confirmTabBtn').addEventListener('click', () => {
    const label = document.getElementById('tabLabelInput').value.trim();
    if (label && selectedGroupId) {
      addTab(selectedGroupId, label, selectedIcon);
      hideModal();
    }
  });
  
  document.getElementById('tabLabelInput').focus();
  document.getElementById('tabLabelInput').select();
}

function showEditTabModal(tab) {
  selectedIcon = tab.icon;
  
  showModal('编辑标签', `
    <div class="form-group">
      <label>标签名称</label>
      <input type="text" id="tabLabelInput" placeholder="请输入标签名称" value="${tab.label}">
    </div>
    <div class="form-group">
      <label>选择图标</label>
      <div class="icon-picker" id="iconPicker">
        ${Object.entries(icons).map(([key, value]) => `
          <div class="icon-option ${key === selectedIcon ? 'selected' : ''}" data-icon="${key}">${value}</div>
        `).join('')}
      </div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-default" id="cancelTabBtn">取消</button>
      <button class="btn btn-primary" id="confirmTabBtn">保存</button>
    </div>
  `);
  
  setupIconPicker();
  
  document.getElementById('cancelTabBtn').addEventListener('click', hideModal);
  document.getElementById('confirmTabBtn').addEventListener('click', () => {
    const label = document.getElementById('tabLabelInput').value.trim();
    if (label) {
      updateTab(tab.id, { label, icon: selectedIcon });
      hideModal();
    }
  });
  
  document.getElementById('tabLabelInput').focus();
  document.getElementById('tabLabelInput').select();
}

function setupIconPicker() {
  document.querySelectorAll('.icon-option').forEach(option => {
    option.addEventListener('click', () => {
      document.querySelectorAll('.icon-option').forEach(o => o.classList.remove('selected'));
      option.classList.add('selected');
      selectedIcon = option.dataset.icon;
    });
  });
}

function initEventListeners() {
  document.getElementById('addGroupBtn').addEventListener('click', showAddGroupModal);
  
  document.getElementById('addTabBtn').addEventListener('click', showAddTabModal);
  
  document.getElementById('tabGroupSelect').addEventListener('change', (e) => {
    selectedGroupId = e.target.value;
    render();
  });
  
  document.getElementById('modalClose').addEventListener('click', hideModal);
  document.getElementById('modal').addEventListener('click', (e) => {
    if (e.target.id === 'modal') {
      hideModal();
    }
  });
  
  document.querySelectorAll('input[name="animation"]').forEach(input => {
    input.addEventListener('change', (e) => {
      updateConfig({ animation: e.target.value });
    });
  });
  
  document.querySelectorAll('input[name="activeStyle"]').forEach(input => {
    input.addEventListener('change', (e) => {
      updateConfig({ activeStyle: e.target.value });
    });
  });
  
  document.getElementById('showIcon').addEventListener('change', (e) => {
    updateConfig({ showIcon: e.target.checked });
  });
  
  document.getElementById('iconPosition').addEventListener('change', (e) => {
    updateConfig({ iconPosition: e.target.value });
  });
  
  document.querySelectorAll('.view-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      updateConfig({ viewMode: btn.dataset.view });
      renderConfig();
    });
  });
}

function init() {
  initEventListeners();
  fetchState();
}

init();
