const { evaluatePasswordStrength, toHex, randomBytes, randomInt } = require('../../../utils/crypto');
const { copyText } = require('../../../utils/common');

const WORDS = [
  'apple', 'bamboo', 'cloud', 'delta', 'eagle', 'forest', 'galaxy', 'harbor',
  'island', 'jade', 'kettle', 'lantern', 'mango', 'nebula', 'ocean', 'pebble',
  'quartz', 'river', 'summit', 'timber', 'velvet', 'willow', 'zenith', 'aurora'
];

Page({
  onShow() {
    const a = getApp();
    if (a && a.applyPageNav) a.applyPageNav("强密码与密钥生成器");
  },

  data: {
    mode: 'password', // password | passphrase | pin | key
    length: 16,
    useUpper: true,
    useLower: true,
    useNum: true,
    useSym: true,
    excludeAmbiguous: true,
    password: '',
    strength: { score: 0, label: '', entropy: 0, color: '#999' },
    customCheck: ''
  },

  onLoad() {
    this.generate();
  },

  setMode(e) { this.setData({ mode: e.currentTarget.dataset.val }, () => this.generate()); },
  onLenChange(e) { this.setData({ length: e.detail.value }, () => this.generate()); },
  toggleOpt(e) {
    const k = e.currentTarget.dataset.k;
    this.setData({ [k]: !this.data[k] }, () => this.generate());
  },

  generate() {
    const m = this.data.mode;
    let out = '';
    if (m === 'passphrase') {
      const n = Math.max(3, Math.min(8, Math.round(this.data.length / 3)));
      const picks = [];
      for (let i = 0; i < n; i++) picks.push(WORDS[randomInt(WORDS.length)]);
      out = picks.join('-') + '-' + (10 + randomInt(90));
    } else if (m === 'pin') {
      const len = Math.max(4, Math.min(12, this.data.length));
      for (let i = 0; i < len; i++) out += randomInt(10);
    } else if (m === 'key') {
      out = toHex(randomBytes(32));
    } else {
      let pool = '';
      if (this.data.useUpper) pool += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      if (this.data.useLower) pool += 'abcdefghijklmnopqrstuvwxyz';
      if (this.data.useNum) pool += '0123456789';
      if (this.data.useSym) pool += '!@#$%^&*()-_=+[]{}';
      if (this.data.excludeAmbiguous) pool = pool.replace(/[0O1lI]/g, '');
      if (!pool) pool = 'abcdefghijklmnopqrstuvwxyz0123456789';
      for (let i = 0; i < this.data.length; i++) {
        out += pool[randomInt(pool.length)];
      }
    }
    this.setData({ password: out, strength: evaluatePasswordStrength(out) });
  },

  onCustomCheck(e) {
    const v = e.detail.value;
    this.setData({ customCheck: v, customStrength: evaluatePasswordStrength(v) });
  },

  copyPw() {
    copyText(this.data.password, '密码已复制');
  }
});
