const { formatBytes, copyText, saveImageToAlbum } = require('../../../utils/common');
const { rgbToHex, rgbToHsl } = require('../../../utils/color-biz');

Page({
  onShow() {
    const a = getApp();
    if (a && a.applyPageNav) a.applyPageNav("图片去定位隐私 & 取色");
  },

  data: {
    srcPath: '',
    info: null,
    pickedColor: null,
    palette: [],
    canvasW: 300,
    canvasH: 220
  },

  chooseImage() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      success: (res) => {
        const f = res.tempFiles[0];
        wx.getImageInfo({
          src: f.tempFilePath,
          success: (inf) => {
            this.setData({
              srcPath: f.tempFilePath,
              info: {
                width: inf.width,
                height: inf.height,
                type: (inf.type || 'image').toUpperCase(),
                size: formatBytes(f.size || 0),
                ratio: (inf.width / inf.height).toFixed(2)
              },
              pickedColor: null
            }, () => {
              this.drawInspectorCanvas();
            });
          },
          fail: () => {
            wx.showToast({ title: '读取图片信息失败', icon: 'none' });
          }
        });
      }
    });
  },

  drawInspectorCanvas() {
    wx.createSelectorQuery()
      .select('#inspectCanvas')
      .fields({ node: true, size: true })
      .exec((res) => {
        if (!res || !res[0] || !res[0].node) return;
        const canvas = res[0].node;
        const dispW = res[0].width || 300;
        const aspect = this.data.info.height / this.data.info.width;
        const dispH = Math.min(360, Math.max(120, Math.round(dispW * aspect)));
        this.setData({ canvasW: dispW, canvasH: dispH });
        canvas.width = dispW;
        canvas.height = dispH;
        const ctx = canvas.getContext('2d');
        this._ctx = ctx;
        this._canvas = canvas;

        const img = canvas.createImage();
        img.onload = () => {
          ctx.drawImage(img, 0, 0, dispW, dispH);
          this.extractPalette(ctx, dispW, dispH);
        };
        img.onerror = () => {
          wx.showToast({ title: '预览图加载失败', icon: 'none' });
        };
        img.src = this.data.srcPath;
      });
  },

  extractPalette(ctx, w, h) {
    const data = ctx.getImageData(0, 0, w, h).data;
    const buckets = {};
    const step = 4 * 12;
    for (let i = 0; i < data.length; i += step) {
      const r = Math.round(data[i] / 32) * 32;
      const g = Math.round(data[i + 1] / 32) * 32;
      const b = Math.round(data[i + 2] / 32) * 32;
      const key = `${Math.min(255, r)},${Math.min(255, g)},${Math.min(255, b)}`;
      buckets[key] = (buckets[key] || 0) + 1;
    }
    const sorted = Object.entries(buckets)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([k]) => {
        const [r, g, b] = k.split(',').map(Number);
        return rgbToHex(r, g, b);
      });
    this.setData({ palette: sorted });
  },

  onCanvasTap(e) {
    if (!this._ctx || !this._canvas) return;
    const touch = (e.touches && e.touches[0]) || e.detail || {};
    wx.createSelectorQuery()
      .select('#inspectCanvas')
      .boundingClientRect((rect) => {
        if (!rect) return;
        const rawX = typeof touch.x === 'number' ? touch.x : (touch.clientX || 0) - rect.left;
        const rawY = typeof touch.y === 'number' ? touch.y : (touch.clientY || 0) - rect.top;
        const x = Math.min(this.data.canvasW - 1, Math.max(0, Math.round(rawX)));
        const y = Math.min(this.data.canvasH - 1, Math.max(0, Math.round(rawY)));
        const px = this._ctx.getImageData(x, y, 1, 1).data;
        const hex = rgbToHex(px[0], px[1], px[2]);
        const hsl = rgbToHsl(px[0], px[1], px[2]);
        this.setData({
          pickedColor: {
            hex,
            rgb: `rgb(${px[0]}, ${px[1]}, ${px[2]})`,
            hsl: `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`
          }
        });
      })
      .exec();
  },

  copyHex(e) { copyText(e.currentTarget.dataset.hex, '色值已复制'); },

  exportCleanExif() {
    if (!this.data.srcPath) return;
    wx.showLoading({ title: '重绘去定位...' });
    wx.createSelectorQuery()
      .select('#cleanCanvas')
      .fields({ node: true, size: true })
      .exec((res) => {
        if (!res || !res[0] || !res[0].node) {
          wx.hideLoading();
          wx.showToast({ title: '画布初始化失败', icon: 'none' });
          return;
        }
        const canvas = res[0].node;
        const w = Math.min(this.data.info.width, 2048);
        const h = Math.max(1, Math.round((w * this.data.info.height) / Math.max(1, this.data.info.width)));
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        const img = canvas.createImage();
        img.onload = () => {
          ctx.drawImage(img, 0, 0, w, h);
          wx.canvasToTempFilePath({
            canvas,
            fileType: 'jpg',
            quality: 0.94,
            success: (out) => {
              wx.hideLoading();
              saveImageToAlbum(out.tempFilePath);
            },
            fail: () => {
              wx.hideLoading();
              wx.showToast({ title: '导出失败', icon: 'none' });
            }
          });
        };
        img.onerror = () => {
          wx.hideLoading();
          wx.showToast({ title: '图片解码失败', icon: 'none' });
        };
        img.src = this.data.srcPath;
      });
  }
});
