const { generateQrMatrix } = require('../../../utils/qrcode');
const { copyText, pasteText, saveImageToAlbum } = require('../../../utils/common');

const app = getApp();

Page({
  onShow() {
    const a = getApp();
    if (a && a.applyPageNav) a.applyPageNav("二维码生成 & 扫码识别");
  },

  data: {
    mode: 'text', // text | wifi | vcard
    text: '轻匣工具箱 · 高效本地离线工具',
    wifiSsid: '',
    wifiPass: '',
    wifiSec: 'WPA',
    vcName: '',
    vcPhone: '',
    vcOrg: '',
    fgColor: '#111111',
    bgColor: '#ffffff',
    ecc: 'M',
    qrOutPath: '',
    qrInfo: '',
    scanResult: ''
  },

  onLoad() {
    const preset = app.consumePendingInput();
    if (preset) this.setData({ text: preset });
  },

  onReady() {
    this.renderQr();
  },

  setMode(e) { this.setData({ mode: e.currentTarget.dataset.val }, () => this.renderQr()); },
  setEcc(e) { this.setData({ ecc: e.currentTarget.dataset.val }, () => this.renderQr()); },
  setColorPreset(e) {
    const { fg, bg } = e.currentTarget.dataset;
    this.setData({ fgColor: fg, bgColor: bg }, () => this.renderQr());
  },

  onFieldInput(e) {
    const k = e.currentTarget.dataset.k;
    this.setData({ [k]: e.detail.value }, () => this.renderQr());
  },

  pasteMain() {
    pasteText((t) => this.setData({ text: t, mode: 'text' }, () => this.renderQr()));
  },

  buildPayload() {
    if (this.data.mode === 'wifi') {
      const esc = (s) => String(s || '').replace(/([\\;,:"])/g, '\\$1');
      return `WIFI:T:${this.data.wifiSec};S:${esc(this.data.wifiSsid)};P:${esc(this.data.wifiPass)};;`;
    }
    if (this.data.mode === 'vcard') {
      return `BEGIN:VCARD\nVERSION:3.0\nFN:${this.data.vcName}\nORG:${this.data.vcOrg}\nTEL:${this.data.vcPhone}\nEND:VCARD`;
    }
    return this.data.text || '轻匣工具箱';
  },

  renderQr() {
    const payload = this.buildPayload();
    try {
      const qr = generateQrMatrix(payload, this.data.ecc);
      this.setData({ qrInfo: `版本 V${qr.version} · ${qr.size}×${qr.size} · 容错 ${qr.ecc}` });
      wx.createSelectorQuery()
        .select('#qrCanvas')
        .fields({ node: true, size: true })
        .exec((res) => {
          if (!res || !res[0] || !res[0].node) return;
          const canvas = res[0].node;
          const outPx = 600;
          canvas.width = outPx;
          canvas.height = outPx;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = this.data.bgColor;
          ctx.fillRect(0, 0, outPx, outPx);

          const quiet = 4;
          const totalModules = qr.size + quiet * 2;
          const cell = outPx / totalModules;
          ctx.fillStyle = this.data.fgColor;
          for (let r = 0; r < qr.size; r++) {
            for (let c = 0; c < qr.size; c++) {
              if (qr.modules[r][c]) {
                ctx.fillRect(
                  Math.floor((c + quiet) * cell),
                  Math.floor((r + quiet) * cell),
                  Math.ceil(cell),
                  Math.ceil(cell)
                );
              }
            }
          }
          wx.canvasToTempFilePath({
            canvas,
            fileType: 'png',
            success: (out) => {
              this.setData({ qrOutPath: out.tempFilePath });
            }
          });
        });
    } catch (err) {
      this.setData({ qrInfo: err.message, qrOutPath: '' });
    }
  },

  saveQr() {
    saveImageToAlbum(this.data.qrOutPath);
  },

  scanQr() {
    wx.scanCode({
      success: (res) => {
        this.setData({ scanResult: res.result || '' });
      }
    });
  },

  copyScan() {
    copyText(this.data.scanResult, '扫码内容已复制');
  }
});
