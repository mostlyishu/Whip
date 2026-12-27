import { useRef } from "react";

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
  Keyboard,
  X,
  LoaderCircle,
} from "lucide-react";

import "../styles/sidebar.css";

import BrandMark from "./ui/BrandMark";
import useFocusTrap from "../hooks/useFocusTrap";
import { modifierKey } from "../config/shortcuts";
import AccountMenu from "./account/AccountMenu";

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
  conversations = [],
  activeConversationId,
  historyLoading,
  historyError,
  onRefreshHistory,
  onSelectConversation,
  openingConversationId,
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
      ]
        .filter(Boolean)
        .join(" ")}
      aria-label="Main navigation"
      ref={sidebarRef}
      role={isMobile ? "dialog" : undefined}
      aria-modal={isMobile ? true : undefined}
    >
      {/* Sidebar header */}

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

      {/* New conversation */}

      <button
        type="button"
        className="new-chat-button"
        onClick={onNewChat}
        disabled={isLoading}
        title={`New chat (${modifierKey} + Shift + O)`}
        aria-label="New chat"
      >
        <Plus size={19} />

        {!collapsed && <span>New chat</span>}
      </button>

      {/* Main navigation */}

      <nav className="sidebar-nav">
        {navigationItems.map((item) => {
          const Icon = item.icon;

          return (
            <button
              type="button"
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

      {/* Conversation history */}

      {!collapsed && (
        <section
          className="sidebar-history"
          aria-label="Recent chats"
        >
          <h3 className="sidebar-label">
            Recent chats
          </h3>

          {/* Loading state */}

          {historyLoading &&
            conversations.length === 0 && (
              <div
                className="history-status"
                role="status"
              >
                Loading conversations...
              </div>
            )}

          {/* Error state */}

          {historyError && (
            <div className="history-status">
              <span role="alert">
                {historyError}
              </span>

              <button
                type="button"
                className="history-retry"
                onClick={onRefreshHistory}
              >
                Try again
              </button>
            </div>
          )}

          {/* Empty state */}

          {!historyLoading &&
            !historyError &&
            conversations.length === 0 && (
              <div className="history-status">
                Your conversations will appear here.
              </div>
            )}

          {/* Saved conversations */}

          {conversations.map((conversation) => {
            const isActive =
              conversation.id === activeConversationId;

            const isOpening =
              conversation.id === openingConversationId;

            return (
              <button
                type="button"
                key={conversation.id}
                className={`history-item ${isActive ? "active" : ""
                  }`}
                onClick={() =>
                  onSelectConversation(conversation.id)
                }
                disabled={isLoading || isOpening}
                aria-current={isActive ? true : undefined}
                aria-busy={isOpening}
                title={
                  conversation.title || "Untitled chat"
                }
              >
                {isOpening ? (
                  <LoaderCircle
                    size={16}
                    className="history-spinner"
                  />
                ) : (
                  <MessageSquare size={16} />
                )}

                <span className="history-item-title">
                  {conversation.title || "Untitled chat"}
                </span>
              </button>
            );
          })}
        </section>
      )}

      {/* Keyboard shortcuts */}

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

      {/* Account menu */}

      <div className="sidebar-footer">
        <AccountMenu collapsed={collapsed} />
      </div>
    </aside>
  );
}

export default Sidebar;