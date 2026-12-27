import {
  useState,
  useEffect,
  isValidElement,
} from "react";

import {
  Copy,
  Check,
  AlertCircle,
} from "lucide-react";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import CodeBlock from "./CodeBlock";
import BrandMark from "./ui/BrandMark";

import "../styles/message.css";

function Message({ message }) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);

  const isUser = message.role === "user";

  useEffect(() => {
    if (!copied && !copyError) return;

    const timer = setTimeout(() => {
      setCopied(false);
      setCopyError(false);
    }, 2000);

    return () => clearTimeout(timer);
  }, [copied, copyError]);

  async function copyMessage() {
    try {
      await navigator.clipboard.writeText(
        message.content
      );

      setCopied(true);
      setCopyError(false);
    } catch (error) {
      console.error("Copy failed:", error);
      setCopyError(true);
    }
  }

  // Error message
  if (message.type === "error") {
    return (
      <div className="message-error" role="alert">
        <AlertCircle size={20} />

        <div>
          <strong>Something went wrong</strong>
          <p>{message.content}</p>
        </div>
      </div>
    );
  }

  // Normal message
  return (
    <article
      className={`message-row ${
        isUser ? "user-row" : "assistant-row"
      }`}
    >
      {!isUser && (
        <div className="assistant-avatar">
          <BrandMark size={21} />
        </div>
      )}

      <div className="message-body">
        {!isUser && (
          <div className="message-author">
            Whip
          </div>
        )}

        {isUser ? (
          <div className="user-message-content">
            {message.content}
          </div>
        ) : (
          <div className="markdown-content">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                a: ({ href, children, title }) => (
                  <a
                    href={href}
                    title={title}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {children}
                  </a>
                ),

                table: ({ children }) => (
                  <div className="table-wrapper">
                    <table>{children}</table>
                  </div>
                ),

                pre: ({ children }) => {
                  if (
                    isValidElement(children) &&
                    children.type === "code"
                  ) {
                    const className =
                      children.props.className || "";

                    const match =
                      /language-([^\s]+)/.exec(
                        className
                      );

                    const language =
                      match?.[1] || "";

                    const code = String(
                      children.props.children ?? ""
                    ).replace(/\n$/, "");

                    return (
                      <CodeBlock
                        code={code}
                        language={language}
                      />
                    );
                  }

                  return <pre>{children}</pre>;
                },

                img: ({ alt }) => (
                  <span className="markdown-image-placeholder">
                    [Image: {alt || "External image"}]
                  </span>
                ),
              }}
            >
              {message.content}
            </ReactMarkdown>

            {message.isStreaming && (
              <span
                className="streaming-cursor"
                aria-hidden="true"
              />
            )}
              {message.isUnconfirmed ? (
  <div
    className="generation-stopped generation-unconfirmed"
    role="status"
  >
    Response interrupted — save status unconfirmed
  </div>
) : message.isFailed ? (
  <div
    className="generation-stopped generation-failed"
    role="status"
  >
    Generation failed
  </div>
) : message.isStopped ? (
  <div
    className="generation-stopped"
    role="status"
  >
    Generation stopped
  </div>
) : null}
          </div>
        )}

        {!message.isStreaming && message.content.length > 0 && (
          <div className="message-actions">
            <button
              className="message-action"
              onClick={copyMessage}
              title="Copy message"
              aria-label={
                copied
                  ? "Message copied"
                  : "Copy message"
              }
            >
              {copied ? (
                <Check size={16} />
              ) : (
                <Copy size={16} />
              )}
            </button>

            <span
              className="copy-feedback"
              role="status"
            >
              {copied
                ? "Copied"
                : copyError
                  ? "Copy failed"
                  : ""}
            </span>
          </div>
        )}
      </div>
    </article>
  );
}

export default Message;