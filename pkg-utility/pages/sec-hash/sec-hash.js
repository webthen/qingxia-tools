const {
  encryptTextLocal,
  decryptTextLocal
} = require('../../../utils/crypto');
const { copyText, pasteText } = require('../../../utils/common');

const app = getApp();

Page({
  onShow() {
    const a = getApp();
    if (a && a.applyPageNav) a.applyPageNav("私密文本口令加密解密");
  },

  data: {
    cipherText: '这是一段私密备忘录，仅凭口令在本地加密解密。',
    cipherPassword: 'my-secret-pass',
    cipherResult: '',
    cipherError: ''
  },

  onLoad() {
    const preset = app.consumePendingInput();
    if (preset) {
      this.setData({ cipherText: preset });
    }
  },

  onCipherText(e) { this.setData({ cipherText: e.detail.value }); },
  onCipherPass(e) { this.setData({ cipherPassword: e.detail.value }); },
  pasteCipher() { pasteText((t) => this.setData({ cipherText: t })); },
  copyResult() { copyText(this.data.cipherResult, '结果已复制'); },

  doEncrypt() {
    try {
      const out = encryptTextLocal(this.data.cipherText, this.data.cipherPassword);
      this.setData({ cipherResult: out, cipherError: '' });
    } catch (e) {
      this.setData({ cipherError: e.message });
    }
  },

  doDecrypt() {
    try {
      const out = decryptTextLocal(this.data.cipherText, this.data.cipherPassword);
      this.setData({ cipherResult: out, cipherError: '' });
    } catch (e) {
      this.setData({ cipherError: e.message });
    }
  }
});
