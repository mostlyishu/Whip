import { useEffect, useRef } from "react";
import { Keyboard, X } from "lucide-react";

import { shortcuts } from "../config/shortcuts";

import "../styles/shortcuts.css";

function KeyboardShortcuts({ onClose }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;

    dialog.showModal();

    return () => {
      if (dialog.open) {
        dialog.close();
      }
    };
  }, []);

  function handleCancel(event) {
    event.preventDefault();
    onClose();
  }

  function handleBackdropClick(event) {
    if (event.target === event.currentTarget) {
      onClose();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="shortcuts-dialog"
      aria-labelledby="shortcuts-title"
      aria-describedby="shortcuts-description"
      onCancel={handleCancel}
      onClick={handleBackdropClick}
    >
      <div className="shortcuts-panel">
        <header className="shortcuts-header">
          <div className="shortcuts-icon">
            <Keyboard size={23} />
          </div>

          <div className="shortcuts-heading">
            <h2 id="shortcuts-title">
              Keyboard shortcuts
            </h2>

            <p id="shortcuts-description">
              Less clicking. More creating.
            </p>
          </div>

          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="Close keyboard shortcuts"
            title="Close"
            autoFocus
          >
            <X size={20} />
          </button>
        </header>

        <div className="shortcuts-content">
          {shortcuts.map((group) => (
            <section
              className="shortcut-group"
              key={group.title}
            >
              <h3>{group.title}</h3>

              {group.items.map((shortcut) => (
                <div
                  className="shortcut-row"
                  key={shortcut.label}
                >
                  <span>{shortcut.label}</span>

                  <div className="shortcut-keys">
                    {shortcut.keys.map((key) => (
                      <kbd key={key}>{key}</kbd>
                    ))}
                  </div>
                </div>
              ))}
            </section>
          ))}
        </div>

        <footer className="shortcuts-footer">
          Think. Ask. Whip.
        </footer>
      </div>
    </dialog>
  );
}

export default KeyboardShortcuts;