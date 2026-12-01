import { useEffect, useState } from "react";
import {
  Code2,
  Copy,
  Check,
  ListOrdered,
} from "lucide-react";

import {
  highlightCode,
  normalizeLanguage,
} from "../services/highlighter";

import "../styles/code-block.css";

function CodeBlock({ code, language = "" }) {
  const [highlighted, setHighlighted] = useState(null);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const [showLineNumbers, setShowLineNumbers] =
    useState(true);

  const normalizedLanguage =
    normalizeLanguage(language);

  const plainLines = code.split("\n");

  useEffect(() => {
    let active = true;

    highlightCode(code, language)
      .then((result) => {
        if (active) {
          setHighlighted(
            result
              ? { code, language, result }
              : null
          );
        }
      })
      .catch((error) => {
        console.error("Highlighting failed:", error);

        if (active) {
          setHighlighted(null);
        }
      });

    return () => {
      active = false;
    };
  }, [code, language]);

  useEffect(() => {
    if (!copied && !copyError) return;

    const timer = setTimeout(() => {
      setCopied(false);
      setCopyError(false);
    }, 2000);

    return () => clearTimeout(timer);
  }, [copied, copyError]);

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setCopyError(false);
    } catch (error) {
      console.error("Copy failed:", error);
      setCopied(false);
      setCopyError(true);
    }
  }

  const tokens =
    highlighted?.code === code &&
    highlighted?.language === language
      ? highlighted.result.tokens
      : null;

  return (
    <div className="code-block">
      <div className="code-block-header">
        <div className="code-language">
          <Code2 size={16} />

          <span>
            {normalizedLanguage || "Plain text"}
          </span>
        </div>

        <div className="code-actions">
          <button
            type="button"
            className="code-action"
            title="Toggle line numbers"
            aria-label="Toggle line numbers"
            aria-pressed={showLineNumbers}
            onClick={() =>
              setShowLineNumbers((current) => !current)
            }
          >
            <ListOrdered size={16} />
          </button>

          <button
            type="button"
            className="code-action"
            onClick={copyCode}
            aria-label="Copy code"
          >
            {copied ? (
              <Check size={15} />
            ) : (
              <Copy size={15} />
            )}

            <span>
              {copied
                ? "Copied"
                : copyError
                  ? "Failed"
                  : "Copy"}
            </span>
          </button>
        </div>
      </div>

      <div
        className="code-block-content"
        tabIndex={0}
        aria-label="Code content"
      >
        <pre>
          <code>
            {plainLines.map((line, index) => (
              <span
                className="code-line"
                key={index}
              >
                {showLineNumbers && (
                  <span
                    className="code-line-number"
                    aria-hidden="true"
                  >
                    {index + 1}
                  </span>
                )}

                <span className="code-line-text">
                  {tokens?.[index]
                    ? tokens[index].map((token, i) => (
                        <span
                          key={i}
                          style={{ color: token.color }}
                        >
                          {token.content}
                        </span>
                      ))
                    : line || " "}
                </span>
              </span>
            ))}
          </code>
        </pre>
      </div>

      <div className="code-block-footer">
        <span>
          {plainLines.length}{" "}
          {plainLines.length === 1 ? "line" : "lines"}
        </span>

        <span>
          {normalizedLanguage || "Plain text"}
        </span>
      </div>
    </div>
  );
}

export default CodeBlock;