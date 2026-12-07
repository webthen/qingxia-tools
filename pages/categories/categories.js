const { CATEGORIES, getToolsByCategory, getCategoryById } = require('../../utils/tools');

const app = getApp();

Page({
  data: {
    categories: [],
    activeCatId: 'utilities',
    activeCat: null,
    tools: []
  },

  onLoad() {
    const cats = CATEGORIES.map((c) => ({
      ...c,
      count: getToolsByCategory(c.id).length
    }));
    this.setData({ categories: cats });
    this.selectCategory('utilities');
  },

  onShow() {
    app.syncShellTheme('工具库');
    if (app.globalData.selectedCategory) {
      const catId = app.globalData.selectedCategory;
      app.globalData.selectedCategory = '';
      this.selectCategory(catId);
    } else {
      this.selectCategory(this.data.activeCatId);
    }
  },

  selectCategory(catId) {
    const activeCat = getCategoryById(catId) || CATEGORIES[0];
    const tools = getToolsByCategory(activeCat.id).map((t) => ({
      ...t,
      isFav: app.isFavorite(t.id)
    }));
    this.setData({ activeCatId: activeCat.id, activeCat, tools });
  },

  onTapCategory(e) {
    this.selectCategory(e.currentTarget.dataset.id);
  },

  openTool(e) {
    app.openTool(e.currentTarget.dataset.id);
  },

  toggleFav(e) {
    const id = e.currentTarget.dataset.id;
    const added = app.toggleFavorite(id);
    wx.showToast({ title: added ? '已加入常用' : '已移出常用', icon: 'none' });
    this.selectCategory(this.data.activeCatId);
  }
});
