const { CATEGORIES, TOOLS, getToolById, searchTools, detectClipboardIntent } = require('../../utils/tools');

const app = getApp();

Page({
  data: {
    query: '',
    searchResults: [],
    categories: CATEGORIES,
    hotTools: [],
    recentTools: [],
    favoriteTools: [],
    clipboardIntent: null,
    clipboardRaw: '',
    totalTools: TOOLS.length
  },

  onShow() {
    app.syncShellTheme('轻匣工具箱');
    this.refreshLists();
  },

  refreshLists() {
    const favIds = app.globalData.favorites || [];
    const recIds = app.globalData.recents || [];
    const favoriteTools = favIds.map(getToolById).filter(Boolean).slice(0, 6);
    const recentTools = recIds.map(getToolById).filter(Boolean).slice(0, 8);
    const hotTools = TOOLS.filter((t) => t.hot).map((t) => ({
      ...t,
      isFav: app.isFavorite(t.id)
    }));
    this.setData({ favoriteTools, recentTools, hotTools });
    if (this.data.query) {
      this.onSearchInput({ detail: { value: this.data.query } });
    }
  },

  onSearchInput(e) {
    const q = e.detail.value || '';
    const list = q.trim() ? searchTools(q).map((t) => ({ ...t, isFav: app.isFavorite(t.id) })) : [];
    this.setData({ query: q, searchResults: list });
  },

  clearSearch() {
    this.setData({ query: '', searchResults: [] });
  },

  onSmartClipboard() {
    wx.getClipboardData({
      success: (res) => {
        const text = (res && res.data) || '';
        if (!text.trim()) {
          wx.showToast({ title: '剪贴板为空', icon: 'none' });
          return;
        }
        const intent = detectClipboardIntent(text);
        if (intent) {
          this.setData({ clipboardIntent: intent, clipboardRaw: text });
        } else {
          this.setData({
            clipboardIntent: {
              toolId: 'word-counter',
              label: '已读取剪贴板文本',
              actionText: '用文本工具打开',
              preview: text.slice(0, 44)
            },
            clipboardRaw: text
          });
        }
      },
      fail: () => {
        wx.showToast({ title: '无法读取剪贴板', icon: 'none' });
      }
    });
  },

  launchClipboardIntent() {
    if (!this.data.clipboardIntent) return;
    app.openTool(this.data.clipboardIntent.toolId, this.data.clipboardRaw);
  },

  dismissClipboard() {
    this.setData({ clipboardIntent: null, clipboardRaw: '' });
  },

  onQuickScan() {
    wx.scanCode({
      success: (res) => {
        wx.showModal({
          title: '扫码结果',
          content: res.result || '',
          confirmText: '复制内容',
          cancelText: '打开工具',
          success: (m) => {
            if (m.confirm) {
              wx.setClipboardData({ data: res.result || '' });
            } else {
              app.openTool('qr-generator', res.result || '');
            }
          }
        });
      }
    });
  },

  openTool(e) {
    const id = e.currentTarget.dataset.id;
    app.openTool(id);
  },

  toggleFav(e) {
    const id = e.currentTarget.dataset.id;
    const added = app.toggleFavorite(id);
    wx.showToast({ title: added ? '已收藏到常用' : '已取消收藏', icon: 'none' });
    this.refreshLists();
  },

  openCategory(e) {
    const catId = e.currentTarget.dataset.id;
    app.globalData.selectedCategory = catId;
    wx.switchTab({ url: '/pages/categories/categories' });
  },

  goCategories() {
    wx.switchTab({ url: '/pages/categories/categories' });
  },

  goFavorites() {
    wx.switchTab({ url: '/pages/favorites/favorites' });
  }
});
