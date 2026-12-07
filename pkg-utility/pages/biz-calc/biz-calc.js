const { toRmbUpper, calcMortgage } = require('../../../utils/color-biz');
const { copyText } = require('../../../utils/common');

const app = getApp();

Page({
  onShow() {
    const a = getApp();
    if (a && a.applyPageNav) a.applyPageNav("房贷 · 利润 · 复利 · 大写金额");
  },

  data: {
    tab: 'mortgage',
    // mortgage
    loanWan: '100',
    ratePct: '3.2',
    years: '30',
    mortgageRes: null,
    // profit & roi
    cost: '60',
    price: '100',
    fixedCost: '4000',
    profitRes: null,
    // compound
    principal: '10000',
    annualPct: '6',
    compYears: '10',
    compRes: null,
    // rmb
    rmbInput: '12345.67',
    rmbUpper: ''
  },

  onLoad(opts) {
    if (opts && opts.tab) this.setData({ tab: opts.tab });
    const preset = app.consumePendingInput();
    if (preset && /^\d+(\.\d+)?$/.test(preset.trim())) {
      this.setData({ rmbInput: preset.trim() });
    }
    this.runMortgage();
    this.runProfit();
    this.runCompound();
    this.runRmb();
  },

  setTab(e) { this.setData({ tab: e.currentTarget.dataset.val }); },

  onField(e) {
    const k = e.currentTarget.dataset.k;
    this.setData({ [k]: e.detail.value }, () => {
      if (k === 'loanWan' || k === 'ratePct' || k === 'years') this.runMortgage();
      else if (k === 'cost' || k === 'price' || k === 'fixedCost') this.runProfit();
      else if (k === 'principal' || k === 'annualPct' || k === 'compYears') this.runCompound();
      else if (k === 'rmbInput') this.runRmb();
    });
  },

  runMortgage() {
    this.setData({ mortgageRes: calcMortgage(this.data.loanWan, this.data.ratePct, this.data.years) });
  },

  runProfit() {
    const c = Number(this.data.cost) || 0;
    const p = Number(this.data.price) || 0;
    const fc = Number(this.data.fixedCost) || 0;
    const profit = p - c;
    const margin = p > 0 ? ((profit / p) * 100).toFixed(2) : '0.00';
    const markup = c > 0 ? ((profit / c) * 100).toFixed(2) : '0.00';
    const breakEvenUnits = profit > 0 ? Math.ceil(fc / profit) : '无法回本';
    this.setData({
      profitRes: { profit: profit.toFixed(2), margin, markup, breakEvenUnits }
    });
  },

  runCompound() {
    const P = Math.max(0, Number(this.data.principal) || 0);
    const pct = Math.min(1000, Math.max(-100, Number(this.data.annualPct) || 0));
    const y = Math.min(200, Math.max(0, Number(this.data.compYears) || 0));
    const r = pct / 100;
    const total = P * Math.pow(1 + r, y);
    if (!isFinite(total)) {
      this.setData({ compRes: null });
      return;
    }
    const interest = total - P;
    const roi = P > 0 ? ((interest / P) * 100).toFixed(2) : '0.00';
    this.setData({
      compRes: { total: total.toFixed(2), interest: interest.toFixed(2), roi }
    });
  },

  runRmb() {
    this.setData({ rmbUpper: toRmbUpper(this.data.rmbInput) });
  },

  copyRmb() {
    copyText(this.data.rmbUpper, '大写金额已复制');
  }
});
