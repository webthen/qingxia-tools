const { analyzeText, convertCases } = require('../../../utils/text-algo');
const { copyText, pasteText } = require('../../../utils/common');

const app = getApp();

Page({
  onShow() {
    const a = getApp();
    if (a && a.applyPageNav) a.applyPageNav("字数统计与大小写转换");
  },

  data: {
    tab: 'counter',
    text: '轻匣工具箱：精选手机高频离线工具，在微信小程序里随时打开即用！',
    stats: {},
    cases: []
  },

  onLoad(opts) {
    if (opts && opts.tab) this.setData({ tab: opts.tab });
    const preset = app.consumePendingInput();
    if (preset) this.setData({ text: preset });
    this.recompute();
  },

  setTab(e) {
    this.setData({ tab: e.currentTarget.dataset.val }, () => this.recompute());
  },

  onInput(e) {
    this.setData({ text: e.detail.value }, () => this.recompute());
  },

  recompute() {
    const stats = analyzeText(this.data.text);
    const cases = this.data.tab === 'case' ? convertCases(this.data.text.slice(0, 2000)) : this.data.cases;
    this.setData({ stats, cases });
  },

  paste() {
    pasteText((t) => this.setData({ text: t }, () => this.recompute()));
  },

  clear() {
    this.setData({ text: '' }, () => this.recompute());
  },

  copyCase(e) {
    copyText(e.currentTarget.dataset.val, '已复制');
  }
});
