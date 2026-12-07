const { saveImageToAlbum } = require('../../../utils/common');

Page({
  data: {
    srcPath: '',
    imgW: 0,
    imgH: 0,
    rotateDeg: 0,
    flipH: false,
    flipV: false,
    cropRatio: 'free',
    ratios: [
      { id: 'free', name: '原图比例' },
      { id: '1:1', name: '1:1 头像' },
      { id: '3:4', name: '3:4 竖版' },
      { id: '4:3', name: '4:3 横版' },
      { id: '16:9', name: '16:9 封面' },
      { id: '9:16', name: '9:16 壁纸' }
    ],
    filter: 'none',
    filters: [
      { id: 'none', name: '原图' },
      { id: 'gray', name: '黑白灰度' },
      { id: 'sepia', name: '复古棕褐' },
      { id: 'invert', name: '反色底片' },
      { id: 'contrast', name: '高对比' },
      { id: 'warm', name: '暖阳胶片' }
    ],
    radiusPct: 0,
    watermarkText: '',
    watermarkAlpha: 35,
    outPath: ''
  },

  onLoad(opts) {
    this._navTitle = '图片编辑 · 裁剪 · 滤镜 · 水印';
    if (opts && opts.mode === 'crop') {
      this._navTitle = '配图标准比例裁剪';
      this.setData({ cropRatio: '3:4' });
    }
  },

  onShow() {
    const app = getApp();
    if (app && app.applyPageNav) app.applyPageNav(this._navTitle || '图片编辑 · 裁剪 · 滤镜 · 水印');
  },

  chooseImage() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      success: (res) => {
        const p = res.tempFiles[0].tempFilePath;
        wx.getImageInfo({
          src: p,
          success: (info) => {
            this.setData({ srcPath: p, imgW: info.width, imgH: info.height, outPath: '' }, () => {
              this.renderImage();
            });
          },
          fail: () => {
            wx.showToast({ title: '读取图片信息失败', icon: 'none' });
          }
        });
      }
    });
  },

  rotate90() {
    this.setData({ rotateDeg: (this.data.rotateDeg + 90) % 360 }, () => this.renderImage());
  },

  toggleFlipH() {
    this.setData({ flipH: !this.data.flipH }, () => this.renderImage());
  },

  toggleFlipV() {
    this.setData({ flipV: !this.data.flipV }, () => this.renderImage());
  },

  setRatio(e) {
    this.setData({ cropRatio: e.currentTarget.dataset.id }, () => this.renderImage());
  },

  setFilter(e) {
    this.setData({ filter: e.currentTarget.dataset.id }, () => this.renderImage());
  },

  onRadiusChange(e) {
    this.setData({ radiusPct: e.detail.value }, () => this.renderImage());
  },

  onWatermarkInput(e) {
    this.setData({ watermarkText: e.detail.value });
  },

  applyWatermark() {
    this.renderImage();
  },

  resetAll() {
    this.setData({
      rotateDeg: 0,
      flipH: false,
      flipV: false,
      cropRatio: 'free',
      filter: 'none',
      radiusPct: 0,
      watermarkText: ''
    }, () => this.renderImage());
  },

  renderImage() {
    if (!this.data.srcPath) return;
    const seq = (this._renderSeq = (this._renderSeq || 0) + 1);
    wx.showLoading({ title: '渲染中...' });
    wx.createSelectorQuery()
      .select('#editCanvas')
      .fields({ node: true, size: true })
      .exec((res) => {
        if (seq !== this._renderSeq) return;
        if (!res || !res[0] || !res[0].node) {
          wx.hideLoading();
          return;
        }
        const canvas = res[0].node;
        const ctx = canvas.getContext('2d');
        const img = canvas.createImage();
        img.onload = () => {
          if (seq !== this._renderSeq) return;
          const rot = this.data.rotateDeg;
          const swapped = rot === 90 || rot === 270;
          const baseW = swapped ? this.data.imgH : this.data.imgW;
          const baseH = swapped ? this.data.imgW : this.data.imgH;

          // Center crop according to ratio
          let targetRatio = baseW / baseH;
          if (this.data.cropRatio !== 'free') {
            const [rw, rh] = this.data.cropRatio.split(':').map(Number);
            targetRatio = rw / rh;
          }
          let outW = baseW, outH = baseH;
          if (baseW / baseH > targetRatio) {
            outW = Math.round(baseH * targetRatio);
          } else {
            outH = Math.round(baseW / targetRatio);
          }

          // Clamp max size for fast pixel processing
          const maxSide = 1200;
          if (Math.max(outW, outH) > maxSide) {
            const s = maxSide / Math.max(outW, outH);
            outW = Math.max(1, Math.round(outW * s));
            outH = Math.max(1, Math.round(outH * s));
          }

          canvas.width = outW;
          canvas.height = outH;
          ctx.clearRect(0, 0, outW, outH);

          // Rounded corner clip
          ctx.save();
          if (this.data.radiusPct > 0) {
            const r = Math.min(outW, outH) * 0.5 * (this.data.radiusPct / 100);
            ctx.beginPath();
            ctx.moveTo(r, 0);
            ctx.arcTo(outW, 0, outW, outH, r);
            ctx.arcTo(outW, outH, 0, outH, r);
            ctx.arcTo(0, outH, 0, 0, r);
            ctx.arcTo(0, 0, outW, 0, r);
            ctx.closePath();
            ctx.clip();
          }

          const drawScale = Math.max(outW / baseW, outH / baseH);
          const dw = (swapped ? this.data.imgH : this.data.imgW) * drawScale;
          const dh = (swapped ? this.data.imgW : this.data.imgH) * drawScale;

          ctx.save();
          ctx.translate(outW / 2, outH / 2);
          ctx.rotate((rot * Math.PI) / 180);
          ctx.scale(this.data.flipH ? -1 : 1, this.data.flipV ? -1 : 1);
          const imgDrawW = swapped ? dh : dw;
          const imgDrawH = swapped ? dw : dh;
          ctx.drawImage(img, -imgDrawW / 2, -imgDrawH / 2, imgDrawW, imgDrawH);
          ctx.restore();

          // Pixel filter
          if (this.data.filter !== 'none') {
            const imgData = ctx.getImageData(0, 0, outW, outH);
            const d = imgData.data;
            const mode = this.data.filter;
            for (let i = 0; i < d.length; i += 4) {
              let r = d[i], g = d[i + 1], b = d[i + 2];
              if (mode === 'gray') {
                const y = 0.299 * r + 0.587 * g + 0.114 * b;
                r = g = b = y;
              } else if (mode === 'sepia') {
                const nr = Math.min(255, r * 0.393 + g * 0.769 + b * 0.189);
                const ng = Math.min(255, r * 0.349 + g * 0.686 + b * 0.168);
                const nb = Math.min(255, r * 0.272 + g * 0.534 + b * 0.131);
                r = nr; g = ng; b = nb;
              } else if (mode === 'invert') {
                r = 255 - r; g = 255 - g; b = 255 - b;
              } else if (mode === 'contrast') {
                const f = 1.45;
                r = Math.min(255, Math.max(0, (r - 128) * f + 128));
                g = Math.min(255, Math.max(0, (g - 128) * f + 128));
                b = Math.min(255, Math.max(0, (b - 128) * f + 128));
              } else if (mode === 'warm') {
                r = Math.min(255, r + 24);
                g = Math.min(255, g + 10);
                b = Math.max(0, b - 18);
              }
              d[i] = r; d[i + 1] = g; d[i + 2] = b;
            }
            ctx.putImageData(imgData, 0, 0);
          }

          // Watermark
          const wm = this.data.watermarkText.trim();
          if (wm) {
            ctx.save();
            const fontSize = Math.max(16, Math.round(outW / 20));
            ctx.font = `bold ${fontSize}px sans-serif`;
            ctx.fillStyle = `rgba(255,255,255,${this.data.watermarkAlpha / 100})`;
            ctx.strokeStyle = `rgba(17,17,17,${this.data.watermarkAlpha / 120})`;
            ctx.lineWidth = 2;
            ctx.translate(outW / 2, outH / 2);
            ctx.rotate(-Math.PI / 6);
            const stepX = Math.max(fontSize * (wm.length + 2), 180);
            const stepY = fontSize * 4;
            for (let y = -outH; y < outH; y += stepY) {
              for (let x = -outW; x < outW; x += stepX) {
                ctx.strokeText(wm, x, y);
                ctx.fillText(wm, x, y);
              }
            }
            ctx.restore();
          }

          ctx.restore();

          wx.canvasToTempFilePath({
            canvas,
            fileType: this.data.radiusPct > 0 ? 'png' : 'jpg',
            quality: 0.92,
            success: (out) => {
              if (seq !== this._renderSeq) return;
              this.setData({ outPath: out.tempFilePath });
              wx.hideLoading();
            },
            fail: () => {
              if (seq !== this._renderSeq) return;
              wx.hideLoading();
              wx.showToast({ title: '导出失败', icon: 'none' });
            }
          });
        };
        img.onerror = () => {
          if (seq !== this._renderSeq) return;
          wx.hideLoading();
          wx.showToast({ title: '图片解码失败', icon: 'none' });
        };
        img.src = this.data.srcPath;
      });
  },

  saveResult() {
    saveImageToAlbum(this.data.outPath);
  },

  previewOut() {
    if (this.data.outPath) wx.previewImage({ urls: [this.data.outPath] });
  }
});
