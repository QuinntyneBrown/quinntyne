import React from "react";
import { ArrowUpRight } from "lucide-react";
import { Shell, Photo, projects, ScreenProps, contact } from "./PhotoPortfolio";

export const args = { subject: "Portrait", buttonText: "Open email draft" };
export const argTypes = {
  subject: {
    control: "select",
    options: ["Portrait", "Wedding", "Event", "Something else"],
  },
  buttonText: { control: "text" },
};
export default function Inquiry(props: ScreenProps & Partial<typeof args>) {
  const { go, subject, buttonText } = { ...args, ...props };
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const draft = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const result = inquiry(
      Object.fromEntries(new FormData(e.currentTarget)),
      contact,
    );
    setErrors(result.errors);
    if (result.href) window.location.href = result.href;
  };
  function state(name: string) {
    return {
      "aria-invalid": !!errors[name],
      "aria-describedby": errors[name] ? name + "-error" : undefined,
    };
  }
  return (
    <Shell go={go} active="inquiry">
      <main id="main" tabIndex={-1} className="inquiry-grid">
        <section className="inquiry-text">
          <div>
            <div className="subtle">Photography inquiries</div>
            <h1 className="folio-title">
              Let’s plan <br />
              <em>a shoot.</em>
            </h1>
            <p>
              Tell me who’s coming, what you have in mind and where you’d like
              to meet. You can also email{" "}
              <a href={"mailto:" + contact}>{contact}</a>.
            </p>
          </div>
          <div className="inquiry-photo">
            <Photo
              photo={{ ...projects[0].photos[0], focus: "50% 36%" }}
              width={900}
            />
          </div>
        </section>
        <form noValidate onSubmit={draft} className="qform">
          <label className="full-row">
            Your name
            <input
              name="name"
              {...state("name")}
              autoComplete="name"
              required
              placeholder="Full name"
            />
            {errors.name && (
              <span role="alert" id="name-error">
                {errors.name}
              </span>
            )}
          </label>
          <label className="full-row">
            Email address
            <input
              name="reply"
              {...state("reply")}
              type="email"
              autoComplete="email"
              required
              placeholder="you@example.com"
            />
            {errors.reply && (
              <span role="alert" id="reply-error">
                {errors.reply}
              </span>
            )}
          </label>
          <label>
            Session type
            <select
              name="session"
              {...state("session")}
              defaultValue={subject}
              key={subject}
            >
              {["Portrait", "Wedding", "Event", "Something else"].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
            {errors.session && (
              <span role="alert" id="session-error">
                {errors.session}
              </span>
            )}
          </label>
          <label>
            Preferred date (optional)
            <input type="date" name="date" />
          </label>
          <label className="full-row">
            What are you planning?
            <textarea
              name="notes"
              {...state("notes")}
              rows={3}
              required
              placeholder="A few details about the people, place or occasion…"
            />
            {errors.notes && (
              <span role="alert" id="notes-error">
                {errors.notes}
              </span>
            )}
          </label>
          <button className="submit full-row" type="submit">
            {buttonText}
            <ArrowUpRight size={20} strokeWidth={1.5} />
          </button>
          <p className="full-row">
            This opens your email app. Review and send the message there. This
            site saves no form entries.
          </p>
        </form>
      </main>
    </Shell>
  );
}
import { inquiry } from "./inquiry.js";
