import { createRoot } from "react-dom/client";
import BrandApp from "./app/BrandApp.jsx";
import accounts from "./app/store.js";
import "./styles/fonts.css";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/utilities.css";
import "./styles/flow.css";
import "./styles/mockups.css";
import "./styles/results.css";
import "./styles/onboarding.css";
import "./styles/account.css";
import "./styles/loading.css";

function resizeTextarea(el) {
  el.style.height = "auto";
  el.style.height = el.scrollHeight + "px";
}

document.addEventListener("input", (e) => {
  if (e.target.matches(".onboard-content textarea, .onboard-textarea")) {
    resizeTextarea(e.target);
  }
});

const root = document.getElementById("root");
// The hosted version asks the server who is signed in before the first render.
Promise.resolve(accounts.init && accounts.init())
  .then(() => createRoot(root).render(<BrandApp />))
  .catch((err) => { root.textContent = err.message; });
