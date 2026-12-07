const { diffLines } = require('../../../utils/text-algo');

Page({
  onShow() {
    const a = getApp();
    if (a && a.applyPageNav) a.applyPageNav("两段文本差异对比");
  },

  data: {
    oldText: '第一行：保持不变\n第二行：旧版本价格 ¥199\n第三行：将被删除的内容\n第四行：结尾',
    newText: '第一行：保持不变\n第二行：新版本价格 ¥149\n第四行：结尾\n第五行：新增优惠说明',
    diffRows: [],
    diffSummary: { add: 0, del: 0, same: 0 }
  },

  onLoad() {
    this.runDiff();
  },

  onOldInput(e) { this.setData({ oldText: e.detail.value }, () => this.runDiff()); },
  onNewInput(e) { this.setData({ newText: e.detail.value }, () => this.runDiff()); },

  runDiff() {
    const rows = diffLines(this.data.oldText, this.data.newText);
    let add = 0, del = 0, same = 0;
    rows.forEach((r) => {
      if (r.type === 'add') add++;
      else if (r.type === 'del') del++;
      else same++;
    });
    this.setData({ diffRows: rows.slice(0, 400), diffSummary: { add, del, same } });
  }
});
