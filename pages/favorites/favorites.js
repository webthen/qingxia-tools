const { getToolById } = require('../../utils/tools');

const app = getApp();

Page({
  data: {
    favoriteTools: [],
    recentTools: []
  },

  onShow() {
    app.syncShellTheme('我的常用');
    this.refresh();
  },

  refresh() {
    const favoriteTools = (app.globalData.favorites || []).map(getToolById).filter(Boolean);
    const recentTools = (app.globalData.recents || []).map(getToolById).filter(Boolean);
    this.setData({ favoriteTools, recentTools });
  },

  openTool(e) {
    app.openTool(e.currentTarget.dataset.id);
  },

  removeFav(e) {
    const id = e.currentTarget.dataset.id;
    app.toggleFavorite(id);
    this.refresh();
  },

  pinTop(e) {
    const id = e.currentTarget.dataset.id;
    const favs = app.globalData.favorites.filter((x) => x !== id);
    favs.unshift(id);
    app.globalData.favorites = favs;
    try { wx.setStorageSync('qingxia_favorites_v1', favs); } catch (err) {}
    wx.showToast({ title: '已置顶', icon: 'success' });
    this.refresh();
  },

  clearHistory() {
    app.clearRecents();
    this.refresh();
    wx.showToast({ title: '已清空历史', icon: 'none' });
  },

  goCategories() {
    wx.switchTab({ url: '/pages/categories/categories' });
  },

  openPrivacy() {
    if (typeof wx.openPrivacyContract === 'function') {
      wx.openPrivacyContract({
        fail: () => {
          wx.showModal({
            title: '隐私与本地处理说明',
            content: '轻匣工具箱所有图片、文本、PDF 计算均在您的设备本地离线完成，无服务端网络传输或云端留存个人文件与剪贴板内容。',
            showCancel: false
          });
        }
      });
    } else {
      wx.showModal({
        title: '隐私与本地处理说明',
        content: '轻匣工具箱所有图片、文本、PDF 计算均在您的设备本地离线完成，无服务端网络传输或云端留存个人文件与剪贴板内容。',
        showCancel: false
      });
    }
  }
});
