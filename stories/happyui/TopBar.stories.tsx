import type { Meta, StoryObj } from "@storybook/react";
import { useEffect, useId } from "react";
import "../../src/happyui.css";
import logotype from "../../src/assets/logotype.svg?raw";
import { icons, type IconName } from "../../src/behaviors/icons.js";
import { ACCOUNT_LABELS, HAPPYPROTO_DASHBOARD, TOP_BAR_LINKS, topBars, type TopBarKey } from "../../src/behaviors/top-bar.js";

interface SectionLink {
  key: string;
  href: string;
  label: string;
}

interface TopBarProps {
  current?: TopBarKey;
  tag?: string;
  theme?: boolean;
  signedIn?: boolean;
  menu?: "open" | "closed";
  section?: { label: string; current?: string; links: SectionLink[] };
}

const themes = [
  { icon: "screen", label: "System" },
  { icon: "sun", label: "Light" },
  { icon: "moon", label: "Dark" },
] as const satisfies readonly { icon: IconName; label: string }[];

const brand = logotype.replace(/<svg\b/, '<svg class="hv-logotype" role="img" aria-label="HappyProto"');

const Glyph = ({ name }: { name: IconName }) => (
  <svg className="hv-icon" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={icons[name]} />
  </svg>
);

const TopBar = ({ current, tag, theme = false, signedIn = false, menu = "closed", section }: TopBarProps) => {
  const panel = useId();
  useEffect(() => topBars(document), []);
  return (
    <header className="hv-site-header hv-top-bar" data-hv-top-bar data-menu={menu}>
      <a className="hv-site-skip" href="#main">
        Skip to content
      </a>
      <div className="hv-site-header-inner">
        <a className="hv-site-home" href="#home">
          <span style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: brand }} />
          {tag && <span className="hv-site-tag">{tag}</span>}
        </a>
        <button className="hv-top-bar-toggle" type="button" aria-label="Menu" aria-expanded={menu === "open"} aria-controls={panel} data-hv-top-bar-toggle>
          <Glyph name="menu" />
        </button>
        <div className="hv-top-bar-panel" id={panel}>
          <nav className="hv-top-bar-nav" aria-label="HappyProto">
            {TOP_BAR_LINKS.map((link) => (
              <a key={link.key} className="hv-site-link" href={`#${link.key}`} aria-current={link.key === current ? "page" : undefined}>
                {link.label}
              </a>
            ))}
          </nav>
          {theme && (
            <fieldset className="hv-theme-switch">
              <legend className="hv-visually-hidden">Theme</legend>
              {themes.map(({ icon, label }, index) => (
                <label key={icon} title={label}>
                  <input type="radio" name={`${panel}-theme`} defaultChecked={index === 0} />
                  <Glyph name={icon} />
                  <span className="hv-visually-hidden">{label}</span>
                </label>
              ))}
            </fieldset>
          )}
          <div className="hv-top-bar-buttons">
            <a className="hv-button hv-top-bar-account" href={HAPPYPROTO_DASHBOARD}>
              <span className="hv-button-body">{signedIn ? ACCOUNT_LABELS.dashboard : ACCOUNT_LABELS.logIn}</span>
            </a>
            <a className="hv-button hv-button--primary hv-top-bar-join" href="#join" aria-label="Start free trial: go to sign up">
              <span className="hv-button-body">Start free trial</span>
            </a>
          </div>
        </div>
      </div>
      {section && (
        <div className="hv-top-bar-section">
          <div className="hv-top-bar-section-inner">
            <nav className="hv-top-bar-section-nav" aria-label={section.label}>
              {section.links.map((link) => (
                <a key={link.key} className="hv-site-link" href={link.href} aria-current={link.key === section.current ? "page" : undefined}>
                  {link.label}
                </a>
              ))}
            </nav>
          </div>
        </div>
      )}
    </header>
  );
};

const meta: Meta<typeof TopBar> = {
  title: "HappyUI/Top bar",
  component: TopBar,
  decorators: [
    (Story) => (
      <div className="hv-root hv-site" style={{ minBlockSize: "24rem" }}>
        <Story />
      </div>
    ),
  ],
};
export default meta;

type Story = StoryObj<typeof TopBar>;

const conformance = {
  label: "Conformance",
  current: "results",
  links: [
    { key: "results", href: "#results", label: "Results" },
    { key: "spec", href: "#spec", label: "Spec coverage" },
    { key: "about", href: "#about", label: "About" },
  ],
};

export const HappyProto: Story = { args: { current: "docs" } };

export const SignedIn: Story = { args: { signedIn: true } };

export const WithSection: Story = { args: { tag: "conformance", theme: true, section: conformance } };

export const Phone: Story = {
  args: { tag: "conformance", section: conformance },
  globals: { viewport: { value: "mobile1", isRotated: false } },
};

export const PhoneMenuOpen: Story = {
  args: { tag: "conformance", theme: true, menu: "open", section: conformance },
  globals: { viewport: { value: "mobile1", isRotated: false } },
};
