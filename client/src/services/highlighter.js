const supportedLanguages = [
  "javascript",
  "typescript",
  "jsx",
  "tsx",
  "python",
  "html",
  "css",
  "json",
  "bash",
  "sql",
  "java",
  "c",
  "cpp",
  "go",
  "rust",
  "markdown",
  "yaml",
];

const languageAliases = {
  js: "javascript",
  ts: "typescript",
  py: "python",
  sh: "bash",
  shell: "bash",
  zsh: "bash",
  yml: "yaml",
  md: "markdown",
  "c++": "cpp",
};

let highlighterPromise;

export function normalizeLanguage(language = "") {
  const normalized = language.toLowerCase().trim();

  return languageAliases[normalized] || normalized;
}

function getHighlighter() {
    if (!highlighterPromise) {
        highlighterPromise = import("shiki")
            .then(({ createHighlighter }) =>
                createHighlighter({
                    themes: ["github-dark"],
                    langs: supportedLanguages,
                })
            )
            .catch((error) => {
                highlighterPromise = undefined;
                throw error;
            });
    }

    return highlighterPromise;
}

export async function highlightCode(code, language) {
  const normalized = normalizeLanguage(language);

  if (!supportedLanguages.includes(normalized)) {
    return null;
  }

  const highlighter = await getHighlighter();

  return highlighter.codeToTokens(code, {
    lang: normalized,
    theme: "github-dark",
  });
}