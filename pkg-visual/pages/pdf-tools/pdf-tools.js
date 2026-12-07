const { buildPdfFromJpegs } = require('../../../utils/pdf');
const { formatBytes, saveImageToAlbum } = require('../../../utils/common');

Page({
  onShow() {
    const a = getApp();
    if (a && a.applyPageNav) a.applyPageNav("PDF 工具箱");
  },

  data: {
    tab: 'img2pdf',
    images: [],
    pageMode: 'a4',
    pdfPath: '',
    pdfSizeText: '',
    // text to pdf
    docTitle: '轻匣文档笔记',
    docText: '在这里粘贴或输入长文本，支持自动换行分页，一键生成标准多页 PDF 文档或高清长图。\n\n• 全本地处理，内容不上传服务器\n• 生成后可直接预览或通过右上角菜单转发保存',
    docTheme: 'paper',
    docPdfPath: '',
    docPreviewImg: ''
  },

  onLoad(opts) {
    if (opts && opts.tab) this.setData({ tab: opts.tab });
  },

  setTab(e) {
    this.setData({ tab: e.currentTarget.dataset.val });
  },

  // --- 多图合成 PDF ---
  addImages() {
    wx.chooseMedia({
      count: 9,
      mediaType: ['image'],
      success: (res) => {
        const added = res.tempFiles.map((f) => ({ path: f.tempFilePath }));
        this.setData({ images: this.data.images.concat(added), pdfPath: '' });
      }
    });
  },

  moveUp(e) {
    const i = e.currentTarget.dataset.idx;
    if (i <= 0) return;
    const arr = this.data.images.slice();
    [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]];
    this.setData({ images: arr });
  },

  removeImg(e) {
    const i = e.currentTarget.dataset.idx;
    const arr = this.data.images.slice();
    arr.splice(i, 1);
    this.setData({ images: arr, pdfPath: '' });
  },

  setPageMode(e) {
    this.setData({ pageMode: e.currentTarget.dataset.val });
  },

  rasterizeToJpeg(canvas, imgPath, maxSide) {
    return new Promise((resolve, reject) => {
      wx.getImageInfo({
        src: imgPath,
        success: (info) => {
          let w = info.width, h = info.height;
          if (Math.max(w, h) > maxSide) {
            const s = maxSide / Math.max(w, h);
            w = Math.round(w * s);
            h = Math.round(h * s);
          }
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          const img = canvas.createImage();
          img.onload = () => {
            ctx.drawImage(img, 0, 0, w, h);
            wx.canvasToTempFilePath({
              canvas,
              fileType: 'jpg',
              quality: 0.86,
              success: (out) => {
                const fs = wx.getFileSystemManager();
                const ab = fs.readFileSync(out.tempFilePath);
                resolve({ bytes: new Uint8Array(ab), width: w, height: h });
              },
              fail: reject
            });
          };
          img.onerror = reject;
          img.src = imgPath;
        },
        fail: reject
      });
    });
  },

  generatePdfFromImages() {
    if (!this.data.images.length) {
      wx.showToast({ title: '请先选择图片', icon: 'none' });
      return;
    }
    wx.showLoading({ title: '合成 PDF 中...' });
    wx.createSelectorQuery()
      .select('#pdfCanvas')
      .fields({ node: true, size: true })
      .exec(async (res) => {
        if (!res || !res[0] || !res[0].node) {
          wx.hideLoading();
          wx.showToast({ title: '画布初始化失败', icon: 'none' });
          return;
        }
        try {
          const canvas = res[0].node;
          const jpegItems = [];
          for (let i = 0; i < this.data.images.length; i++) {
            const item = await this.rasterizeToJpeg(canvas, this.data.images[i].path, 1600);
            jpegItems.push(item);
          }
          const pdfBytes = buildPdfFromJpegs(jpegItems, { pageMode: this.data.pageMode, marginPt: 20 });
          const fs = wx.getFileSystemManager();
          const outPath = `${wx.env.USER_DATA_PATH}/qingxia_${Date.now()}.pdf`;
          fs.writeFileSync(outPath, pdfBytes.buffer);
          this.setData({ pdfPath: outPath, pdfSizeText: formatBytes(pdfBytes.length) });
          wx.hideLoading();
          wx.showToast({ title: 'PDF 已生成', icon: 'success' });
        } catch (err) {
          wx.hideLoading();
          wx.showToast({ title: '合成失败', icon: 'none' });
        }
      });
  },

  openGeneratedPdf() {
    if (!this.data.pdfPath) return;
    wx.openDocument({
      filePath: this.data.pdfPath,
      fileType: 'pdf',
      showMenu: true,
      fail: () => wx.showToast({ title: '打开预览失败', icon: 'none' })
    });
  },

  shareGeneratedPdf() {
    if (!this.data.pdfPath) return;
    if (wx.shareFileMessage) {
      wx.shareFileMessage({
        filePath: this.data.pdfPath,
        fileName: '轻匣合成文档.pdf',
        fail: () => this.openGeneratedPdf()
      });
    } else {
      this.openGeneratedPdf();
    }
  },

  // --- 文本转 PDF ---
  onTitleInput(e) { this.setData({ docTitle: e.detail.value }); },
  onTextInput(e) { this.setData({ docText: e.detail.value }); },
  setDocTheme(e) { this.setData({ docTheme: e.currentTarget.dataset.val }); },

  wrapLines(ctx, text, maxWidth, maxLines) {
    const capLines = maxLines || 600;
    const paragraphs = String(text || '').slice(0, 20000).split(/\r?\n/);
    const lines = [];
    for (let pIdx = 0; pIdx < paragraphs.length; pIdx++) {
      if (lines.length >= capLines) break;
      const p = paragraphs[pIdx];
      if (!p) { lines.push(''); continue; }
      const chars = Array.from(p);
      let line = '';
      for (let i = 0; i < chars.length; i++) {
        const test = line + chars[i];
        if (ctx.measureText(test).width > maxWidth && line) {
          lines.push(line);
          if (lines.length >= capLines) break;
          line = chars[i];
        } else {
          line = test;
        }
      }
      if (line && lines.length < capLines) lines.push(line);
    }
    return lines;
  },

  renderTextToPdf() {
    if (!this.data.docText.trim()) {
      wx.showToast({ title: '请输入文本内容', icon: 'none' });
      return;
    }
    wx.showLoading({ title: '排版生成中...' });
    wx.createSelectorQuery()
      .select('#pdfCanvas')
      .fields({ node: true, size: true })
      .exec(async (res) => {
        if (!res || !res[0] || !res[0].node) {
          wx.hideLoading();
          wx.showToast({ title: '画布初始化失败', icon: 'none' });
          return;
        }
        try {
          const canvas = res[0].node;
          const pageW = 794;
          const pageH = 1123;
          canvas.width = pageW;
          canvas.height = pageH;
          const ctx = canvas.getContext('2d');

          const bg = this.data.docTheme === 'paper' ? '#fbf9f4' : '#ffffff';
          const padX = 56;
          const lineH = 34;
          ctx.font = '22px sans-serif';
          const firstPageLines = 24;
          const nextPageLines = 27;
          const maxTotalLines = firstPageLines + nextPageLines * 19;
          const wrapped = this.wrapLines(ctx, this.data.docText, pageW - padX * 2, maxTotalLines + 1);
          const truncated = wrapped.length > maxTotalLines;
          const usedLines = truncated ? wrapped.slice(0, maxTotalLines) : wrapped;

          const pages = [];
          if (usedLines.length <= firstPageLines) {
            pages.push(usedLines);
          } else {
            pages.push(usedLines.slice(0, firstPageLines));
            for (let i = firstPageLines; i < usedLines.length; i += nextPageLines) {
              pages.push(usedLines.slice(i, i + nextPageLines));
            }
          }

          const fs = wx.getFileSystemManager();
          const jpegItems = [];
          let firstPreview = '';

          for (let p = 0; p < pages.length; p++) {
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, pageW, pageH);
            let y = 72;
            if (p === 0 && this.data.docTitle.trim()) {
              ctx.fillStyle = '#0f172a';
              ctx.font = 'bold 32px sans-serif';
              ctx.fillText(this.data.docTitle.trim(), padX, y);
              y += 24;
              ctx.strokeStyle = '#0d9488';
              ctx.lineWidth = 3;
              ctx.beginPath();
              ctx.moveTo(padX, y);
              ctx.lineTo(pageW - padX, y);
              ctx.stroke();
              y += 44;
            }
            ctx.fillStyle = '#1e293b';
            ctx.font = '22px sans-serif';
            pages[p].forEach((ln) => {
              ctx.fillText(ln, padX, y);
              y += lineH;
            });
            ctx.fillStyle = '#64748b';
            ctx.font = '16px sans-serif';
            ctx.fillText(`第 ${p + 1} / ${pages.length} 页 · 轻匣工具箱`, pageW - 220, pageH - 36);

            const tmpJpg = await new Promise((resolve, reject) => {
              wx.canvasToTempFilePath({
                canvas,
                fileType: 'jpg',
                quality: 0.9,
                success: (o) => resolve(o.tempFilePath),
                fail: reject
              });
            });
            if (p === 0) firstPreview = tmpJpg;
            const ab = fs.readFileSync(tmpJpg);
            jpegItems.push({ bytes: new Uint8Array(ab), width: pageW, height: pageH });
          }

          const pdfBytes = buildPdfFromJpegs(jpegItems, { pageMode: 'a4', marginPt: 0 });
          const outPath = `${wx.env.USER_DATA_PATH}/qingxia_doc_${Date.now()}.pdf`;
          fs.writeFileSync(outPath, pdfBytes.buffer);
          this.setData({ docPdfPath: outPath, docPreviewImg: firstPreview });
          wx.hideLoading();
          wx.showToast({
            title: truncated ? '已生成前 20 页 PDF' : `已生成 ${pages.length} 页 PDF`,
            icon: truncated ? 'none' : 'success'
          });
        } catch (e) {
          wx.hideLoading();
          wx.showToast({ title: '生成失败', icon: 'none' });
        }
      });
  },

  openDocPdf() {
    if (this.data.docPdfPath) {
      wx.openDocument({
        filePath: this.data.docPdfPath,
        fileType: 'pdf',
        showMenu: true,
        fail: () => wx.showToast({ title: '打开预览失败', icon: 'none' })
      });
    }
  },

  saveDocFirstImg() {
    saveImageToAlbum(this.data.docPreviewImg);
  }
});
