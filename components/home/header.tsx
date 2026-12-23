/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { brand, donate, nav } from "./content";
import { RollText } from "./roll-text";

const DESKTOP = 1024;
const HOVER_DELAY = 200;

function Dropdown({
  label,
  href,
  items,
  index,
}: {
  label: string;
  href: string;
  items: { label: string; href: string }[];
  index: number;
}) {
  const [open, setOpen] = useState(false);
  const [height, setHeight] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  const timer = useRef<number>(undefined);
  const id = `rd-dropdown-${index}`;

  const change = (next: boolean) => {
    setHeight(list.current?.scrollHeight ?? 0);
    setOpen(next);
  };

  const hover = (next: boolean) => {
    if (window.innerWidth < DESKTOP) return;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => change(next), HOVER_DELAY);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.clearTimeout(timer.current);
    };
  }, []);

  return (
    <div
      className={`rd-primary-nav-ns__menu-item${open ? " rd-open" : ""}`}
      onMouseEnter={() => hover(true)}
      onMouseLeave={() => hover(false)}
    >
      <a className="rd-nav-link" href={href}>
        {label}
      </a>
      <div
        className="rd-primary-nav-ns__dropdown-toggle"
        role="button"
        tabIndex={0}
        aria-label={`Show ${label} pages`}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => change(!open)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            change(!open);
          }
        }}
      />
      <div
        className="rd-primary-nav-ns__dropdown"
        id={id}
        ref={list}
        style={open ? { maxHeight: height } : undefined}
        aria-hidden={!open}
        inert={!open}
      >
        {items.map((item) => (
          <a className="rd-nav-link" href={item.href} key={item.label}>
            {item.label}
          </a>
        ))}
      </div>
    </div>
  );
}

// Pages without the big headline pass alwaysShowLogo.
export function Header({ alwaysShowLogo = false }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchHeight, setSearchHeight] = useState(0);
  const [searchTop, setSearchTop] = useState<number>();
  const [scrolledPast, setScrolledPast] = useState(false);
  const showLogo = alwaysShowLogo || scrolledPast;
  const navRef = useRef<HTMLElement>(null);
  const searchBox = useRef<HTMLDivElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);

  // The small logo appears once the big headline has scrolled away.
  useEffect(() => {
    const headline = document.querySelector(".rd-kinetic-type-wordmark");
    if (!headline || !navRef.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => setScrolledPast(!entry.isIntersecting),
      {
        rootMargin: `-${navRef.current.offsetHeight}px 0px 0px 0px`,
        threshold: 0.01,
      },
    );
    observer.observe(headline);
    return () => observer.disconnect();
  }, []);

  // Page level state class used by the stylesheet to lock the background.
  useEffect(() => {
    const page = navRef.current?.closest(".rd-page");
    if (!page) return;
    if (menuOpen) {
      page.classList.add("rd-primary-nav-ns-open");
      return;
    }
    const timer = window.setTimeout(
      () => page.classList.remove("rd-primary-nav-ns-open"),
      300,
    );
    return () => window.clearTimeout(timer);
  }, [menuOpen]);

  // The search panel hangs from the nav, which sits lower while the
  // announcement bar is still on screen.
  useEffect(() => {
    if (!searchOpen) return;
    const place = () =>
      setSearchTop(navRef.current?.getBoundingClientRect().bottom);
    place();
    window.addEventListener("scroll", place, { passive: true });
    return () => window.removeEventListener("scroll", place);
  }, [searchOpen]);

  useEffect(() => {
    if (searchOpen) searchInput.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) =>
      e.key === "Escape" && setSearchOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [searchOpen]);

  const toggleSearch = () => {
    setSearchHeight(searchBox.current?.scrollHeight ?? 0);
    setMenuOpen(false);
    setSearchOpen((v) => !v);
  };

  return (
    <>
      <div className="rd-announcement-bar">
        <p>Thank you, everyone, for joining us!</p>
      </div>
      <nav
        className={`rd-primary-nav-ns${menuOpen ? " rd-open" : ""}`}
        ref={navRef}
      >
        <div className="rd-grid-container">
          <div
            className={`rd-primary-nav-ns__grid${showLogo ? "" : " rd-hidden-wordmark"}`}
          >
            <div className="rd-primary-nav-ns__grid-cell rd-primary-nav-ns__hamburger">
              <button
                className={`rd-hamburger rd-hamburger--collapse${menuOpen ? " rd-active" : ""}`}
                type="button"
                aria-label="Toggle navigation"
                aria-expanded={menuOpen}
                onClick={() => {
                  setSearchOpen(false);
                  setMenuOpen((v) => !v);
                }}
              >
                <div className="rd-inner">
                  <span className="rd-bar" />
                  <span className="rd-bar" />
                  <span className="rd-bar" />
                </div>
              </button>
            </div>
            <div
              className={`rd-primary-nav-ns__grid-cell rd-primary-nav-ns__wordmark${showLogo ? "" : " rd-hidden"}`}
            >
              <Link href="/" aria-label={`${brand.name} homepage`}>
                <img
                  data-name="logo"
                  src={brand.logo}
                  alt={`${brand.name} logo`}
                  width="145"
                  height="19"
                />
              </Link>
            </div>
            <div className="rd-primary-nav-ns__grid-cell rd-primary-nav-ns__menu-wrapper">
              <div className="rd-primary-nav-ns__menu">
                {nav.map((item, index) =>
                  item.children ? (
                    <Dropdown
                      key={item.label}
                      label={item.label}
                      href={item.href}
                      items={item.children}
                      index={index}
                    />
                  ) : (
                    <div
                      className="rd-primary-nav-ns__menu-item"
                      key={item.label}
                    >
                      <a className="rd-nav-link" href={item.href}>
                        {item.label}
                      </a>
                    </div>
                  ),
                )}
              </div>
            </div>
            <div className="rd-primary-nav-ns__grid-cell rd-primary-nav-ns__search-icon">
              <a
                className={`rd-search-toggle${searchOpen ? " rd-search-open" : ""}`}
                href="#"
                role="button"
                aria-label="Toggle search input"
                aria-expanded={searchOpen}
                onClick={(e) => {
                  e.preventDefault();
                  toggleSearch();
                }}
              >
                <div className="rd-search-toggle__inner">
                  <img
                    className="rd-search-toggle__open"
                    src="/rd/img/search-open.svg"
                    alt="Search"
                    width="24"
                    height="24"
                  />
                  <img
                    className="rd-search-toggle__close"
                    src="/rd/img/search-close.svg"
                    alt="Close"
                    width="24"
                    height="24"
                  />
                </div>
              </a>
            </div>
            <div className="rd-primary-nav-ns__grid-cell rd-primary-nav-ns__donate">
              <a
                className="rd-btn-primary rd-btn-primary--heart"
                href={donate.href}
              >
                <RollText>{donate.label}</RollText>
              </a>
            </div>
          </div>
        </div>
      </nav>
      <div
        className="rd-search-open-backdrop"
        style={{ top: searchTop }}
        onClick={() => setSearchOpen(false)}
      />
      <div
        className={`rd-search-input-container${searchOpen ? " rd-search-open" : ""}`}
        ref={searchBox}
        style={{
          top: searchTop,
          maxHeight: searchOpen ? searchHeight : undefined,
        }}
        inert={!searchOpen}
      >
        <div className="rd-grid-container">
          <div className="rd-grid-x">
            <div className="rd-cell rd-small-12 rd-large-8 rd-large-offset-2 rd-search-input-container__inner">
              {/* No search backend exists yet. */}
              <form
                className="rd-search-input-container__form"
                onSubmit={(e) => e.preventDefault()}
              >
                <input
                  className="rd-search-input-container__input"
                  type="text"
                  placeholder="Search"
                  aria-label="Search"
                  ref={searchInput}
                />
                <button
                  className="rd-btn-primary rd-search-input-container__submit-button"
                  type="submit"
                >
                  <RollText>Search</RollText>
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
