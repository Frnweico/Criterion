import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import ChecklistSection from "@/components/ChecklistSection/ChecklistSection";
import Footer from "@/components/Footer/Footer";
import Gallery from "@/components/Gallery/Gallery";
import { GALLERY as EXISTING_GALLERY, GALLERY_NOTE } from "@/lib/midtown";
import { getProject } from "@/lib/projects";
import { pageMetadata, projectListingJsonLd } from "@/lib/seo";
import { HERO, HOME, LOCATION, PAYMENT, PROGRESS, PROPERTY, VIEWING } from "./content";
import { Button, SectionHeader } from "./components/ui";
import ProgressAccordion from "./components/ProgressAccordion";
import FloorPlans from "./components/FloorPlans";
import PropertyMapClient from "./components/PropertyMapClient";
import ViewingForm from "./components/ViewingForm";
import s from "./page.module.css";

const project = getProject("midtown-terraces")!;
const galleryPhotos = EXISTING_GALLERY.slice(0, 5);

export const metadata: Metadata = pageMetadata(
  "/projects/midtown-terraces",
  "The Midtown Terraces in Gwarinpa, Abuja",
  "A home you can see taking shape. Four terrace homes in Gwarinpa, Abuja, built and paid for one milestone at a time.",
  HERO.image,
);

export default function MidtownTerracesPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            projectListingJsonLd("/projects/midtown-terraces", project),
          ).replace(/</g, "\\u003c"),
        }}
      />
      <main className={s.page}>

      <nav className={s.breadcrumb} aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <span aria-hidden>/</span>
        <Link href="/projects">Projects</Link>
        <span aria-hidden>/</span>
        <span aria-current="page">{PROPERTY.name}</span>
      </nav>

      {/* ───────── Hero ───────── */}
      <section className={s.hero} id="midtown-terraces">
        <div className={s.heroText}>
          <p className={s.eyebrow}>
            <span className={s.diamond} aria-hidden />
            {PROPERTY.eyebrow}
          </p>
          <h1 className={s.h1}>{HERO.title}</h1>
          <a className={s.textLink} href="#private-viewing">
            {HERO.cta}
          </a>
        </div>
        <div className={s.heroImage}>
          <Image
            src={HERO.image}
            alt={HERO.imageAlt}
            fill
            sizes="100vw"
            preload
            className={s.heroMedia}
          />
        </div>
      </section>

      {/* ───────── Availability and price ───────── */}
      <section className={s.availability} aria-label="Availability and price">
        <div className={s.availGrid}>
          <p className={s.remain}>
            <span className={s.wine}>{HERO.remainHighlight}</span>
            {HERO.remainRest}
          </p>
          <p className={s.availProgress}>{HERO.progressLine}</p>
          <div className={s.prices}>
            <div>
              <p className={s.priceLabel}>Finished</p>
              <p className={s.priceValue}>{PROPERTY.prices.finishedLong}</p>
            </div>
            <div>
              <p className={s.priceLabel}>Semi-finished</p>
              <p className={s.priceValue}>{PROPERTY.prices.semiLong}</p>
            </div>
          </div>
          <div className={s.availCta}>
            <Button href="#private-viewing">Request a Private Viewing</Button>
          </div>
        </div>
      </section>

      {/* ───────── Construction progress ───────── */}
      <section className={s.progress} id="construction-progress">
        <div className={s.progressHeader}>
          <SectionHeader>{PROGRESS.eyebrow}</SectionHeader>
        </div>
        <div className={s.progressIntro}>
          <h2 className={s.h3}>{PROGRESS.title}</h2>
          <p className={s.lead}>{PROGRESS.intro}</p>
        </div>
        <div className={s.dates}>
          <p>
            Projected completion: <strong>{PROPERTY.projectedCompletion}</strong>
          </p>
          <p>
            Handover: <strong>{PROPERTY.handover}</strong>
          </p>
        </div>
        <ProgressAccordion phases={PROGRESS.phases} />
      </section>

      {/* ───────── The home ───────── */}
      <section className={s.home} id="the-home">
        <SectionHeader className={s.homeHeader}>{HOME.eyebrow}</SectionHeader>
        <div className={s.homeBody}>
          <div className={s.homeIntro}>
            <h2 className={s.h3}>{HOME.title}</h2>
            <p className={s.lead}>{HOME.intro}</p>
          </div>
          <table className={s.specs}>
            <thead>
              <tr>
                <th scope="col">{HOME.specHeader[0]}</th>
                <th scope="col">{HOME.specHeader[1]}</th>
              </tr>
            </thead>
            <tbody>
              {HOME.specs.map(([k, v]) => (
                <tr key={k}>
                  <th scope="row">{k}</th>
                  <td>{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* ───────── Floor plans ───────── */}
      <section className={s.floors} id="floor-plans">
        <FloorPlans />
      </section>

      <Gallery
        photos={galleryPhotos}
        note={GALLERY_NOTE}
        desktopPhotos={galleryPhotos}
      />

      {/* ───────── Location ───────── */}
      <section className={s.location} id="location">
        <div className={s.locationHead}>
          <SectionHeader>{LOCATION.eyebrow}</SectionHeader>
          <div className={s.locationIntro}>
            <h2 className={s.h3Loc}>{LOCATION.title}</h2>
            <p className={s.body}>{LOCATION.intro}</p>
          </div>
        </div>
        <PropertyMapClient lat={PROPERTY.coordinates.lat} lng={PROPERTY.coordinates.lng} label={PROPERTY.eyebrow} />
        <div className={s.addressRow}>
          <div className={s.address}>
            <p className={s.smallLabel}>{LOCATION.addressLabel}</p>
            <p className={s.addressText}>{PROPERTY.address}</p>
          </div>
          <div className={s.nearby}>
            <p className={s.smallLabel}>{LOCATION.nearbyLabel}</p>
            <ul>
              {LOCATION.nearby.map((n) => (
                <li key={n}>
                  <Image
                    className={s.nearbyMark}
                    src="/midtown/nearby-dot.svg"
                    alt=""
                    width={33}
                    height={25}
                  />
                  <span className={s.nearbyDot} aria-hidden />
                  {n}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ───────── Build As You Pay ───────── */}
      <section className={s.pay} id="build-as-you-pay">
        <div className={s.payTop}>
          <div className={s.payIntro}>
            <SectionHeader>{PAYMENT.eyebrow}</SectionHeader>
            <h2 className={s.h3Pay}>{PAYMENT.title}</h2>
            <p className={s.lead}>{PAYMENT.intro}</p>
          </div>
          <div className={s.priceBox}>
            <span className={s.priceBoxLabel}>
              <span className={s.softDiamond} aria-hidden />
              {PAYMENT.priceLabel}
            </span>
            <span className={s.priceBoxValue}>{PAYMENT.priceValue}</span>
          </div>
        </div>
        <table className={s.schedule}>
          <thead>
            <tr>
              <th scope="col">{PAYMENT.tableHeader[0]}</th>
              <th scope="col" className={s.payCol}>
                {PAYMENT.tableHeader[1]}
              </th>
              <th scope="col" className={s.statusCol}>
                {PAYMENT.tableHeader[2]}
              </th>
            </tr>
          </thead>
          <tbody>
            {PAYMENT.rows.map((r) => (
              <tr key={r.milestone} className={r.status === "Complete" ? s.done : ""}>
                <th scope="row">
                  <span className={s.milestone}>{r.milestone}</span>
                  <span className={s.paymentMobile}>{r.payment}</span>
                </th>
                <td className={s.payCol}>{r.payment}</td>
                <td className={s.statusCol}>{r.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className={s.joining}>
          <strong>{PAYMENT.joiningLead}</strong>
          {PAYMENT.joiningRest}
        </p>
        <div className={`${s.priceBox} ${s.priceBoxWide}`}>
          <span className={s.priceBoxLabel}>
            <span className={s.softDiamond} aria-hidden />
            {PAYMENT.separateLabel}
          </span>
          <span className={s.priceBoxValue}>{PAYMENT.separateValue}</span>
        </div>
        <Button href="#private-viewing">Request a Private Viewing</Button>
      </section>

      {/* ───────── Private viewing ───────── */}
      <section className={s.viewing} id="private-viewing">
        <div className={s.viewingBox}>
          <div className={s.viewingIntro}>
            <h2 className={s.h3View}>{VIEWING.title}</h2>
            <p className={s.body}>{VIEWING.intro}</p>
          </div>
          <ViewingForm />
        </div>
      </section>

      <ChecklistSection />
      </main>
      <Footer />
    </>
  );
}
