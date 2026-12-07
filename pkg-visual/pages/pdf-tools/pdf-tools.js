const { buildPdfFromJpegs } = require('../../../utils/pdf');
const { saveImageToAlbum } = require('../../../utils/common');

Page({
  onShow() {
    const a = getApp();
    if (a && a.applyPageNav) a.applyPageNav("文本转多页 PDF");
  },

  data: {
    docTitle: '轻匣文档笔记',
    docText: '在这里粘贴或输入长文本，支持自动换行分页，纯本地生成标准多页 A4 PDF 或预览图。\n\n• 纯设备端离线排版，无网络传输或云端存储\n• 生成后可直接在手机本地预览或保存首图至相册',
    docTheme: 'paper',
    docPdfPath: '',
    docPreviewImg: ''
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
