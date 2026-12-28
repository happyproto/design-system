import type { Meta, StoryObj } from "@storybook/react";
import type { ReactNode } from "react";
import "../../src/happyui.css";
import onLight from "../../src/assets/logotype.dark.svg";
import onDark from "../../src/assets/logotype.light.svg";
import happyviewOnLight from "../../src/assets/happyview/logotype.dark.svg";
import happyviewOnDark from "../../src/assets/happyview/logotype.light.svg";

const meta: Meta = {
  title: "HappyUI",
  decorators: [
    (Story) => (
      <div className="hv-root" style={{ padding: "var(--hv-space-10)" }}>
        <Story />
      </div>
    ),
  ],
};
export default meta;

const row = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--hv-space-3)" } as const;
const stack = { display: "grid", gap: "var(--hv-space-5)", maxInlineSize: "40rem" } as const;

const Glyph = ({ d }: { d: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <path d={d} />
  </svg>
);
const Check = () => <Glyph d="M3 8.5l3 3 7-7" />;
const Close = () => <Glyph d="M4 4l8 8M12 4l-8 8" />;
const Alert = () => <Glyph d="M8 2l6.5 12h-13zM8 6.5v3.5M8 12v.5" />;

const Button = ({ variant = "secondary", size, children }: { variant?: "primary" | "secondary" | "danger" | "ghost"; size?: "sm" | "lg"; children: ReactNode }) => (
  <button type="button" className={`hv-button hv-button--${variant}${size ? ` hv-button--${size}` : ""}`}>
    <span className="hv-button-body">{children}</span>
  </button>
);

export const Buttons: StoryObj = {
  render: () => (
    <div style={stack}>
      <div style={row}>
        <Button variant="primary">Deploy</Button>
        <Button>Cancel</Button>
        <Button variant="danger">Delete project</Button>
        <Button variant="ghost">Retry</Button>
        <Button size="sm">Small</Button>
        <Button variant="primary" size="lg">Join the beta</Button>
      </div>
      <div style={row}>
        <button type="button" className="hv-icon-button hv-icon-button--secondary" aria-label="Close">
          <Close />
        </button>
        <button type="button" className="hv-button hv-button--secondary" disabled>
          <span className="hv-button-body">Disabled</span>
        </button>
      </div>
    </div>
  ),
};

export const Fields: StoryObj = {
  render: () => (
    <div style={stack}>
      <label className="hv-field">
        <span className="hv-field-label">Project name</span>
        <input className="hv-input" placeholder="tidepool" />
        <span className="hv-field-helper">Lowercase letters, digits and dashes.</span>
      </label>
      <label className="hv-field">
        <span className="hv-field-label">Custom domain</span>
        <input className="hv-input" defaultValue="api.example" aria-invalid="true" />
        <span className="hv-field-error">That domain is already in use.</span>
      </label>
      <label className="hv-check">
        <input type="checkbox" defaultChecked /> Send maintenance notices
      </label>
    </div>
  ),
};

export const Badges: StoryObj = {
  render: () => (
    <div style={row}>
      <span className="hv-badge">record</span>
      <span className="hv-badge hv-badge--accent">running</span>
      <span className="hv-badge hv-badge--success">done</span>
      <span className="hv-badge hv-badge--warning">pending</span>
      <span className="hv-badge hv-badge--danger">failed</span>
    </div>
  ),
};

export const Notices: StoryObj = {
  render: () => (
    <div style={stack}>
      <p className="hv-notice" role="note">
        Custom domains are on the Pro plan.
      </p>
      <p className="hv-notice hv-notice--danger" role="note">
        The last deployment failed its health check.
      </p>
    </div>
  ),
};

export const Rows: StoryObj = {
  render: () => (
    <ul className="hv-rows" aria-label="Signing keys" style={stack}>
      <li>
        <article className="hv-row">
          <div className="hv-row-main">
            <div className="hv-row-head">
              <h2 className="hv-row-title hv-mono">key-2026-12</h2>
              <span className="hv-inline">
                <span className="hv-badge hv-badge--success">current</span>
              </span>
            </div>
            <dl className="hv-facts">
              <div className="hv-fact">
                <dt>created at</dt>
                <dd>9 Dec 2026, 11:00</dd>
              </div>
              <div className="hv-fact">
                <dt>sessions</dt>
                <dd className="hv-num">1,284</dd>
              </div>
            </dl>
            <div className="hv-row-foot">
              <Button variant="danger">Revoke</Button>
            </div>
          </div>
        </article>
      </li>
    </ul>
  ),
};

export const Stats: StoryObj = {
  render: () => (
    <dl className="hv-stats hv-stats--tiles" style={stack}>
      <div className="hv-stat">
        <dt>records</dt>
        <dd>
          1,284,517<span className="hv-stat-note">of 25M</span>
        </dd>
      </div>
      <div className="hv-stat">
        <dt>requests</dt>
        <dd>
          48,210<span className="hv-stat-delta">up 4% on last week</span>
        </dd>
      </div>
    </dl>
  ),
};

export const Table: StoryObj = {
  render: () => (
    <div className="hv-table-wrap" style={stack}>
      <table className="hv-table">
        <thead>
          <tr>
            <th>Plan</th>
            <th>Records</th>
            <th>Domains</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Hobby</td>
            <td className="hv-num">100,000</td>
            <td className="hv-num">1</td>
          </tr>
          <tr>
            <td>Pro</td>
            <td className="hv-num">25,000,000</td>
            <td className="hv-num">10</td>
          </tr>
        </tbody>
      </table>
    </div>
  ),
};

export const Checklist: StoryObj = {
  render: () => (
    <ul className="hv-checklist" aria-label="DID document" style={stack}>
      <li className="hv-checklist-ok">
        <Check />
        <span>Served at /.well-known/did.json</span>
      </li>
      <li className="hv-checklist-warn">
        <Alert />
        <span>
          Service entry<span className="hv-checklist-problem">Add the AppView service to finish.</span>
        </span>
      </li>
      <li className="hv-checklist-failed">
        <Close />
        <span>
          Signing key<span className="hv-checklist-problem">The key doesn't match this instance.</span>
        </span>
      </li>
    </ul>
  ),
};

const Step = ({ name, took, at, share, status }: { name: string; took: string; at: string; share: number; status?: "failed" }) => (
  <li className="hv-timeline-step" data-status={status ?? "done"}>
    <span className="hv-timeline-mark" aria-hidden="true">
      {status === "failed" ? <Close /> : <Check />}
    </span>
    <div className="hv-timeline-body">
      <div className="hv-timeline-head">
        <span className="hv-timeline-name">{name}</span>
        <span className="hv-timeline-took">{took}</span>
      </div>
      <span className="hv-timeline-bar" aria-hidden="true">
        <span style={{ width: `${share}%` }} />
      </span>
      <div className="hv-timeline-meta">
        <time className="hv-timeline-at">{at}</time>
      </div>
    </div>
  </li>
);

export const Timeline: StoryObj = {
  render: () => (
    <ol className="hv-timeline" style={stack}>
      <Step name="snapshot" took="10 s" at="at +10 s" share={62} />
      <Step name="pull" took="16 s" at="at +26 s" share={100} />
      <Step name="health" took="6 s" at="at +32 s" share={38} status="failed" />
      <li className="hv-timeline-step" data-status="running">
        <span className="hv-timeline-mark" aria-hidden="true" />
        <div className="hv-timeline-body">
          <div className="hv-timeline-head">
            <span className="hv-timeline-name">In progress</span>
          </div>
        </div>
      </li>
    </ol>
  ),
};

export const Gate: StoryObj = {
  decorators: [
    (Story) => (
      <div className="hv-root hv-gate">
        <Story />
      </div>
    ),
  ],
  render: () => (
    <div className="hv-gate-column">
      <div>
        <div className="hv-gate-logo">
          <img className="hv-logotype hv-logotype-on-light" src={onLight} alt="HappyProto" width="1000" height="233" />
          <img className="hv-logotype hv-logotype-on-dark" src={onDark} alt="HappyProto" width="1000" height="233" />
        </div>
        <h1 className="hv-gate-title">Sign in</h1>
        <p className="hv-gate-purpose">Sign in with your atproto handle.</p>
      </div>
      <form className="hv-gate-form" onSubmit={(e) => e.preventDefault()}>
        <label className="hv-gate-label" htmlFor="gate-handle">
          Handle
        </label>
        <div className="hv-gate-field">
          <span className="hv-gate-affix" aria-hidden="true">
            @
          </span>
          <input id="gate-handle" placeholder="alice.bsky.social" />
        </div>
        <p className="hv-gate-status" role="status" />
        <Button variant="primary">Continue</Button>
      </form>
      <p className="hv-gate-note">A Bluesky account works.</p>
    </div>
  ),
};

export const HappyViewLogotype: StoryObj = {
  render: () => (
    <div className="hv-gate-logo">
      <img className="hv-logotype hv-logotype-on-light" src={happyviewOnLight} alt="HappyView" width="1000" height="684" />
      <img className="hv-logotype hv-logotype-on-dark" src={happyviewOnDark} alt="HappyView" width="1000" height="684" />
    </div>
  ),
};

export const States: StoryObj = {
  render: () => (
    <div style={stack}>
      <div className="hv-state hv-state--empty">
        <h2 className="hv-state-title">No lexicons yet</h2>
        <div className="hv-state-body">
          <p>Add one to start indexing its records.</p>
        </div>
      </div>
      <div className="hv-skeleton" role="status">
        <span className="hv-visually-hidden">Loading</span>
        <div className="hv-skeleton-row" aria-hidden="true" />
        <div className="hv-skeleton-row" aria-hidden="true" />
      </div>
    </div>
  ),
};
