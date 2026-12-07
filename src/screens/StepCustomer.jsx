import Label from "./FieldLabel.jsx";
import plusCircle from "../assets/plus-circle.svg";

// Layout follows the "Audience" frame in the KAI Branding Tool Figma file:
// a repeatable block of four answers per user, then "Add another user".
export default function StepCustomer({ vm }) {
  return (
    <div className="gen" onBlur={vm.trimField}>
      <div className="gen__head">
        <h2 className="onboard-content__title">Audience</h2>
        <p className="gen__sub">Describe who you are building for and what the solution looks like for each user.</p>
      </div>

      <div className="gen__fields">
        {vm.userRows.map((u, i) => {
          const id = (k) => `f-user-${i}-${k}`;
          return (
            <section className="aud-user" key={i} aria-labelledby={id("title")}>
              <div className="aud-user__head">
                <h3 className="aud-user__title" id={id("title")}>User {u.n}</h3>
                {u.canRemove && (
                  <button className="gen-link" type="button" onClick={u.remove}>Remove user {u.n}</button>
                )}
              </div>
              <div className="gen-field">
                <Label htmlFor={id("who")} required>Who is the user</Label>
                <input className="gen-input" id={id("who")} value={u.who} onChange={u.setWho} placeholder="Enter user" required />
              </div>
              <div className="gen-field gen-field--wide">
                <Label htmlFor={id("describe")} required>Describe the user</Label>
                <textarea className="gen-input gen-textarea gen-textarea--short" id={id("describe")} value={u.describe} onChange={u.setDescribe} placeholder="Enter a description" required />
              </div>
              <div className="gen-field gen-field--wide">
                <Label htmlFor={id("problem")} required>What problem is the incubation solving for this user</Label>
                <textarea className="gen-input gen-textarea" id={id("problem")} value={u.problem} onChange={u.setProblem} placeholder="Enter a description" required />
              </div>
              <div className="gen-field gen-field--wide">
                <Label htmlFor={id("short")} required>Why do existing solutions fall short for this user?</Label>
                <textarea className="gen-input gen-textarea" id={id("short")} value={u.short} onChange={u.setShort} placeholder="Enter a description" required />
              </div>
            </section>
          );
        })}

        <button className="aud-add" type="button" onClick={vm.addUser}>
          <img src={plusCircle} width="16" height="16" alt="" />
          <span>Add another user</span>
        </button>
      </div>
    </div>
  );
}
