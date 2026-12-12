
import {
  useState,
  useRef,
  useEffect,
  useId,
} from "react";

import {
  ChevronsUpDown,
  UserRound,
  Settings,
  LogOut,
  LoaderCircle,
} from "lucide-react";

import useAuth from "../../hooks/useAuth";

import "../../styles/account.css";

function AccountMenu({ collapsed = false }) {
  const { user, signOut } = useAuth();

  const [isOpen, setIsOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] =
    useState(false);

  const [error, setError] = useState("");

  const menuRef = useRef(null);
  const triggerRef = useRef(null);
  const signOutRef = useRef(null);

  const panelId = useId();

  const email = user?.email || "";
  const metadata = user?.user_metadata ?? {};

  const displayName =
    [
      metadata.display_name,
      metadata.full_name,
      metadata.name,
    ]
      .find(
        (value) =>
          typeof value === "string" &&
          value.trim().length > 0
      )
      ?.trim() ||
    email.split("@")[0] ||
    "Whip user";

  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

  useEffect(() => {
    if (!isOpen) return;

    signOutRef.current?.focus();

    function handleOutsideClick(event) {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target)
      ) {
        setIsOpen(false);
      }
    }

    document.addEventListener(
      "pointerdown",
      handleOutsideClick
    );

    return () => {
      document.removeEventListener(
        "pointerdown",
        handleOutsideClick
      );
    };
  }, [isOpen]);

  function handleKeyDown(event) {
    if (event.key === "Escape" && isOpen) {
      event.preventDefault();
      event.stopPropagation();

      setIsOpen(false);
      triggerRef.current?.focus();
    }
  }

  function handleBlur(event) {
    if (
      event.relatedTarget &&
      !event.currentTarget.contains(
        event.relatedTarget
      )
    ) {
      setIsOpen(false);
    }
  }

  async function handleSignOut() {
    if (isSigningOut) return;

    setError("");
    setIsSigningOut(true);

    try {
      await signOut();
    } catch {
      setError(
        "Unable to sign out. Please try again."
      );
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    <div
      ref={menuRef}
      className={`account-menu ${
        collapsed ? "account-menu-collapsed" : ""
      }`}
      onKeyDown={handleKeyDown}
      onBlur={handleBlur}
    >
      <button
        ref={triggerRef}
        type="button"
        className={`account-trigger ${
          isOpen ? "account-trigger-active" : ""
        }`}
        onClick={() => {
          setError("");
          setIsOpen((current) => !current);
        }}
        aria-label={`Account options for ${displayName}`}
        aria-expanded={isOpen}
        aria-controls={
          isOpen ? panelId : undefined
        }
        title={collapsed ? displayName : undefined}
      >
        <div
          className="account-avatar"
          aria-hidden="true"
        >
          {initials}
        </div>

        {!collapsed && (
          <>
            <div className="account-info">
              <strong>{displayName}</strong>
              <span>Personal workspace</span>
            </div>

            <ChevronsUpDown
              size={16}
              className="account-chevron"
              aria-hidden="true"
            />
          </>
        )}
      </button>

      {isOpen && (
        <div
          id={panelId}
          className="account-popover"
          role="group"
          aria-label="Account options"
        >
          <div className="account-popover-header">
            <strong>{displayName}</strong>
            <span>{email}</span>
          </div>

          <div className="account-divider" />

          <button
            type="button"
            className="account-menu-item"
            disabled
            title="Profile coming soon"
          >
            <UserRound size={17} aria-hidden="true" />
            <span>My profile</span>
          </button>

          <button
            type="button"
            className="account-menu-item"
            disabled
            title="Settings coming soon"
          >
            <Settings size={17} aria-hidden="true" />
            <span>Settings</span>
          </button>

          <div className="account-divider" />

          {error && (
            <p className="account-error" role="alert">
              {error}
            </p>
          )}

          <button
            ref={signOutRef}
            type="button"
            className="account-menu-item account-signout"
            onClick={handleSignOut}
            aria-disabled={isSigningOut}
            aria-busy={isSigningOut}
          >
            {isSigningOut ? (
              <LoaderCircle
                size={17}
                className="auth-spinner"
                aria-hidden="true"
              />
            ) : (
              <LogOut size={17} aria-hidden="true" />
            )}

            <span>
              {isSigningOut
                ? "Signing out..."
                : "Sign out"}
            </span>
          </button>
        </div>
      )}
    </div>
  );
}

export default AccountMenu;
