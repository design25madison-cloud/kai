import { useState } from "react";

// Background ellipses (left panel gradient)
import ellipse5 from "../assets/auth/ellipse5.svg";
import ellipse6 from "../assets/auth/ellipse6.svg";
import ellipse7 from "../assets/auth/ellipse7.svg";
import ellipse8 from "../assets/auth/ellipse8.svg";

// KAI marks — different for each panel
import kaiMarkLeft from "../assets/auth/kai-mark-left.svg";
import kaiMarkRight from "../assets/auth/kai-mark-right.svg";

// Form icons
import mailIcon from "../assets/auth/mail.svg";
import lockIcon from "../assets/auth/lock.svg";
import eyeIcon from "../assets/auth/eye.svg";
import checkIcon from "../assets/auth/check-circle.svg";

export default function AuthScreen({ vm }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const submit = (e) => {
    e.preventDefault();
    vm.submitAuth(email, password);
  };

  return (
    <div className="auth-page">

      {/* ── Left branding panel ── */}
      <div className="auth-left">
        <div className="auth-left__card">

          {/* Layered gradient ellipses — clipped by card overflow:hidden */}
          <div className="auth-left__bg" aria-hidden="true">
            {/* Ellipse 5 — large warm base, top-left */}
            <img className="auth-bg__el auth-bg__el--5" src={ellipse5} alt="" />
            {/* Ellipse 8a — bottom-left accent */}
            <img className="auth-bg__el auth-bg__el--8a" src={ellipse8} alt="" />
            {/* Ellipse 8b — top-right accent */}
            <img className="auth-bg__el auth-bg__el--8b" src={ellipse8} alt="" />
            {/* Ellipse 6 — mid warm layer */}
            <img className="auth-bg__el auth-bg__el--6" src={ellipse6} alt="" />
            {/* Ellipse 7 — center warmth */}
            <img className="auth-bg__el auth-bg__el--7" src={ellipse7} alt="" />
          </div>

          {/* Centered wordmark + tagline */}
          <div className="auth-left__content">
            <img src={kaiMarkLeft} width={73.161} height={41.815} alt="KAI" />
            <p className="auth-left__tagline">Your personal mini brand designer</p>
            <p className="auth-left__credit">Made by 25madison Design</p>
          </div>

        </div>
      </div>

      {/* ── Right form panel ── */}
      <div className="auth-right">

        {/* KAI mark — floats above the form */}
        <img
          className="auth-right__mark"
          src={kaiMarkRight}
          width={91.298}
          height={56}
          alt="KAI"
        />

        {/* Vertically centered form */}
        <div className="auth-right__inner">

          <div className="auth-form__header">
            <h1 className="auth-form__title">Let's create</h1>
            <p className="auth-form__subtitle">Login with your 25madison account</p>
          </div>

          <form className="auth-form__body" onSubmit={submit} noValidate>

            {/* fields-wrap: 8px gap between fields and forgot password */}
            <div className="auth-form__fields-wrap">

              {/* fields: 24px gap between email and password */}
              <div className="auth-form__fields">

                {/* Email */}
                <div className="auth-field">
                  <label className="auth-label" htmlFor="auth-email">
                    Email <span className="auth-label__req">*</span>
                  </label>
                  <div className="auth-input-wrap">
                    <img className="auth-input__icon" src={mailIcon} width={16} height={16} alt="" />
                    <input
                      className="auth-input"
                      id="auth-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@25madison.com"
                    />
                  </div>
                  <p className="auth-hint">Use your 25madison email</p>
                </div>

                {/* Password */}
                <div className="auth-field">
                  <label className="auth-label" htmlFor="auth-password">
                    Password <span className="auth-label__req">*</span>
                  </label>
                  <div className="auth-input-wrap">
                    <img className="auth-input__icon" src={lockIcon} width={16} height={16} alt="" />
                    <input
                      className="auth-input"
                      id="auth-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                    />
                    <button
                      type="button"
                      className="auth-input__toggle"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      <img src={eyeIcon} width={16} height={16} alt="" />
                    </button>
                  </div>
                  <p className="auth-hint">
                    <img src={checkIcon} width={16} height={16} alt="" />
                    Enter your 25madison email password
                  </p>
                </div>

              </div>

              <p className="auth-forgot">Forgot password?</p>

            </div>

            {vm.authError && <p className="auth-error" role="alert">{vm.authError}</p>}

            <button className="auth-submit" type="submit" disabled={vm.authBusy}>
              Login
            </button>

          </form>

        </div>
      </div>

    </div>
  );
}
