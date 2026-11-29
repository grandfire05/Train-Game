// 화면 상태(선택·호버·현재 도구). 도메인 상태와 분리한다.
export class ViewState {
  constructor(events) { this.events = events; this.selection = null; this.hover = null; this.tool = null; this.menuRoute = null; this.menuStop = null; }

  select(sel) { this.selection = sel; this.events.emit('selection:changed', sel); }
  isSelected(ref) { return !!this.selection && this.selection.ref === ref; }
  selectedRoute() { return this.selection && this.selection.kind === 'route' ? this.selection.ref : null; }
  selectedBuilding() { return this.selection && this.selection.kind === 'building' ? this.selection.ref : null; }
  highlightedRoute() { return (this.tool && this.tool.highlightRoute && this.tool.highlightRoute()) || this.menuRoute || this.selectedRoute(); }
  setTool(tool) { if (this.tool) this.tool.deactivate(); this.tool = tool; tool.activate(); this.events.emit('tool:changed', tool); }
}
