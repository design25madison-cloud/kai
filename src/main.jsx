import { createRoot } from "react-dom/client";
import BrandApp from "./app/BrandApp.jsx";
import "./styles/fonts.css";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/utilities.css";
import "./styles/flow.css";
import "./styles/mockups.css";
import "./styles/results.css";
import "./styles/onboarding.css";
import "./styles/account.css";

function resizeTextarea(el) {
  el.style.height = "auto";
  el.style.height = el.scrollHeight + "px";
}

document.addEventListener("input", (e) => {
  if (e.target.matches(".onboard-content textarea, .onboard-textarea")) {
    resizeTextarea(e.target);
  }
});

createRoot(document.getElementById("root")).render(<BrandApp />);
