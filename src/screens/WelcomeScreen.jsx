import { useState } from "react";
import OnboardSidebar from "./OnboardSidebar.jsx";

import cardScratchArt from "../assets/welcome/card-scratch-art.svg";
import cardUploadArt from "../assets/welcome/card-upload-art.svg";
import cardSelectedDot from "../assets/welcome/card-selected-dot.svg";
import cardUnselectedDot from "../assets/welcome/card-unselected-dot.svg";

export default function WelcomeScreen({ vm }) {
  const [selected, setSelected] = useState("scratch");

  const handleContinue = () => {
    if (selected === "scratch") vm.chooseScratch();
    else vm.chooseMaterials();
  };

  return (
    <div className="onboard-layout">

      <OnboardSidebar />

      {/* ── Main panel ── */}
      <main className="welcome-main">
        <div className="welcome-main__inner">

          <h1 className="welcome-heading">How would you like to start?</h1>

          <div className="welcome-cards">

            {/* Start from scratch */}
            <button
              className={`welcome-card${selected === "scratch" ? " welcome-card--selected" : ""}`}
              type="button"
              onClick={() => setSelected("scratch")}
            >
              <img
                className="welcome-card__dot"
                src={selected === "scratch" ? cardSelectedDot : cardUnselectedDot}
                width={22}
                height={22}
                alt=""
              />
              <img className="welcome-card__art" src={cardScratchArt} width={148} height={134} alt="" />
              <span className="welcome-card__title">Start from scratch</span>
              <span className="welcome-card__sub">We ask you some necessary questions before we generate</span>
            </button>

            {/* Upload material */}
            <button
              className={`welcome-card${selected === "upload" ? " welcome-card--selected" : ""}`}
              type="button"
              onClick={() => setSelected("upload")}
            >
              <img
                className="welcome-card__dot"
                src={selected === "upload" ? cardSelectedDot : cardUnselectedDot}
                width={22}
                height={22}
                alt=""
              />
              <img className="welcome-card__art" src={cardUploadArt} width={168} height={138} alt="" />
              <span className="welcome-card__title">Upload material</span>
              <span className="welcome-card__sub">We read your uploads and fill in the rest</span>
            </button>

          </div>

          <button className="welcome-continue" type="button" onClick={handleContinue}>
            Continue
          </button>

        </div>
      </main>

    </div>
  );
}
