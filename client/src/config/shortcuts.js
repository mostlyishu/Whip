export const isMac = /Mac|iPhone|iPad|iPod/i.test(
  navigator.platform
);

export const modifierKey = isMac ? "⌘" : "Ctrl";

export const shortcuts = [
  {
    title: "Navigation",
    items: [
      {
        label: "New chat",
        keys: [modifierKey, "Shift", "O"],
      },
      {
        label: "Toggle sidebar",
        keys: [modifierKey, "Shift", "B"],
      },
      {
        label: "Focus composer",
        keys: [modifierKey, "Shift", "K"],
      },
      {
        label: "Keyboard shortcuts",
        keys: [modifierKey, "/"],
      },
      {
        label: "Search chats",
        keys: [modifierKey, "K"],
      },
    ],
  },
  {
    title: "Conversation",
    items: [
      {
        label: "Send message",
        keys: ["Enter"],
      },
      {
        label: "New line",
        keys: ["Shift", "Enter"],
      },
      {
        label: "Stop generation",
        keys: ["Esc"],
      },
    ],
  },
];