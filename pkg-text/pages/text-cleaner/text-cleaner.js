const { redactText, toFancyText } = require('../../../utils/text-algo');
const { copyText, pasteText } = require('../../../utils/common');

const app = getApp();

Page({
  onShow() {
    const a = getApp();
    if (a && a.applyPageNav) a.applyPageNav("文本清理 · 脱敏 · 花式字体");
  },

  data: {
    tab: 'clean',
    text: '【示例文本】联系张先生 13812345678，邮箱 demo@example.com。\n访问 https://mp.weixin.qq.com 查看说明。\n联系张先生 13812345678，邮箱 demo@example.com。\n\n示例编号 110101199001011234，内网 192.168.1.25。',
    findStr: '',
    replaceStr: '',
    extracted: '',
    redactOut: '',
    redactCount: 0,
    fancyInput: 'QingXia Tools 2026',
    fancyList: []
  },

  onLoad(opts) {
    if (opts && opts.tab) this.setData({ tab: opts.tab });
    const preset = app.consumePendingInput();
    if (preset) this.setData({ text: preset });
    this.runRedact();
    this.runFancy();
  },

  setTab(e) { this.setData({ tab: e.currentTarget.dataset.val }); },
  onTextInput(e) {
    this.setData({ text: e.detail.value }, () => this.runRedact());
  },
  onFindInput(e) { this.setData({ findStr: e.detail.value }); },
  onReplaceInput(e) { this.setData({ replaceStr: e.detail.value }); },
  paste() { pasteText((t) => this.setData({ text: t }, () => this.runRedact())); },
  copyMain() { copyText(this.data.text, '已复制'); },

  // 文本清理操作
  trimLines() {
    this.setData({ text: this.data.text.split(/\r?\n/).map((l) => l.trim()).join('\n') });
  },
  removeEmpty() {
    this.setData({ text: this.data.text.split(/\r?\n/).filter((l) => l.trim() !== '').join('\n') });
  },
  dedupeLines() {
    const seen = new Set();
    const out = this.data.text.split(/\r?\n/).filter((l) => {
      if (seen.has(l)) return false;
      seen.add(l);
      return true;
    });
    this.setData({ text: out.join('\n') });
  },
  sortLines() {
    this.setData({ text: this.data.text.split(/\r?\n/).sort((a, b) => a.localeCompare(b, 'zh-CN')).join('\n') });
  },
  reverseLines() {
    this.setData({ text: this.data.text.split(/\r?\n/).reverse().join('\n') });
  },
  addLineNumbers() {
    this.setData({ text: this.data.text.split(/\r?\n/).map((l, i) => `${i + 1}. ${l}`).join('\n') });
  },
  doReplace() {
    if (!this.data.findStr) return;
    this.setData({ text: this.data.text.split(this.data.findStr).join(this.data.replaceStr) });
  },

  extractType(e) {
    const type = e.currentTarget.dataset.type;
    const s = this.data.text;
    let list = [];
    if (type === 'url') list = s.match(/https?:\/\/[^\s"'<>]+/gi) || [];
    else if (type === 'email') list = s.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) || [];
    else if (type === 'phone') {
      const re = /(?:^|[^\d])(1[3-9]\d{9})(?!\d)/g;
      let m;
      while ((m = re.exec(s)) !== null) list.push(m[1]);
    }
    else if (type === 'tag') list = s.match(/#[^\s#]+/g) || [];
    const uniq = Array.from(new Set(list));
    this.setData({ extracted: uniq.length ? uniq.join('\n') : '未提取到匹配项' });
  },
  copyExtracted() { copyText(this.data.extracted, '提取结果已复制'); },

  // 脱敏
  runRedact() {
    const r = redactText(this.data.text);
    this.setData({ redactOut: r.text, redactCount: r.count });
  },
  onRedactOutInput(e) {
    this.setData({ redactOut: e.detail.value });
  },
  copyRedacted() { copyText(this.data.redactOut, '脱敏文本已复制'); },

  // 花式文字
  onFancyInput(e) { this.setData({ fancyInput: e.detail.value }, () => this.runFancy()); },
  runFancy() { this.setData({ fancyList: toFancyText(this.data.fancyInput) }); },
  copyVal(e) { copyText(e.currentTarget.dataset.val, '已复制'); }
});
