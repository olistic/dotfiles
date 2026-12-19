import { View, div, image, svg } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { agents, checking, closeOverlay, layout, openOverlay, panes, props, run, setShared, shared, spaces, theme, window } from "herdr";
import { liveSessionIds, sessionFiles, sessionTitle } from "./claude.js";

const LIMIT = 15;
const POLL_MS = 30000;
const HIDDEN_KEY = "claude-history.hidden";
const BLOCK_ID = "claude-history";
const COLUMN_ID = "sidebar-body";
const EXPANDED_SIZE_KEY = "claude-history.expanded-size";
// The heading's height: the title stays centered in it when folded.
const COLLAPSED_PX = 36;
const FADE = { duration: 160, easing: "ease-out" };

function age(ms) {
  const minutes = Math.floor(ms / 60000);
  if (minutes < 1) return "<1m";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? `${hours}h` : `${Math.floor(hours / 24)}d`;
}

function findNode(node, id) {
  if (node?.id === id) return node;
  for (const child of node?.children ?? []) {
    const found = findNode(child, id);
    if (found) return found;
  }
  return null;
}

// Mirrors sheet-side: below 160px the sidebar is a rail of icons, with no room for titles.
const sidebarFolded = () => (findNode(layout(), "sidebar")?.size?.px ?? 268) < 160;

function activeSpaceFolders() {
  const space = spaces().find(s => s.active);
  if (!space || space.machine) return { space, folders: [] };
  const tabs = new Set(space.tabs.map(tab => tab.id));
  const folders = [space.folder, ...panes().filter(pane => tabs.has(pane.tab)).map(pane => pane.cwd)];
  return { space, folders: [...new Set(folders.filter(Boolean))].sort() };
}

// The layout keeps the block's size, so collapsing survives restarts without state of our own.
const collapsed = () => (findNode(layout(), BLOCK_ID)?.size?.px ?? Infinity) <= COLLAPSED_PX;

// Herdr locks dividers per column, so History sits alone in "sidebar-body" and folding locks that
// column's divider; resize can't change `resizable`, so the whole tree goes through layout.set.
function toggleCollapsed() {
  const tree = JSON.parse(JSON.stringify(layout()));
  const block = findNode(tree, BLOCK_ID);
  const column = findNode(tree, COLUMN_ID);
  if (!block || !column) return;
  const folding = !collapsed();
  if (folding) setShared(EXPANDED_SIZE_KEY, block.size);
  block.size = folding ? { px: COLLAPSED_PX } : shared(EXPANDED_SIZE_KEY) ?? { weight: 1 };
  column.resizable = !folding;
  run("layout.set", { layout: tree });
}

const hiddenIds = () => new Set(shared(HIDDEN_KEY) ?? []);

export default class ClaudeHistory extends View {
  init(_props, cx) {
    if (props()?.menu) return;
    this.sessions = [];
    this.key = null;
    this.generation = 0;
    if (checking()) return;
    cx.timer.every(POLL_MS, (cx) => { if (window()?.visible) this.refresh(cx); });
  }

  refresh(cx) {
    const { folders } = activeSpaceFolders();
    const generation = ++this.generation;
    cx.spawn(async (cx) => {
      const [live, files] = await Promise.all([liveSessionIds(), sessionFiles(folders)]);
      const hidden = hiddenIds();
      const closed = files.filter(file => !live.has(file.id) && !hidden.has(file.id)).slice(0, LIMIT);
      const titles = await Promise.all(closed.map(file => sessionTitle(file.path)));
      if (generation !== this.generation) return;
      this.sessions = closed.map((file, i) => ({ ...file, title: titles[i] ?? file.id.slice(0, 8) }));
      cx.notify();
    });
  }

  // Herdr re-renders on any change to spaces, panes or agents; a Claude exiting is one of them.
  refreshOnChange(cx) {
    const { space, folders } = activeSpaceFolders();
    const key = JSON.stringify([space?.id, folders, agents().map(agent => agent.address), shared(HIDDEN_KEY)]);
    if (key === this.key || checking()) return;
    this.key = key;
    this.refresh(cx);
  }

  reopen(session) {
    const space = spaces().find(s => s.active);
    run("tab.new", { space: space?.id, folder: session.folder, argv: ["claude", "--resume", session.id] });
    this.sessions = this.sessions.filter(s => s.id !== session.id);
  }

  openMenu(session) {
    openOverlay({ mod: "claude-history", kind: "popup", width: 180, props: { menu: true, id: session.id } });
  }

  row(t, session, now) {
    return h_flex().id(`claude-history-${session.id}`).h(30).px(8).gap(7).rounded(7).flex_none().items_center()
      .hover(s => s.bg(t.hover)).cursor_pointer()
      .tooltip(`${session.title}\n${session.folder}`)
      .on_click(() => this.reopen(session))
      .on_mouse_down("right", (_e, cx) => { cx.stop_propagation(); this.openMenu(session); })
      .child(image("icons/claude.svg").size(15).flex_none())
      .child(div().flex_1().min_w(0).truncate().text_color(t.muted).child(session.title))
      .child(div().flex_none().text_size(11.5).text_color(t.dim).child(age(now - session.modified)));
  }

  // Both chevrons stay drawn so a fold crossfades them instead of swapping one for the other.
  chevron(name, shown) {
    return div().id(`claude-history-chevron-${name}`).absolute().top(0).left(0).opacity(shown ? 1 : 0)
      .transition("opacity", FADE).child(svg(`mods/claude-history/chevron-${name}.svg`).size(15));
  }

  // Matches sheet-side's header buttons (the Agents sort button).
  toggleButton(t, folded) {
    return h_flex().id("claude-history-toggle").size(26).flex_none().items_center().justify_center().rounded(7)
      .text_color(t.dim).hover(s => s.bg(t.hover).text_color(t.foreground)).cursor_pointer()
      .tooltip(folded ? "Show History" : "Collapse History")
      .on_click((_e, cx) => { cx.stop_propagation(); toggleCollapsed(); })
      .child(div().relative().size(15).child(this.chevron("up", folded)).child(this.chevron("down", !folded)));
  }

  heading(t, folded) {
    return h_flex().id("claude-history-heading").h(COLLAPSED_PX).flex_none().mx(8).px(8).gap(6).items_center()
      .text_size(11.5).font_medium().text_color(t.dim).cursor_pointer()
      .on_click(toggleCollapsed)
      .child("History")
      .when(this.sessions.length > 0, el => el.child(div().opacity(0.8).child(String(this.sessions.length))))
      .child(div().flex_1())
      .child(this.toggleButton(t, folded));
  }

  emptyState(t) {
    const remote = spaces().find(s => s.active)?.machine;
    const text = remote ? "History shows sessions on this computer only." : "Closed Claude sessions in this space show up here.";
    return div().px(16).text_size(12).line_height("18px").text_color(t.dim).child(text);
  }

  render(cx) {
    const t = theme();
    if (props()?.menu) return this.menu(t);
    if (sidebarFolded()) return div().size_full();
    this.refreshOnChange(cx);
    const folded = collapsed();
    const now = Date.now();
    // The list stays drawn while folded (clipped by the 36px block) so expanding fades it in.
    return v_flex().size_full().min_h(0).overflow_hidden().text_size(13)
      .child(this.heading(t, folded))
      .child(v_flex().id("claude-history-body").flex_1().min_h(0).opacity(folded ? 0 : 1).transition("opacity", FADE)
        .when(this.sessions.length === 0, el => el.child(this.emptyState(t)))
        .child(v_flex().id("claude-history-list").flex_1().min_h(0).px(8)
          .overflow_y_scrollbar().mode("hover").children(this.sessions.map(session => this.row(t, session, now)))));
  }

  menu(t) {
    const { id, overlay } = props();
    const hide = () => {
      setShared(HIDDEN_KEY, [...hiddenIds(), id]);
      closeOverlay(overlay);
    };
    return v_flex().p(4).text_size(13).child(
      h_flex().id("claude-history-hide").h(28).px(8).rounded(6).items_center().cursor_pointer()
        .text_color(t.foreground).hover(s => s.bg(t.hover)).on_click(hide).child("Hide from History"));
  }
}
