import {
  Sparkles,
  Code2,
  BookOpen,
  ArrowUpRight,
} from "lucide-react";

import "../styles/welcome.css";
import WhipOrb from "./ui/WhipOrb";
import useSpotlight from "../hooks/useSpotlight";
import "../styles/spotlight.css";
import WelcomeHeadline from "./ui/WelcomeHeadline";

const suggestions = [
  {
    title: "Create",
    description: "Bring ideas to life",
    icon: Sparkles,
    prompt: "Help me brainstorm a creative project.",
  },
  {
    title: "Code",
    description: "Build something new",
    icon: Code2,
    prompt: "Suggest an interesting programming project.",
  },
  {
    title: "Learn",
    description: "Explore a concept",
    icon: BookOpen,
    prompt: "Teach me an interesting scientific concept.",
  },
];

function WelcomeScreen({ children, onSuggestion ,isHeadlinePaused = false}) {
  const spotlight = useSpotlight();
  return (
    <div className="welcome-screen">
   <WhipOrb />

      <WelcomeHeadline
        isPaused={isHeadlinePaused}
      />

      <p className="welcome-subtitle">
        Your ideas. Amplified by intelligence.
      </p>

      <div className="welcome-composer">
        {children}
      </div>

      <div className="suggestion-grid">
        {suggestions.map((suggestion) => {
          const Icon = suggestion.icon;

          return (
            <button
              className="suggestion-card whip-spotlight"
              {...spotlight}
              onClick={() => onSuggestion(suggestion.prompt)}
            >
              <div className="suggestion-top">
                <Icon size={19} />

                <ArrowUpRight
                  size={15}
                  className="suggestion-arrow"
                />
              </div>

              <span className="suggestion-title">
                {suggestion.title}
              </span>

              <span className="suggestion-description">
                {suggestion.description}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default WelcomeScreen;