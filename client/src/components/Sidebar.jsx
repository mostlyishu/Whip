function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        WHIP
      </div>

      <button className="new-chat-button">
        + New Chat
      </button>

      <div className="conversation-list">
        <p className="conversation-title">Recent</p>
        <p className="conversation-item">Welcome to Whip</p>
      </div>
    </aside>
  );
}

export default Sidebar;