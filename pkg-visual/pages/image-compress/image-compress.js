const { formatBytes, saveImageToAlbum } = require('../../../utils/common');

Page({
  onShow() {
    const a = getApp();
    if (a && a.applyPageNav) a.applyPageNav("图片压缩与格式转换");
  },

  data: {
    srcPath: '',
    origWidth: 0,
    origHeight: 0,
    origBytes: 0,
    origSizeText: '',
    quality: 75,
    scalePct: 100,
    targetFormat: 'jpg',
    outPath: '',
    outWidth: 0,
    outHeight: 0,
    outSizeText: '',
    ratioText: '',
    busy: false
  },

  chooseImage() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const file = res.tempFiles[0];
        wx.getImageInfo({
          src: file.tempFilePath,
          success: (info) => {
            this.setData({
              srcPath: file.tempFilePath,
              origWidth: info.width,
              origHeight: info.height,
              origSizeText: formatBytes(file.size || 0),
              origBytes: file.size || 0,
              outPath: '',
              outSizeText: '',
              ratioText: ''
            });
          },
          fail: () => {
            wx.showToast({ title: '读取图片信息失败', icon: 'none' });
          }
        });
      }
    });
  },

  onQualityChange(e) {
    this.setData({ quality: e.detail.value });
  },

  onScaleChange(e) {
    this.setData({ scalePct: Number(e.currentTarget.dataset.val) });
  },

  onFormatChange(e) {
    this.setData({ targetFormat: e.currentTarget.dataset.val });
  },

  runCompress() {
    if (!this.data.srcPath) {
      wx.showToast({ title: '请先选择图片', icon: 'none' });
      return;
    }
    this.setData({ busy: true });
    wx.showLoading({ title: '处理中...' });

    const scale = this.data.scalePct / 100;
    const maxSide = 2400;
    let w = Math.max(1, Math.round(this.data.origWidth * scale));
    let h = Math.max(1, Math.round(this.data.origHeight * scale));
    if (Math.max(w, h) > maxSide) {
      const k = maxSide / Math.max(w, h);
      w = Math.round(w * k);
      h = Math.round(h * k);
    }

    const q = wx.createSelectorQuery();
    q.select('#procCanvas')
      .fields({ node: true, size: true })
      .exec((res) => {
        if (!res || !res[0] || !res[0].node) {
          wx.hideLoading();
          this.setData({ busy: false });
          return;
        }
        const canvas = res[0].node;
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        const img = canvas.createImage();
        img.onload = () => {
          if (this.data.targetFormat === 'jpg') {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, w, h);
          } else {
            ctx.clearRect(0, 0, w, h);
          }
          ctx.drawImage(img, 0, 0, w, h);

          wx.canvasToTempFilePath({
            canvas,
            fileType: this.data.targetFormat === 'png' ? 'png' : 'jpg',
            quality: this.data.quality / 100,
            success: (out) => {
              const fs = wx.getFileSystemManager();
              fs.getFileInfo({
                filePath: out.tempFilePath,
                success: (fi) => {
                  const savedPct = this.data.origBytes > 0
                    ? Math.round((1 - fi.size / this.data.origBytes) * 100)
                    : 0;
                  this.setData({
                    outPath: out.tempFilePath,
                    outWidth: w,
                    outHeight: h,
                    outSizeText: formatBytes(fi.size),
                    ratioText: savedPct >= 0 ? `减少 ${savedPct}%` : `增大 ${Math.abs(savedPct)}%`,
                    busy: false
                  });
                  wx.hideLoading();
                },
                fail: () => {
                  this.setData({ outPath: out.tempFilePath, outWidth: w, outHeight: h, busy: false });
                  wx.hideLoading();
                }
              });
            },
            fail: () => {
              wx.hideLoading();
              this.setData({ busy: false });
              wx.showToast({ title: '导出失败', icon: 'none' });
            }
          });
        };
        img.onerror = () => {
          wx.hideLoading();
          this.setData({ busy: false });
          wx.showToast({ title: '图片加载失败', icon: 'none' });
        };
        img.src = this.data.srcPath;
      });
  },

  saveResult() {
    saveImageToAlbum(this.data.outPath);
  },

  previewResult() {
    if (this.data.outPath) {
      wx.previewImage({ urls: [this.data.outPath] });
    }
  }
});
