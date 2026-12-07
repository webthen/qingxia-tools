const { saveImageToAlbum } = require('../../../utils/common');

Page({
  onShow() {
    const a = getApp();
    if (a && a.applyPageNav) a.applyPageNav("长图拼接与九宫格");
  },

  data: {
    images: [],
    mode: 'vertical', // vertical | horizontal | grid
    gapPx: 12,
    bgColor: '#ffffff',
    outPath: ''
  },

  addImages() {
    wx.chooseMedia({
      count: 9,
      mediaType: ['image'],
      success: (res) => {
        const list = res.tempFiles.map((f) => ({ path: f.tempFilePath }));
        Promise.all(
          list.map(
            (item) =>
              new Promise((resolve) => {
                wx.getImageInfo({
                  src: item.path,
                  success: (info) => resolve({ path: item.path, w: info.width, h: info.height }),
                  fail: () => resolve({ path: item.path, w: 600, h: 600 })
                });
              })
          )
        ).then((loaded) => {
          this.setData({ images: this.data.images.concat(loaded), outPath: '' });
        });
      }
    });
  },

  moveUp(e) {
    const idx = e.currentTarget.dataset.idx;
    if (idx <= 0) return;
    const arr = this.data.images.slice();
    [arr[idx - 1], arr[idx]] = [arr[idx], arr[idx - 1]];
    this.setData({ images: arr });
  },

  removeAt(e) {
    const idx = e.currentTarget.dataset.idx;
    const arr = this.data.images.slice();
    arr.splice(idx, 1);
    this.setData({ images: arr, outPath: '' });
  },

  setMode(e) { this.setData({ mode: e.currentTarget.dataset.val }); },
  onGapChange(e) { this.setData({ gapPx: e.detail.value }); },
  setBg(e) { this.setData({ bgColor: e.currentTarget.dataset.val }); },

  stitch() {
    const imgs = this.data.images;
    if (imgs.length < 2) {
      wx.showToast({ title: '请至少选择 2 张图片', icon: 'none' });
      return;
    }
    wx.showLoading({ title: '正在拼接...' });
    const gap = this.data.gapPx;
    const mode = this.data.mode;

    let canvasW = 900;
    let canvasH = 900;
    const rects = [];

    if (mode === 'vertical') {
      canvasW = 900;
      let y = gap;
      imgs.forEach((im) => {
        const iw = Math.max(1, im.w || 600);
        const ih = Math.max(1, im.h || 600);
        const drawW = canvasW - gap * 2;
        const drawH = Math.round((drawW * ih) / iw);
        rects.push({ x: gap, y, w: drawW, h: drawH });
        y += drawH + gap;
      });
      canvasH = y;
    } else if (mode === 'horizontal') {
      canvasH = 900;
      let x = gap;
      imgs.forEach((im) => {
        const iw = Math.max(1, im.w || 600);
        const ih = Math.max(1, im.h || 600);
        const drawH = canvasH - gap * 2;
        const drawW = Math.round((drawH * iw) / ih);
        rects.push({ x, y: gap, w: drawW, h: drawH });
        x += drawW + gap;
      });
      canvasW = x;
    } else {
      const cols = imgs.length <= 4 ? 2 : 3;
      const rows = Math.ceil(imgs.length / cols);
      const cell = 360;
      canvasW = cols * cell + (cols + 1) * gap;
      canvasH = rows * cell + (rows + 1) * gap;
      imgs.forEach((_, idx) => {
        const r = Math.floor(idx / cols);
        const c = idx % cols;
        rects.push({ x: gap + c * (cell + gap), y: gap + r * (cell + gap), w: cell, h: cell });
      });
    }

    // Clamp total height/width to 2048px so mid/low-tier mobile GPUs never fail export
    const maxDim = 2048;
    const scale = Math.max(canvasW, canvasH) > maxDim ? maxDim / Math.max(canvasW, canvasH) : 1;
    canvasW = Math.round(canvasW * scale);
    canvasH = Math.round(canvasH * scale);

    wx.createSelectorQuery()
      .select('#stitchCanvas')
      .fields({ node: true, size: true })
      .exec((res) => {
        if (!res || !res[0] || !res[0].node) {
          wx.hideLoading();
          return;
        }
        const canvas = res[0].node;
        canvas.width = canvasW;
        canvas.height = canvasH;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = this.data.bgColor;
        ctx.fillRect(0, 0, canvasW, canvasH);

        Promise.all(
          imgs.map(
            (im) =>
              new Promise((resolve) => {
                const imgObj = canvas.createImage();
                imgObj.onload = () => resolve(imgObj);
                imgObj.onerror = () => resolve(null);
                imgObj.src = im.path;
              })
          )
        ).then((loaded) => {
          loaded.forEach((imgObj, i) => {
            if (!imgObj) return;
            const rc = rects[i];
            const rx = rc.x * scale, ry = rc.y * scale, rw = rc.w * scale, rh = rc.h * scale;
            if (mode === 'grid') {
              // center cover crop inside square cell
              const s = Math.max(rw / imgs[i].w, rh / imgs[i].h);
              const sw = rw / s, sh = rh / s;
              const sx = (imgs[i].w - sw) / 2, sy = (imgs[i].h - sh) / 2;
              ctx.drawImage(imgObj, sx, sy, sw, sh, rx, ry, rw, rh);
            } else {
              ctx.drawImage(imgObj, rx, ry, rw, rh);
            }
          });
          wx.canvasToTempFilePath({
            canvas,
            fileType: 'jpg',
            quality: 0.9,
            success: (out) => {
              this.setData({ outPath: out.tempFilePath });
              wx.hideLoading();
            },
            fail: () => {
              wx.hideLoading();
              wx.showToast({ title: '拼接导出失败', icon: 'none' });
            }
          });
        });
      });
  },

  saveResult() { saveImageToAlbum(this.data.outPath); },
  previewOut() { if (this.data.outPath) wx.previewImage({ urls: [this.data.outPath] }); }
});
