/* eslint-disable @next/next/no-img-element */
import { ReactNode, Suspense } from "react";
import { Spinner } from "@/components/spinner";
import { BrandLine } from "./brand-line";
import {
  activationGroups,
  featured,
  force,
  impact,
  pillars,
  signup,
  spotlight,
} from "./content";
import { Crew } from "./crew";
import { Footer } from "./footer";
import { Header } from "./header";
import { HeroAccordion } from "./hero-accordion";
import { ImpactStats } from "./impact-stats";
import { RollText } from "./roll-text";
import { SignupForm } from "./signup-form";
import { Wordmark } from "./wordmark";

export function Block({ children }: { children: ReactNode }) {
  return (
    <div className="rd-streamfield-block-wrapper">
      <div className="rd-grid-container">
        <div className="rd-grid-x">
          <div className="rd-cell">{children}</div>
        </div>
      </div>
    </div>
  );
}

export function Title({ shape, children }: { shape: string; children: string }) {
  return (
    <Block>
      <div className={`rd-title-block rd-title-block--${shape}`}>
        <h2 className="rd-title-block__title">{children}</h2>
      </div>
    </Block>
  );
}

function Spacer() {
  return (
    <Block>
      <div className="rd-spacer-block rd-spacer-block--xlarge" />
    </Block>
  );
}

export function HomePage() {
  return (
    <div className="rd-page rd-template-homepage rd-redesign rd-default">
      <Header />
      <div className="rd-main-content-wrapper">
        <div className="rd-grid-container">
          <div className="rd-grid-x">
            <div className="rd-cell rd-small-12">
              <div className="rd-kinetic-type-wordmark">
                <Wordmark />
              </div>
            </div>
            <div className="rd-cell rd-small-12">
              <BrandLine />
            </div>
          </div>
        </div>
        <HeroAccordion />

        <main>
          <Block>
            <SignupForm id={1} title={signup.heroTitle} />
          </Block>

          <Block>
            <div className="rd-pillar-card-set">
              <div className="rd-pillar-card-set__card-container">
                {pillars.map((card) => (
                  <div
                    className="rd-pillar-card-set__card"
                    data-href={card.link.href}
                    style={{ cursor: "pointer" }}
                    key={card.headline}
                  >
                    <p className="rd-pillar-card-set__card-headline">
                      {card.headline}
                    </p>
                    <div className="rd-pillar-card-set__card-bottom-wrapper">
                      <div className="rd-pillar-card-set__card-link-wrapper">
                        <a
                          className="rd-pillar-card-set__card-link"
                          href={card.link.href}
                        >
                          {card.link.label}
                        </a>
                      </div>
                      <div className="rd-pillar-card-set__card-illu-wrapper" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Block>

          <Title shape="loop-line">{impact.title}</Title>
          <Block>
            <ImpactStats />
          </Block>

          <Spacer />
          <Title shape="shape">{force.title}</Title>
          <Spacer />

          {activationGroups.map((cards, group) => (
            <Block key={group}>
              <section className="rd-timely-activations">
                <div className="rd-timely-activations__cards-container">
                  {cards.map((card) => (
                    <div
                      className="rd-timely-activations__card-wrapper"
                      key={card.title}
                    >
                      <div className="rd-activation-card">
                        <div className="rd-activation-card__image-container">
                          <img
                            className="rd-activation-card__image"
                            src={card.image}
                            alt={card.title}
                            width="100%"
                            height="100%"
                          />
                        </div>
                        <div className="rd-activation-card__content">
                          <div className="rd-activation-card__category">
                            {card.category}
                          </div>
                          <h3 className="rd-activation-card__title">
                            {card.title}
                          </h3>
                          <div className="rd-cta-link-block">
                            <a className="rd-cta-link" href={card.cta.href}>
                              {card.cta.label}
                            </a>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </Block>
          ))}

          <Title shape="loop-line">{spotlight.title}</Title>
          <div className="rd-streamfield-block-wrapper">
            <div className="rd-spotlight-card-set">
              <div className="rd-grid-container rd-large-down-padding-0">
                <div className="rd-grid-x">
                  <div className="rd-cell rd-large-8 rd-large-offset-2">
                    <Suspense
                      fallback={
                        <Spinner className="scaling-squares-spinner--page" />
                      }
                    >
                      <Crew />
                    </Suspense>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="rd-streamfield-block-wrapper" id="donate">
            <div className="rd-featured-card-container">
              <div className="rd-grid-container">
                <div className="rd-featured-card">
                  <div className="rd-featured-card__image">
                    <img
                      src={featured.image}
                      alt={featured.alt}
                      width="600"
                      height="400"
                    />
                  </div>
                  <div className="rd-featured-card__content">
                    <h3 className="rd-featured-card__heading">
                      {featured.title}
                    </h3>
                    <div className="rd-featured-card__description">
                      <p>{featured.text}</p>
                    </div>
                    <div className="rd-featured-card__button">
                      <div className="rd-link-button-block">
                        <a
                          className="rd-btn-primary rd-link-button"
                          href={featured.button.href}
                        >
                          <RollText>{featured.button.label}</RollText>
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    </div>
  );
}
