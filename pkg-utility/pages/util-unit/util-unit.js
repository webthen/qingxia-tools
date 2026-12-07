const { UNIT_GROUPS, convertUnitGroup } = require('../../../utils/color-biz');
const { copyText } = require('../../../utils/common');

const TABS = [
  { id: 'length', name: '长度' },
  { id: 'weight', name: '重量' },
  { id: 'area', name: '面积' },
  { id: 'volume', name: '体积' },
  { id: 'temp', name: '温度' },
  { id: 'speed', name: '速度' },
  { id: 'bytes', name: '数据字节' }
];

Page({
  onShow() {
    const a = getApp();
    if (a && a.applyPageNav) a.applyPageNav("全能单位换算");
  },

  data: {
    tabs: TABS,
    groupKey: 'length',
    inputValue: '1',
    fromUnit: 'm',
    unitsList: [],
    results: []
  },

  onLoad() {
    this.switchGroup('length');
  },

  onTapGroup(e) {
    this.switchGroup(e.currentTarget.dataset.id);
  },

  switchGroup(key) {
    const unitsList = key === 'temp'
      ? [{ id: 'c', name: '摄氏度 (°C)' }, { id: 'f', name: '华氏度 (°F)' }, { id: 'k', name: '开尔文 (K)' }]
      : UNIT_GROUPS[key].units;
    const fromUnit = unitsList[0].id;
    this.setData({ groupKey: key, unitsList, fromUnit }, () => this.recompute());
  },

  onInputVal(e) {
    this.setData({ inputValue: e.detail.value }, () => this.recompute());
  },

  onSelectUnit(e) {
    this.setData({ fromUnit: e.currentTarget.dataset.id }, () => this.recompute());
  },

  recompute() {
    const results = convertUnitGroup(this.data.groupKey, this.data.inputValue, this.data.fromUnit);
    this.setData({ results });
  },

  copyVal(e) {
    copyText(String(e.currentTarget.dataset.val), '数值已复制');
  }
});
