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
  Pin,
  Archive,
} from "lucide-react";

import "../styles/sidebar.css";
import "../styles/conversation-actions.css";

import useFocusTrap from "../hooks/useFocusTrap";
import { modifierKey } from "../config/shortcuts";
import AccountMenu from "./account/AccountMenu";
import { groupConversations } from "../utils/groupConversations";
import ConversationActions from "./ConversationActions";

const navigationItems = [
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
  onOpenSearch,
  onRenameConversation,
  onTogglePin,
  pinningConversationId,
  pinError,
  onDismissPinError,
  onArchiveConversation,
  archivingConversationId,
  archiveError,
  onDismissArchiveError,
  onOpenArchives,
  onDeleteConversation,
}) {
  const sidebarRef = useRef(null);

  useFocusTrap(sidebarRef, isMobile);

  const historyGroups =
    groupConversations(conversations);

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
      function handleNewChatPrism(event) {
  if (
    event.pointerType !== "mouse" ||
    event.currentTarget.disabled ||
    window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches
  ) {
    return;
  }

  const button = event.currentTarget;
  const rect = button.getBoundingClientRect();

  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;

  button.style.setProperty(
    "--prism-x",
    `${x}px`
  );

  button.style.setProperty(
    "--prism-y",
    `${y}px`
  );
}
function handleNavigationLight(event) {
  if (
    event.pointerType !== "mouse" ||
    window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches
  ) {
    return;
  }

  const item = event.target.closest(".nav-item");

  if (
    !item ||
    item.disabled ||
    !event.currentTarget.contains(item)
  ) {
    return;
  }

  const rect = item.getBoundingClientRect();

  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;

  item.style.setProperty(
    "--nav-light-x",
    `${x}px`
  );

  item.style.setProperty(
    "--nav-light-y",
    `${y}px`
  );
}
function handleHistoryLight(event) {
  if (
    event.pointerType !== "mouse" ||
    window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches
  ) {
    return;
  }

  const item =
    event.target.closest(".history-item");

  if (
    !item ||
    item.disabled ||
    !event.currentTarget.contains(item)
  ) {
    return;
  }

  const rect = item.getBoundingClientRect();

  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;

  item.style.setProperty(
    "--history-light-x",
    `${x}px`
  );

  item.style.setProperty(
    "--history-light-y",
    `${y}px`
  );
}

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
    <img
      key="whip-icon"
      src="/brand/whip-icon.png"
      alt="Whip"
      className="sidebar-brand-icon"
      draggable={false}
    />
  ) : (
    <img
      key="whip-wordmark"
      src="/brand/whip-wordmark.png"
      alt="Whip"
      className="sidebar-brand-wordmark"
      draggable={false}
    />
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
        onPointerEnter={handleNewChatPrism}
        onPointerMove={handleNewChatPrism}
      >
        <Plus size={19} />

        {!collapsed && <span>New chat</span>}
      </button>

      {/* Main navigation */}

      <nav className="sidebar-nav">
        <button
          type="button"
          className="nav-item"
          onClick={onOpenSearch}
          disabled={isLoading}
          aria-label="Search chats"
          aria-haspopup="dialog"
          title={`Search chats (${modifierKey} + K)`}
          onPointerMove={handleNavigationLight}
        >
          <Search size={18} />

          {!collapsed && (
            <>
              <span>Search chats</span>

              <kbd className="sidebar-shortcut-key">
                {modifierKey} K
              </kbd>
            </>
          )}
        </button>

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
      <button
        type="button"
        className="nav-item"
        onClick={onOpenArchives}
        disabled={
          isLoading ||
          Boolean(pinningConversationId) ||
          Boolean(archivingConversationId)
        }
        aria-label="Archived chats"
        aria-haspopup="dialog"
        title="Archived chats"
      >
        <Archive size={18} />

        {!collapsed && (
          <span>Archived chats</span>
        )}
      </button>

      <div className="sidebar-divider" />

      {/* Grouped conversation history */}

      {!collapsed && (
        <section
          className="sidebar-history"
          aria-label="Conversation history"
          onPointerMove={handleHistoryLight}
        >
          <h3 className="sidebar-label">
            Recent chats
          </h3>
          {pinError && (
  <div
    className="history-action-error"
    role="alert"
  >
    <span>{pinError}</span>
              {archiveError && (
                <div
                  className="history-action-error"
                  role="alert"
                >
                  <span>{archiveError}</span>

                  <button
                    type="button"
                    onClick={onDismissArchiveError}
                    aria-label="Dismiss archive error"
                  >
                    <X size={14} />
                  </button>
                </div>
              )}

    <button
      type="button"
      onClick={onDismissPinError}
      aria-label="Dismiss error"
    >
      <X size={14} />
    </button>
  </div>
)}

          {historyLoading &&
            conversations.length === 0 && (
              <div
                className="history-status"
                role="status"
              >
                Loading conversations...
              </div>
            )}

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

          {!historyLoading &&
            !historyError &&
            conversations.length === 0 && (
              <div className="history-status">
                Your conversations will appear here.
              </div>
            )}

          {historyGroups.map((group) => (
            <div
              className="history-group"
              key={group.id}
            >
              <h4 className="history-group-label">
                {group.label}
              </h4>

              <div className="history-group-items">
                {group.conversations.map(
                  (conversation) => {
                    const isActive =
                      conversation.id ===
                      activeConversationId;

                    const isOpening =
                      conversation.id ===
                      openingConversationId;

                    return (
                      <div
                        className="history-row"
                        key={conversation.id}
                      >
                        <button
                          type="button"
                          className={`history-item ${
                            isActive ? "active" : ""
                          }`}
                          onClick={() =>
                            onSelectConversation(
                              conversation.id
                            )
                          }
                          disabled={
                            isLoading || isOpening
                          }
                          aria-current={
                            isActive
                              ? "page"
                              : undefined
                          }
                          aria-busy={isOpening}
                          title={
                            conversation.title ||
                            "Untitled chat"
                          }
                        >
                          {isOpening ? (
                            <LoaderCircle
                              size={16}
                              className="history-spinner"
                              aria-hidden="true"
                            />
                          ) : conversation.is_pinned ? (
                            <Pin
                              size={15}
                              className="history-pin-icon"
                              aria-hidden="true"
                            />
                          ) : (
                            <MessageSquare
                              size={16}
                              aria-hidden="true"
                            />
                          )}

                          <span className="history-item-title">
                            {conversation.title ||
                              "Untitled chat"}
                          </span>
                        </button>

                        <ConversationActions
                          conversation={conversation}
                          onRename={onRenameConversation}
                          onTogglePin={onTogglePin}
                          onArchive={onArchiveConversation}
                          onDelete={onDeleteConversation}
                          isPinning={
                            pinningConversationId === conversation.id
                          }
                          isArchiving={
                            archivingConversationId === conversation.id
                          }
                          disabled={
                            isLoading ||
                            isOpening ||
                            Boolean(pinningConversationId) ||
                            Boolean(archivingConversationId)
                          }
                        />
                      </div>
                    );
                  }
                )}
              </div>
            </div>
          ))}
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