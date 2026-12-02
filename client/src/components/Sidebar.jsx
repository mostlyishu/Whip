import {
  Plus,
  Search,
  Compass,
  Layers,
  Bot,
  FolderOpen,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Keyboard,
  X,
} from "lucide-react";

import "../styles/sidebar.css";
import BrandMark from "./ui/BrandMark";
import { useRef } from "react";
import useFocusTrap from "../hooks/useFocusTrap";
import { modifierKey } from "../config/shortcuts";

const navigationItems = [
  { label: "Search chats", icon: Search },
  { label: "Explore", icon: Compass },
  { label: "Workspaces", icon: Layers },
  { label: "Assistants", icon: Bot },
  { label: "Library", icon: FolderOpen },
];

function Sidebar({
  onNewChat,
  collapsed,
  isMobile,
  onToggle,
  isLoading,
  onOpenShortcuts,
}) {
  const ToggleIcon = isMobile
    ? X
    : collapsed
      ? PanelLeftOpen
      : PanelLeftClose;

  const toggleLabel = isMobile
    ? "Close navigation"
    : collapsed
      ? "Expand sidebar"
      : "Collapse sidebar";
      const sidebarRef = useRef(null);

    useFocusTrap(sidebarRef, isMobile);

  return (
    <aside
      className={[
        "sidebar",
        collapsed ? "sidebar-collapsed" : "",
        isMobile ? "sidebar-mobile" : "",
      ].filter(Boolean).join(" ")}
      aria-label="Main navigation"
          ref={sidebarRef}
          role={isMobile ? "dialog" : undefined}
          aria-modal={isMobile ? true : undefined}
    >
      <div className="sidebar-header">
              <div className="brand-logo">
                  {collapsed ? (
                      <BrandMark size={28} />
                  ) : (
                      "whip."
                  )}
              </div>

        <button
          type="button"
          className="icon-button sidebar-toggle"
          onClick={onToggle}
          aria-label={toggleLabel}
          aria-expanded={!collapsed}
          title={`${toggleLabel} (${modifierKey} + Shift + B)`}
        >
          <ToggleIcon size={19} />
        </button>
      </div>

      <button
        className="new-chat-button"
        onClick={onNewChat}
        disabled={isLoading}
        title={`New chat (${modifierKey} + Shift + O)`}
        aria-label="New chat"
      >
        <Plus size={19} />
        {!collapsed && <span>New chat</span>}
      </button>

      <nav className="sidebar-nav">
        {navigationItems.map((item) => {
          const Icon = item.icon;

          return (
            <button
              key={item.label}
              className="nav-item"
              title={`${item.label} — coming soon`}
              aria-label={item.label}
              disabled
            >
              <Icon size={18} />

              {!collapsed && (
                <span>{item.label}</span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="sidebar-divider" />

      {!collapsed && (
        <section className="sidebar-history">
          <h3 className="sidebar-label">
            Recent chats
          </h3>

          <div className="history-item active">
            <MessageSquare size={16} />
            <span>Current conversation</span>
          </div>
        </section>
      )}

      <button
  type="button"
  className="nav-item shortcuts-trigger"
  onClick={onOpenShortcuts}
  title={`Keyboard shortcuts (${modifierKey} + /)`}
  aria-label="Keyboard shortcuts"
>
  <Keyboard size={18} />

  {!collapsed && (
    <>
      <span>Shortcuts</span>

      <kbd className="sidebar-shortcut-key">
        {modifierKey} /
      </kbd>
    </>
  )}
</button>

      <div className="sidebar-footer">
        <div className="workspace-avatar">
          W
        </div>

        {!collapsed && (
          <>
            <div className="workspace-info">
              <span>My workspace</span>
              <small>Personal</small>
            </div>

            <button
              className="icon-button"
              aria-label="Settings"
              title="Settings coming soon"
              disabled
            >
              <Settings size={18} />
            </button>
          </>
        )}
      </div>
    </aside>
  );
}

export default Sidebar;