const { copyText, pasteText } = require('../../../utils/common');

Page({
  onShow() {
    const a = getApp();
    if (a && a.applyPageNav) a.applyPageNav("长文案排版与字数检查");
  },

  data: {
    caption: '今天分享一个超顺手的离线工具箱！\n\n纯本地离线文本排版，无需联网即可完成。\n\n#效率神器 #小程序 #生产力工具',
    stats: { len: 0, lines: 0, hashtags: 0, wechatStatus: '' }
  },

  onLoad() {
    this.analyzeCaption();
  },

  onCaptionInput(e) {
    this.setData({ caption: e.detail.value }, () => this.analyzeCaption());
  },

  pasteCaption() {
    pasteText((t) => this.setData({ caption: t }, () => this.analyzeCaption()));
  },

  analyzeCaption() {
    const s = this.data.caption || '';
    const tags = (s.match(/#[^\s#]+/g) || []).length;
    const lines = s ? s.split(/\r?\n/).length : 0;
    const len = s.length;
    let wechatStatus = '短文案预览（常规展示）';
    if (lines > 6 || len > 100) wechatStatus = '长文案提示（超过 6 行或百字，发布前注意分段）';
    this.setData({
      stats: { len, lines, hashtags: tags, wechatStatus }
    });
  },

  formatWechatSpacing() {
    const fixed = this.data.caption
      .split(/\r?\n/)
      .map((ln) => (ln.trim() === '' ? '\u200B' : ln))
      .join('\n');
    this.setData({ caption: fixed }, () => this.analyzeCaption());
    wx.showToast({ title: '已保留段落空行', icon: 'success' });
  },

  sortHashtagsToBottom() {
    const tags = this.data.caption.match(/#[^\s#]+/g) || [];
    const body = this.data.caption.replace(/#[^\s#]+/g, '').replace(/\n{3,}/g, '\n\n').trim();
    const out = tags.length ? `${body}\n\n${Array.from(new Set(tags)).join(' ')}` : body;
    this.setData({ caption: out }, () => this.analyzeCaption());
  },

  copyCaption() {
    copyText(this.data.caption, '文案已复制');
  },

  goCrop() {
    wx.navigateTo({ url: '/pkg-visual/pages/image-editor/image-editor?mode=crop' });
  }
});
