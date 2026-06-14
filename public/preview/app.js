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
let draggedTab = null;
let draggedFromGroup = null;

async function fetchState() {
  try {
    const response = await fetch(`${API_BASE}/state`);
    const data = await response.json();
    currentState = data;
    render();
  } catch (error) {
    console.error('获取状态失败:', error);
  }
}

async function setActiveTab(groupId, tabId) {
  try {
    const response = await fetch(`${API_BASE}/tab/active`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ groupId, tabId })
    });
    const data = await response.json();
    if (data.success) {
      currentState = data.state;
      render();
    }
  } catch (error) {
    console.error('设置激活标签失败:', error);
  }
}

async function moveTab(tabId, fromGroupId, toGroupId, newIndex) {
  try {
    const response = await fetch(`${API_BASE}/tab/move`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tabId, fromGroupId, toGroupId, newIndex })
    });
    const data = await response.json();
    if (data.success) {
      currentState = data.state;
      render();
    }
  } catch (error) {
    console.error('移动标签失败:', error);
  }
}

function getAnimationClass() {
  const animation = currentState.config.animation;
  const animMap = {
    slide: 'anim-slide',
    fade: 'anim-fade',
    scale: 'anim-scale',
    none: ''
  };
  return animMap[animation] || '';
}

function getStyleClass() {
  const style = currentState.config.activeStyle;
  const styleMap = {
    underline: 'underline-style',
    card: 'card-style',
    pill: 'pill-style',
    default: ''
  };
  return styleMap[style] || '';
}

function getIconPositionClass() {
  const position = currentState.config.iconPosition;
  const posMap = {
    left: '',
    right: 'icon-right',
    top: 'icon-top'
  };
  return posMap[position] || '';
}

function render() {
  if (!currentState) return;

  const deviceFrame = document.getElementById('deviceFrame');
  deviceFrame.className = `device-frame ${currentState.config.viewMode}`;

  const tabLayout = document.getElementById('tabLayout');
  tabLayout.innerHTML = '';

  const animClass = getAnimationClass();
  const styleClass = getStyleClass();
  const iconPosClass = getIconPositionClass();
  const showIcon = currentState.config.showIcon;

  currentState.groups.forEach(group => {
    if (!group.visible) return;

    const groupEl = document.createElement('div');
    groupEl.className = 'tab-group';
    groupEl.dataset.groupId = group.id;

    const headerEl = document.createElement('div');
    headerEl.className = 'tab-group-header';
    headerEl.textContent = group.name;
    groupEl.appendChild(headerEl);

    const tabsEl = document.createElement('div');
    tabsEl.className = 'tab-group-tabs';
    tabsEl.dataset.groupId = group.id;

    if (group.tabs.length === 0) {
      const dropZone = document.createElement('div');
      dropZone.className = 'group-drop-zone';
      dropZone.dataset.groupId = group.id;
      dropZone.dataset.isDropZone = 'true';
      setupDropZone(dropZone);
      tabsEl.appendChild(dropZone);
    } else {
      group.tabs.forEach((tab, index) => {
        const tabEl = document.createElement('div');
        tabEl.className = `tab-item ${styleClass} ${animClass} ${iconPosClass} ${tab.active ? 'active' : ''}`;
        tabEl.dataset.tabId = tab.id;
        tabEl.dataset.groupId = group.id;
        tabEl.dataset.index = index;
        tabEl.draggable = true;

        if (showIcon) {
          const iconEl = document.createElement('span');
          iconEl.className = 'tab-icon';
          iconEl.textContent = icons[tab.icon] || icons.circle;
          tabEl.appendChild(iconEl);
        }

        const labelEl = document.createElement('span');
        labelEl.className = 'tab-label';
        labelEl.textContent = tab.label;
        tabEl.appendChild(labelEl);

        tabEl.addEventListener('click', (e) => {
          if (!draggedTab) {
            setActiveTab(group.id, tab.id);
          }
        });

        setupDragHandlers(tabEl, tab, group);

        tabsEl.appendChild(tabEl);
      });
    }

    setupGroupDropZone(tabsEl, group);

    groupEl.appendChild(tabsEl);
    tabLayout.appendChild(groupEl);
  });
}

function setupDragHandlers(tabEl, tab, group) {
  tabEl.addEventListener('dragstart', (e) => {
    draggedTab = tab;
    draggedFromGroup = group;
    tabEl.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', tab.id);
  });

  tabEl.addEventListener('dragend', (e) => {
    tabEl.classList.remove('dragging');
    document.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));
    document.querySelectorAll('.drag-over-item').forEach(el => el.classList.remove('drag-over-item'));
    draggedTab = null;
    draggedFromGroup = null;
  });

  tabEl.addEventListener('dragover', (e) => {
    e.preventDefault();
    if (draggedTab && draggedTab.id !== tab.id) {
      tabEl.classList.add('drag-over-item');
    }
  });

  tabEl.addEventListener('dragleave', (e) => {
    tabEl.classList.remove('drag-over-item');
  });

  tabEl.addEventListener('drop', (e) => {
    e.preventDefault();
    e.stopPropagation();
    tabEl.classList.remove('drag-over-item');

    if (draggedTab && draggedTab.id !== tab.id) {
      const toGroupId = tabEl.dataset.groupId;
      const toIndex = parseInt(tabEl.dataset.index);
      
      let newIndex = toIndex;
      if (draggedFromGroup.id === toGroupId) {
        const fromIndex = draggedFromGroup.tabs.findIndex(t => t.id === draggedTab.id);
        if (fromIndex < toIndex) {
          newIndex = toIndex - 1;
        }
      }
      
      moveTab(draggedTab.id, draggedFromGroup.id, toGroupId, newIndex);
    }
  });
}

function setupGroupDropZone(tabsEl, group) {
  tabsEl.addEventListener('dragover', (e) => {
    e.preventDefault();
    if (draggedTab && draggedFromGroup.id !== group.id) {
      tabsEl.classList.add('drag-over');
    }
  });

  tabsEl.addEventListener('dragleave', (e) => {
    if (e.target === tabsEl) {
      tabsEl.classList.remove('drag-over');
    }
  });

  tabsEl.addEventListener('drop', (e) => {
    e.preventDefault();
    tabsEl.classList.remove('drag-over');

    if (draggedTab && draggedFromGroup.id !== group.id) {
      const newIndex = group.tabs.length;
      moveTab(draggedTab.id, draggedFromGroup.id, group.id, newIndex);
    }
  });
}

function setupDropZone(dropZoneEl) {
  dropZoneEl.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZoneEl.classList.add('drag-over');
  });

  dropZoneEl.addEventListener('dragleave', (e) => {
    dropZoneEl.classList.remove('drag-over');
  });

  dropZoneEl.addEventListener('drop', (e) => {
    e.preventDefault();
    e.stopPropagation();
    dropZoneEl.classList.remove('drag-over');

    if (draggedTab) {
      const toGroupId = dropZoneEl.dataset.groupId;
      moveTab(draggedTab.id, draggedFromGroup.id, toGroupId, 0);
    }
  });
}

function init() {
  fetchState();
  
  setInterval(() => {
    fetchState();
  }, 2000);
}

init();
