const { getToolById } = require('./utils/tools');

const FAVORITES_KEY = 'qingxia_favorites_v1';
const RECENTS_KEY = 'qingxia_recents_v1';
const DEFAULT_FAVORITES = [
  'image-stitch',
  'images-to-pdf',
  'qr-generator',
  'text-redactor',
  'amount-in-words',
  'mortgage-calculator'
];

App({
  globalData: {
    favorites: [],
    recents: [],
    pendingInput: ''
  },

  onLaunch() {
    this.loadUserState();
  },

  loadUserState() {
    try {
      const fav = wx.getStorageSync(FAVORITES_KEY);
      const validFav = Array.isArray(fav) ? fav.filter((id) => Boolean(getToolById(id))) : [];
      this.globalData.favorites = validFav.length > 0 ? validFav : DEFAULT_FAVORITES.slice();
    } catch (e) {
      this.globalData.favorites = DEFAULT_FAVORITES.slice();
    }
    try {
      const rec = wx.getStorageSync(RECENTS_KEY);
      this.globalData.recents = Array.isArray(rec) ? rec.filter((id) => Boolean(getToolById(id))) : [];
    } catch (e) {
      this.globalData.recents = [];
    }
  },

  isFavorite(toolId) {
    return this.globalData.favorites.indexOf(toolId) !== -1;
  },

  toggleFavorite(toolId) {
    const idx = this.globalData.favorites.indexOf(toolId);
    if (idx !== -1) {
      this.globalData.favorites.splice(idx, 1);
    } else {
      this.globalData.favorites.unshift(toolId);
    }
    try {
      wx.setStorageSync(FAVORITES_KEY, this.globalData.favorites);
    } catch (e) {}
    return idx === -1;
  },

  recordRecent(toolId) {
    if (!toolId) return;
    const list = this.globalData.recents.filter((id) => id !== toolId);
    list.unshift(toolId);
    this.globalData.recents = list.slice(0, 16);
    try {
      wx.setStorageSync(RECENTS_KEY, this.globalData.recents);
    } catch (e) {}
  },

  clearRecents() {
    this.globalData.recents = [];
    try {
      wx.setStorageSync(RECENTS_KEY, []);
    } catch (e) {}
  },

  openTool(toolId, presetInput) {
    const tool = getToolById(toolId);
    if (!tool) {
      wx.showToast({ title: '未找到该工具', icon: 'none' });
      return;
    }
    this.recordRecent(tool.id);
    this.globalData.pendingInput = typeof presetInput === 'string' && presetInput.length > 0 ? presetInput : '';
    let url = tool.route;
    if (tool.params) {
      const qs = Object.keys(tool.params)
        .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(tool.params[k])}`)
        .join('&');
      url += (url.indexOf('?') === -1 ? '?' : '&') + qs;
    }
    wx.navigateTo({
      url,
      fail() {
        wx.showToast({ title: '打开页面失败，请返回重试', icon: 'none' });
      }
    });
  },

  consumePendingInput() {
    const val = this.globalData.pendingInput || '';
    this.globalData.pendingInput = '';
    return val;
  },

  applyPageNav(navTitle) {
    try {
      if (navTitle) {
        wx.setNavigationBarTitle({ title: navTitle, fail() {} });
      }
      wx.setNavigationBarColor({
        frontColor: '#000000',
        backgroundColor: '#f3f6fa',
        fail() {}
      });
    } catch (e) {}
  },

  syncShellTheme(navTitle) {
    this.applyPageNav(navTitle);
    try {
      wx.setTabBarStyle({
        color: '#94a3b8',
        selectedColor: '#0d9488',
        backgroundColor: '#ffffff',
        borderStyle: 'white',
        fail() {}
      });
      const tabs = ['首页', '工具库', '我的常用'];
      tabs.forEach((text, index) => {
        wx.setTabBarItem({ index, text, fail() {} });
      });
    } catch (e) {}
  }
});
