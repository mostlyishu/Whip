import {
  useState,
  useRef,
  useEffect,
  useId,
} from "react";

import {
  ArrowUpRight,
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

  /* ======================================
     POPOVER LIFECYCLE
  ====================================== */

  useEffect(() => {
    if (!isOpen) return;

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

  /* ======================================
   OBSIDIAN CAPSULE PRISM TRACKING
====================================== */

function handleAccountPrism(event) {
  if (
    event.pointerType !== "mouse" ||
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
    "--account-prism-x",
    `${x}px`
  );

  button.style.setProperty(
    "--account-prism-y",
    `${y}px`
  );
}

  /* ======================================
     KEYBOARD INTERACTION
  ====================================== */

  function handleKeyDown(event) {
    if (event.key === "Escape" && isOpen) {
      event.preventDefault();
      event.stopPropagation();

      triggerRef.current?.focus();

      setIsOpen(false);

      return;
    }

    if (
      event.key === "ArrowDown" &&
      isOpen &&
      event.target === triggerRef.current
    ) {
      event.preventDefault();

      signOutRef.current?.focus();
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

  /* ======================================
     SIGN OUT
  ====================================== */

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

  /* ======================================
     ACCOUNT INTERFACE
  ====================================== */

  return (
    <div
      ref={menuRef}
      className={`account-menu ${
        collapsed
          ? "account-menu-collapsed"
          : ""
      }`}
      onKeyDown={handleKeyDown}
      onBlur={handleBlur}
    >
      {/* Account trigger */}

      <button
        ref={triggerRef}
        type="button"
        className={`account-trigger ${isOpen
            ? "account-trigger-active"
            : ""
          }`}
        onClick={() => {
          setError("");
          setIsOpen((current) => !current);
        }}
        onPointerEnter={handleAccountPrism}
        onPointerMove={handleAccountPrism}
        aria-label={`Account options for ${displayName}`}
        aria-expanded={isOpen}
        aria-controls={panelId}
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

            <ArrowUpRight
              size={16}
              strokeWidth={1.7}
              className="account-chevron"
              aria-hidden="true"
            />
          </>
        )}
      </button>

      {/* Floating account popover */}

      <div
        id={panelId}
        className={`account-popover ${
          isOpen
            ? "account-popover-open"
            : ""
        }`}
        role="group"
        aria-label="Account options"
        aria-hidden={!isOpen}
        inert={!isOpen}
      >
        {/* Account identity */}

        <div className="account-popover-header">
          <strong>{displayName}</strong>

          <span>{email}</span>
        </div>

        <div className="account-divider" />

        {/* Profile */}

        <button
          type="button"
          className="account-menu-item"
          disabled
          title="Profile coming soon"
        >
          <UserRound
            size={17}
            aria-hidden="true"
          />

          <span>My profile</span>
        </button>

        {/* Settings */}

        <button
          type="button"
          className="account-menu-item"
          disabled
          title="Settings coming soon"
        >
          <Settings
            size={17}
            aria-hidden="true"
          />

          <span>Settings</span>
        </button>

        <div className="account-divider" />

        {/* Error state */}

        {error && (
          <p
            className="account-error"
            role="alert"
          >
            {error}
          </p>
        )}

        {/* Sign out */}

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
            <LogOut
              size={17}
              aria-hidden="true"
            />
          )}

          <span>
            {isSigningOut
              ? "Signing out..."
              : "Sign out"}
          </span>
        </button>
      </div>
    </div>
  );
}

export default AccountMenu;