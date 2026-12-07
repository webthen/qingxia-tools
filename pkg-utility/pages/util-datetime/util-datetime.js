const { pad2 } = require('../../../utils/common');

const WORLD_CITIES = [
  { name: '北京 / 上海', tz: 8 },
  { name: '东京', tz: 9 },
  { name: '新加坡', tz: 8 },
  { name: '伦敦 (UTC)', tz: 0 },
  { name: '纽约 (EST)', tz: -5 },
  { name: '旧金山 (PST)', tz: -8 }
];

Page({
  data: {
    tab: 'date',
    startDate: '2026-01-01',
    endDate: '2026-12-31',
    diffInfo: null,
    addDays: '30',
    addedDate: '',
    clocks: [],
    // focus timer
    focusMinutes: 25,
    remainSec: 25 * 60,
    remainText: '25:00',
    running: false,
    // decision maker
    optionsInput: '吃火锅, 吃烤肉, 轻食沙拉, 点外卖',
    pickedOption: '',
    coinResult: ''
  },

  onLoad(opts) {
    if (opts && opts.tab) this.setData({ tab: opts.tab });
    this.calcDateDiff();
    this.calcAddDate();
    this.updateClocks();
    this._clockTimer = setInterval(() => this.updateClocks(), 1000);
  },

  onShow() {
    const app = getApp();
    if (app && app.applyPageNav) app.applyPageNav('日期计算 · 时区 · 番茄钟');
    if (this.data.running && this._endTimeMs) {
      this.syncFocusTick();
    }
  },

  onUnload() {
    if (this._clockTimer) clearInterval(this._clockTimer);
    if (this._focusTimer) clearInterval(this._focusTimer);
  },

  setTab(e) { this.setData({ tab: e.currentTarget.dataset.val }); },
  onStartDate(e) { this.setData({ startDate: e.detail.value }, () => this.calcDateDiff()); },
  onEndDate(e) { this.setData({ endDate: e.detail.value }, () => this.calcDateDiff()); },
  onAddDays(e) { this.setData({ addDays: e.detail.value }, () => this.calcAddDate()); },

  calcDateDiff() {
    const d1 = new Date(this.data.startDate.replace(/-/g, '/'));
    const d2 = new Date(this.data.endDate.replace(/-/g, '/'));
    if (isNaN(d1.getTime()) || isNaN(d2.getTime())) return;
    const ms = Math.abs(d2.getTime() - d1.getTime());
    const days = Math.round(ms / 86400000);
    // Count weekdays
    const lo = d1 <= d2 ? new Date(d1) : new Date(d2);
    const hi = d1 <= d2 ? new Date(d2) : new Date(d1);
    let workdays = 0;
    const cur = new Date(lo);
    let guard = 0;
    while (cur <= hi && guard < 20000) {
      const wd = cur.getDay();
      if (wd !== 0 && wd !== 6) workdays++;
      cur.setDate(cur.getDate() + 1);
      guard++;
    }
    this.setData({
      diffInfo: {
        days,
        weeks: (days / 7).toFixed(1),
        workdays
      }
    });
  },

  calcAddDate() {
    const d = new Date(this.data.startDate.replace(/-/g, '/'));
    const delta = parseInt(this.data.addDays, 10);
    if (isNaN(d.getTime()) || isNaN(delta) || Math.abs(delta) > 365000) {
      this.setData({ addedDate: '请输入 ±365000 以内的天数' });
      return;
    }
    d.setDate(d.getDate() + delta);
    if (isNaN(d.getTime())) {
      this.setData({ addedDate: '日期超出可计算范围' });
      return;
    }
    const weeks = ['日', '一', '二', '三', '四', '五', '六'];
    this.setData({
      addedDate: `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} (周${weeks[d.getDay()]})`
    });
  },

  updateClocks() {
    const nowUtc = Date.now() + new Date().getTimezoneOffset() * 60000;
    const clocks = WORLD_CITIES.map((c) => {
      const d = new Date(nowUtc + c.tz * 3600000);
      return {
        name: c.name,
        tzLabel: `UTC${c.tz >= 0 ? '+' + c.tz : c.tz}`,
        time: `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`,
        date: `${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
      };
    });
    this.setData({ clocks });
  },

  // Focus Pomodoro (使用真实时间戳校准，切后台/锁屏不走慢)
  setPresetMin(e) {
    const m = Number(e.currentTarget.dataset.m);
    this.stopFocus();
    this.setData({ focusMinutes: m, remainSec: m * 60, remainText: `${pad2(m)}:00` });
  },

  syncFocusTick() {
    const next = Math.max(0, Math.ceil((this._endTimeMs - Date.now()) / 1000));
    if (next <= 0) {
      this.stopFocus();
      this.setData({ remainSec: 0, remainText: '00:00' });
      wx.vibrateLong && wx.vibrateLong({ fail() {} });
      wx.showModal({ title: '专注时间到！', content: '起来喝口水休息一下吧~', showCancel: false });
    } else {
      this.setData({
        remainSec: next,
        remainText: `${pad2(Math.floor(next / 60))}:${pad2(next % 60)}`
      });
    }
  },

  toggleFocus() {
    if (this.data.running) {
      this.syncFocusTick();
      this.stopFocus();
      return;
    }
    const baseSec = this.data.remainSec > 0 ? this.data.remainSec : this.data.focusMinutes * 60;
    this._endTimeMs = Date.now() + baseSec * 1000;
    this.setData({ running: true, remainSec: baseSec });
    this._focusTimer = setInterval(() => this.syncFocusTick(), 500);
  },

  stopFocus() {
    if (this._focusTimer) clearInterval(this._focusTimer);
    this._focusTimer = null;
    this._endTimeMs = 0;
    this.setData({ running: false });
  },

  onOptionsInput(e) { this.setData({ optionsInput: e.detail.value }); },
  pickRandom() {
    const items = this.data.optionsInput.split(/[,，\n]+/).map((s) => s.trim()).filter(Boolean);
    if (!items.length) return;
    const picked = items[Math.floor(Math.random() * items.length)];
    wx.vibrateShort && wx.vibrateShort({ fail() {} });
    this.setData({ pickedOption: picked });
  },
  flipCoin() {
    wx.vibrateShort && wx.vibrateShort({ fail() {} });
    this.setData({ coinResult: Math.random() < 0.5 ? '🟡 正面 (Yes)' : '⚪ 反面 (No)' });
  }
});
