/* eslint-disable @next/next/no-img-element */
import { Footer } from "@/components/home/footer";
import { Header } from "@/components/home/header";
import { Block, Title } from "@/components/home/home-page";
import { RollText } from "@/components/home/roll-text";
import {
  closedNotice,
  form,
  hero,
  next,
  registrationClosed,
} from "./content";
import { JoinForm } from "./join-form";

function Hero() {
  const [first, second, third] = hero.photos;
  return (
    <section className="rd-join-hero">
      <div className="rd-join-hero__copy">
        <h1 className="rd-join-hero__title">{hero.title}</h1>
        <p className="rd-join-hero__text">{hero.text}</p>
        {registrationClosed ? (
          <p className="rd-join-hero__text">
            <strong>{closedNotice.title}</strong>
          </p>
        ) : (
          <a className="rd-btn-primary" href="#join-form">
            <RollText>{hero.button}</RollText>
          </a>
        )}
      </div>
      <div className="rd-join-hero__collage">
        <div className="rd-join-tile rd-join-tile--trapezoid">
          <img src={first.src} alt={first.alt} width="600" height="600" />
        </div>
        <p className="rd-join-tile rd-join-tile--date">
          <strong>{hero.day}</strong>
          <span>{hero.month}</span>
        </p>
        <div className="rd-join-tile rd-join-tile--cutout">
          <img src={third.src} alt={third.alt} width="537" height="537" />
        </div>
        <div className="rd-join-tile rd-join-tile--circle">
          <img src={second.src} alt={second.alt} width="600" height="600" />
        </div>
      </div>
    </section>
  );
}

export function JoinPage() {
  return (
    <div className="rd-page rd-template-join rd-redesign rd-default">
      <Header alwaysShowLogo />
      <div className="rd-main-content-wrapper">
        <main>
          <Block>
            <Hero />
          </Block>

          <div id="join-form" className="rd-join-anchor">
            <Title shape="loop-line">{form.title}</Title>
            <Block>
              {registrationClosed ? (
                <div className="rd-join-hero__copy">
                  <h2 className="rd-join-hero__title">{closedNotice.title}</h2>
                  <p className="rd-join-hero__text">{closedNotice.text}</p>
                </div>
              ) : (
                <JoinForm />
              )}
            </Block>
          </div>

          <Title shape="shape">{next.title}</Title>
          <Block>
            <div className="rd-pillar-card-set">
              <div className="rd-pillar-card-set__card-container">
                {next.cards.map((card) => (
                  <div
                    className="rd-pillar-card-set__card"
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
        </main>
        <Footer />
      </div>
    </div>
  );
}
