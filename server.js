const express = require('express');
const cors = require('cors');
const path = require('path');

const PREVIEW_PORT = 8770;
const ADMIN_PORT = 3770;

let layoutState = {
  groups: [
    {
      id: 'group-1',
      name: '导航分组',
      visible: true,
      tabs: [
        { id: 'tab-1', label: '首页', icon: 'home', active: true },
        { id: 'tab-2', label: '产品', icon: 'box', active: false },
        { id: 'tab-3', label: '服务', icon: 'settings', active: false }
      ]
    },
    {
      id: 'group-2',
      name: '功能分组',
      visible: true,
      tabs: [
        { id: 'tab-4', label: '消息', icon: 'message', active: false },
        { id: 'tab-5', label: '收藏', icon: 'star', active: false }
      ]
    }
  ],
  config: {
    animation: 'slide',
    activeStyle: 'underline',
    showIcon: true,
    iconPosition: 'left',
    viewMode: 'desktop'
  }
};

function createPreviewServer() {
  const app = express();
  app.use(cors());
  app.use(express.json());
  app.use(express.static(path.join(__dirname, 'public', 'preview')));

  app.get('/api/state', (req, res) => {
    res.json(layoutState);
  });

  app.post('/api/state', (req, res) => {
    layoutState = req.body;
    res.json({ success: true });
  });

  app.listen(PREVIEW_PORT, () => {
    console.log(`布局预览服务运行在 http://localhost:${PREVIEW_PORT}`);
  });
}

function createAdminServer() {
  const app = express();
  app.use(cors());
  app.use(express.json());
  app.use(express.static(path.join(__dirname, 'public', 'admin')));

  app.get('/api/state', (req, res) => {
    res.json(layoutState);
  });

  app.post('/api/state', (req, res) => {
    layoutState = req.body;
    res.json({ success: true });
  });

  app.post('/api/tab/active', (req, res) => {
    const { groupId, tabId } = req.body;
    layoutState.groups.forEach(group => {
      group.tabs.forEach(tab => {
        tab.active = (group.id === groupId && tab.id === tabId);
      });
    });
    res.json({ success: true, state: layoutState });
  });

  app.post('/api/group/add', (req, res) => {
    const newGroup = {
      id: `group-${Date.now()}`,
      name: req.body.name || '新分组',
      visible: true,
      tabs: []
    };
    layoutState.groups.push(newGroup);
    res.json({ success: true, state: layoutState, group: newGroup });
  });

  app.post('/api/group/update', (req, res) => {
    const { groupId, name, visible } = req.body;
    const group = layoutState.groups.find(g => g.id === groupId);
    if (group) {
      if (name !== undefined) group.name = name;
      if (visible !== undefined) group.visible = visible;
    }
    res.json({ success: true, state: layoutState });
  });

  app.post('/api/group/delete', (req, res) => {
    const { groupId } = req.body;
    layoutState.groups = layoutState.groups.filter(g => g.id !== groupId);
    res.json({ success: true, state: layoutState });
  });

  app.post('/api/tab/add', (req, res) => {
    const { groupId, label, icon } = req.body;
    const group = layoutState.groups.find(g => g.id === groupId);
    if (group) {
      const newTab = {
        id: `tab-${Date.now()}`,
        label: label || '新标签',
        icon: icon || 'circle',
        active: false
      };
      group.tabs.push(newTab);
      res.json({ success: true, state: layoutState, tab: newTab });
    } else {
      res.status(404).json({ success: false, error: 'Group not found' });
    }
  });

  app.post('/api/tab/update', (req, res) => {
    const { tabId, label, icon } = req.body;
    for (const group of layoutState.groups) {
      const tab = group.tabs.find(t => t.id === tabId);
      if (tab) {
        if (label !== undefined) tab.label = label;
        if (icon !== undefined) tab.icon = icon;
        break;
      }
    }
    res.json({ success: true, state: layoutState });
  });

  app.post('/api/tab/delete', (req, res) => {
    const { tabId } = req.body;
    for (const group of layoutState.groups) {
      group.tabs = group.tabs.filter(t => t.id !== tabId);
    }
    res.json({ success: true, state: layoutState });
  });

  app.post('/api/tab/move', (req, res) => {
    const { tabId, fromGroupId, toGroupId, newIndex } = req.body;
    
    let fromGroup = layoutState.groups.find(g => g.id === fromGroupId);
    let toGroup = layoutState.groups.find(g => g.id === toGroupId);
    
    if (!fromGroup || !toGroup) {
      return res.status(404).json({ success: false, error: 'Group not found' });
    }
    
    const tabIndex = fromGroup.tabs.findIndex(t => t.id === tabId);
    if (tabIndex === -1) {
      return res.status(404).json({ success: false, error: 'Tab not found' });
    }
    
    const [tab] = fromGroup.tabs.splice(tabIndex, 1);
    toGroup.tabs.splice(newIndex, 0, tab);
    
    res.json({ success: true, state: layoutState });
  });

  app.post('/api/config/update', (req, res) => {
    layoutState.config = { ...layoutState.config, ...req.body };
    res.json({ success: true, state: layoutState });
  });

  app.listen(ADMIN_PORT, () => {
    console.log(`操作控制面板运行在 http://localhost:${ADMIN_PORT}`);
  });
}

createPreviewServer();
createAdminServer();
