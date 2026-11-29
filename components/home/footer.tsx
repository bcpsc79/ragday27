/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { brand, donate, footer } from "./content";
import { RollText } from "./roll-text";

export function Footer() {
  return (
    <footer className="rd-site-footer-ns">
      <div className="rd-grid-container">
        <div className="rd-site-footer-ns__grid">
          <div className="rd-site-footer-ns__grid-cell">
            <div className="rd-site-footer-ns__logo">
              <Link href="/">
                <img
                  src={brand.footerLogo}
                  alt={`${brand.name} logo`}
                  width="277"
                  height="35"
                />
              </Link>
            </div>
          </div>
          <div className="rd-site-footer-ns__grid-cell rd-site-footer-ns__links rd-body-text-regular">
            {(["internal", "external"] as const)
              .filter((group) => footer[group].length > 0)
              .map((group) => (
                <ul className={`rd-${group}`} key={group}>
                  {footer[group].map((link) => (
                    <li key={link.label}>
                      <a
                        href={link.href}
                        // the stylesheet adds the outbound arrow to these
                        target={group === "external" ? "_blank" : undefined}
                        rel={
                          group === "external"
                            ? "noopener noreferrer"
                            : undefined
                        }
                      >
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              ))}
          </div>
          <div className="rd-site-footer-ns__grid-cell rd-site-footer-ns__cta">
            <a className="rd-btn-primary rd-dark-mode" href={donate.href}>
              <RollText>{donate.label}</RollText>
            </a>
            {/* Only English exists, so choosing another language does nothing yet. */}
            <form id="language-switcher-form">
              <label htmlFor="language-switcher">{footer.languageLabel}</label>
              <select name="language" id="language-switcher" defaultValue="en">
                {footer.languages.map(([value, label]) => (
                  <option value={value} key={value}>
                    {label}
                  </option>
                ))}
              </select>
            </form>
          </div>
        </div>
        <div className="rd-site-footer-ns__legals rd-body-text-xsmall">
          <div className="rd-site-footer-ns__grid-cell">
            <p>
              {footer.legal}{" "}
              <a
                href={footer.parent.href}
                className="rd-site-footer-ns__link rd-site-footer-ns__link--legal"
              >
                {footer.parent.label}
              </a>
              {footer.licenseLead}{" "}
              <a
                href={footer.license.href}
                className="rd-site-footer-ns__link rd-site-footer-ns__link--legal"
              >
                {footer.license.label}
              </a>
              .
            </p>
          </div>
          <div className="rd-site-footer-ns__grid-cell">
            <ul className="rd-social-links">
              {footer.social.map((item) => (
                <li key={item.label}>
                  <a
                    href={item.href}
                    className="rd-site-footer-ns__social-link"
                    aria-label={item.label}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <i className={`rd-icon-${item.icon}`} />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}
