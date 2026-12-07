const { saveImageToAlbum, pad2 } = require('../../../utils/common');
const { toRmbUpper } = require('../../../utils/color-biz');

Page({
  onShow() {
    const a = getApp();
    if (a && a.applyPageNav) a.applyPageNav("个人收支与报价清单");
  },

  data: {
    docType: '收支清单',
    seller: '轻匣工作室',
    buyer: '客户公司 / 个人',
    docNo: 'QX-20261207-01',
    items: [
      { name: '小程序设计与开发服务', qty: '1', price: '3000' },
      { name: '云服务器部署调试', qty: '1', price: '500' }
    ],
    totalYuan: '3500.00',
    totalUpper: '',
    outImg: ''
  },

  onLoad() {
    this.recalc();
  },

  setDocType(e) { this.setData({ docType: e.currentTarget.dataset.val }); },
  onField(e) { this.setData({ [e.currentTarget.dataset.k]: e.detail.value }); },

  onItemInput(e) {
    const { idx, f } = e.currentTarget.dataset;
    const key = `items[${idx}].${f}`;
    this.setData({ [key]: e.detail.value }, () => this.recalc());
  },

  addItem() {
    if (this.data.items.length >= 25) {
      wx.showToast({ title: '最多添加 25 条明细', icon: 'none' });
      return;
    }
    const items = this.data.items.concat([{ name: '新增项目', qty: '1', price: '100' }]);
    this.setData({ items }, () => this.recalc());
  },

  removeItem(e) {
    if (this.data.items.length <= 1) return;
    const items = this.data.items.slice();
    items.splice(e.currentTarget.dataset.idx, 1);
    this.setData({ items }, () => this.recalc());
  },

  recalc() {
    let sum = 0;
    this.data.items.forEach((it) => {
      const q = Math.max(0, Number(it.qty) || 0);
      const p = Math.max(0, Number(it.price) || 0);
      sum += q * p;
    });
    if (sum >= 1e12) sum = 999999999999.99;
    this.setData({
      totalYuan: sum.toFixed(2),
      totalUpper: toRmbUpper(sum)
    });
  },

  generatePoster() {
    wx.showLoading({ title: '生成单据图...' });
    wx.createSelectorQuery()
      .select('#invCanvas')
      .fields({ node: true, size: true })
      .exec((res) => {
        if (!res || !res[0] || !res[0].node) {
          wx.hideLoading();
          wx.showToast({ title: '画布初始化失败', icon: 'none' });
          return;
        }
        const canvas = res[0].node;
        const w = 820;
        const rowH = 54;
        const h = 440 + this.data.items.length * rowH;
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2;
        ctx.strokeRect(24, 24, w - 48, h - 48);

        ctx.fillStyle = '#0d9488';
        ctx.fillRect(24, 24, w - 48, 88);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 34px sans-serif';
        ctx.fillText(this.data.docType, 48, 80);
        ctx.font = '20px monospace';
        ctx.fillText(`NO: ${this.data.docNo}`, w - 260, 78);

        const now = new Date();
        const localDate = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
        ctx.fillStyle = '#0f172a';
        ctx.font = '22px sans-serif';
        ctx.fillText(`开具方：${this.data.seller}`, 48, 152);
        ctx.fillText(`客户/抬头：${this.data.buyer}`, 48, 190);
        ctx.fillText(`日期：${localDate}`, w - 240, 152);

        // Table header
        let y = 230;
        ctx.fillStyle = '#0f766e';
        ctx.fillRect(48, y, w - 96, 44);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 20px sans-serif';
        ctx.fillText('项目名称', 64, y + 29);
        ctx.fillText('数量', 450, y + 29);
        ctx.fillText('单价', 550, y + 29);
        ctx.fillText('小计', 665, y + 29);
        y += 44;

        this.data.items.forEach((it) => {
          ctx.strokeStyle = '#d4cdc0';
          ctx.lineWidth = 1;
          ctx.strokeRect(48, y, w - 96, rowH);
          ctx.fillStyle = '#111111';
          ctx.font = '20px sans-serif';
          const sub = ((Number(it.qty) || 0) * (Number(it.price) || 0)).toFixed(2);
          ctx.fillText((it.name || '').slice(0, 18), 64, y + 34);
          ctx.fillText(String(it.qty), 455, y + 34);
          ctx.fillText(String(it.price), 550, y + 34);
          ctx.fillText('¥' + sub, 665, y + 34);
          y += rowH;
        });

        y += 42;
        ctx.fillStyle = '#111111';
        ctx.font = 'bold 28px sans-serif';
        ctx.fillText(`合计金额：¥ ${this.data.totalYuan}`, 48, y);
        y += 38;
        ctx.font = '20px sans-serif';
        ctx.fillStyle = '#555555';
        ctx.fillText(`大写：${this.data.totalUpper}`, 48, y);

        wx.canvasToTempFilePath({
          canvas,
          fileType: 'png',
          success: (out) => {
            this.setData({ outImg: out.tempFilePath });
            wx.hideLoading();
          },
          fail: () => wx.hideLoading()
        });
      });
  },

  saveImg() { saveImageToAlbum(this.data.outImg); },
  previewImg() { if (this.data.outImg) wx.previewImage({ urls: [this.data.outImg] }); }
});
