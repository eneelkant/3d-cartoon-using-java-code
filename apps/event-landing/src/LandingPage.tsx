const NAV_LINKS: Array<{ label: string; dropdown?: boolean }> = [
  { label: 'Expertise', dropdown: true },
  { label: 'Solutions', dropdown: true },
  { label: 'Approach' },
  { label: 'Success Stories' },
  { label: 'Company', dropdown: true },
  { label: 'Resources', dropdown: true },
];

const WHO_SHOULD_ATTEND = [
  {
    title: 'Data & Analytics Leaders: ',
    body: 'Looking to turn raw data lakes into secure, production-grade intelligence hubs.',
  },
  {
    title: 'Infrastructure & Engineering Directors: ',
    body: 'Tasked with optimizing multi-model scale without vendor lock-in.',
  },
  {
    title: 'Data Science Specialists: ',
    body: 'Scaling advanced model lifecycle operations across core workflows.',
  },
  {
    title: 'Technology Executives (CxO/VPs): ',
    body: 'Aligning technical roadmaps with measurable bottom-line business success.',
  },
];

const WHY_ATTEND = [
  {
    title: 'Move from Analytics to Autonomous Action: ',
    body: 'Learn how to transition from human-scale decision-making to agent-driven execution, automating complex workflows in real time.',
  },
  {
    title: 'Eliminate Hidden Data Costs: ',
    body: 'Discover how an AI-native data foundation powered by BigQuery, Gemini, and Spanner can remove the latency and egress costs created by fragmented data silos.',
  },
  {
    title: 'Build More Reliable AI Systems: ',
    body: 'Learn how active knowledge and semantic context layers help reduce hallucinations and improve agent accuracy.',
  },
  {
    title: 'Accelerate Time-to-Value: ',
    body: "See how 66degrees' Paradigm° framework, accelerators, and deployment expertise can reduce modernization timelines by up to 3x.",
  },
  {
    title: 'Leave with a Practical Blueprint: ',
    body: "Get a high-level Agentic Data Foundation reference architecture tailored to your organization's AI and data challenges.",
  },
];

const AGENDA = [
  { time: '2:30 PM', item: 'Keynote: Engineering the Agentic Business' },
  { time: '3:00 PM', item: 'Building on the Google Cloud Tech Stack' },
  { time: '3:30 PM', item: 'Interactive Workshop: Solving Agentic Traps' },
  { time: '4:30 PM', item: 'Blueprint Delivery & Next Steps' },
  { time: '5:30 PM', item: 'Networking & Happy Hour' },
];

export function LandingPage() {
  return (
    <div className="viewport">
      <div className="scale-wrap">
        <main className="artboard" data-node-id="5232:70" aria-label="Event landing page">
          {/* Hero — 1444×500 at 0,0 */}
          <section className="hero" data-node-id="5232:71" aria-label="Hero">
            <div className="hero__image" data-node-id="5232:72">
              <img src="/assets/hero.png" alt="" />
            </div>
            <div className="hero__overlay" data-node-id="5232:73" />
          </section>

          {/* Navbar — 1440×104, 24px padding */}
          <header className="navbar" data-node-id="5232:93">
            <div className="navbar__bar">
              <img
                className="navbar__logo"
                src="/assets/logo-66-white.svg"
                width={102}
                height={24}
                alt="66degrees"
              />
              <nav className="navbar__links" aria-label="Primary">
                {NAV_LINKS.map((link) => (
                  <a key={link.label} className="navbar__link" href="#content">
                    <span>{link.label}</span>
                    {link.dropdown ? (
                      <img src="/assets/nav-plus.svg" width={16} height={16} alt="" />
                    ) : null}
                  </a>
                ))}
              </nav>
              <button type="button" className="btn">
                CONTACT
              </button>
            </div>
          </header>

          {/* Event eyebrow + title + meta over hero */}
          <div className="event-eyebrow" data-node-id="5232:84">
            <span>EVENT</span>
          </div>
          <h1 className="event-title" data-node-id="5232:83">
            Workshop: Engineering
            <br />
            the Agentic Enterprise
          </h1>
          <div className="event-meta" data-node-id="5232:74">
            <div className="event-meta__col event-meta__col--date">
              <span className="event-meta__label">DATE</span>
              <span className="event-meta__value">July 30, 2026</span>
            </div>
            <div className="event-meta__col event-meta__col--time">
              <span className="event-meta__label">TIME</span>
              <span className="event-meta__value">2:30 PM – 6:30 PM CDT</span>
            </div>
            <div className="event-meta__col event-meta__col--location">
              <span className="event-meta__label">LOCATION</span>
              <span className="event-meta__value">
                Google Chicago – Fulton Market,
                <br />
                320 N Morgan St #600, Chicago, IL 60607
              </span>
            </div>
          </div>

          {/* Presented By sidebar — 180×274 at 59,554 */}
          <aside className="presented-by" data-node-id="5232:100">
            <p className="presented-by__label">Presented By</p>
            <img
              className="presented-by__logo-66"
              src="/assets/logo-66-night.png"
              width={117}
              height={28}
              alt="66degrees"
            />
            <img
              className="presented-by__logo-google"
              src="/assets/google-logo.png"
              width={92}
              height={31}
              alt="Google"
            />
            <hr className="presented-by__divider" />
            <p className="presented-by__reserve">Reserve Your Spot</p>
            <button type="button" className="btn">
              REGISTER NOW
            </button>
            <hr className="presented-by__divider presented-by__divider--bottom" />
          </aside>

          {/* Intro — 1007×329 at 360,554 */}
          <section className="intro" id="content" data-node-id="5232:87">
            <h2 className="intro__title">
              Move beyond passive dashboards and enter the era of structured enterprise action.
            </h2>
            <div className="intro__body">
              <p>
                Most enterprises remain trapped in a cycle of isolated AI pilots that fail to scale.
                True market leadership requires moving beyond abstract ambition to direct
                operational execution.
              </p>
              <p>
                To help your organization make that transition from experimentation to
                enterprise-wide adoption, join 66degrees and Google Cloud at the Google Chicago
                office for an interactive, consultative whiteboard session.
              </p>
              <p>
                Map real solutions to critical infrastructure roadblocks - including data silos,
                model drift, and cost management—before designing a portable data foundation
                directly on Google Cloud infrastructure and concluding the evening with an exclusive
                networking happy hour.
              </p>
            </div>
          </section>

          {/* Who Should Attend — at 360,918 */}
          <section className="who" data-node-id="5232:94">
            <h2 className="section-title">Who Should Attend</h2>
            <ul className="bullet-list">
              {WHO_SHOULD_ATTEND.map((item) => (
                <li key={item.title}>
                  <strong>{item.title}</strong>
                  {item.body}
                </li>
              ))}
            </ul>
          </section>

          {/* Why Attend — at 360,1132 */}
          <section className="why" data-node-id="5232:97">
            <h2 className="section-title">Why Attend</h2>
            <ul className="bullet-list">
              {WHY_ATTEND.map((item) => (
                <li key={item.title}>
                  <strong>{item.title}</strong>
                  {item.body}
                </li>
              ))}
            </ul>
          </section>

          {/* Agenda — 1002×617 at 360,1515 */}
          <section className="agenda" data-node-id="5232:108">
            <h2 className="section-title">Agenda</h2>
            <div className="agenda__rows">
              {AGENDA.map((row, index) => (
                <div
                  key={row.time}
                  className={
                    index === AGENDA.length - 1
                      ? 'agenda__row agenda__row--last'
                      : index >= 3
                        ? 'agenda__row agenda__row--taller'
                        : 'agenda__row'
                  }
                >
                  <span>{row.time}</span>
                  <span>{row.item}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Closing intro — at 360,2225 */}
          <section className="closing" data-node-id="5232:90">
            <h2 className="closing__title">
              Unlock predictable transformation backed by elite Google Cloud expertise.
            </h2>
            <p className="closing__body">
              Building an autonomous business model requires a partner who transitions strategy into
              measurable execution. As a Diamond Tier Partner and 4x Google Cloud Partner of the Year
              for AI, 66degrees eliminates rollout friction. We ensure your underlying data
              foundation is production-ready, secure, and built for scale. Secure your seat for our
              July 30th whiteboarding session and stay for conversations at the closing happy hour.
            </p>
          </section>

          {/* Footer CTA — 1055×196 at 336,2507 */}
          <section className="footer-cta" data-node-id="5232:126" aria-label="Register">
            <p className="footer-cta__text">This is a partner event, click here to register!</p>
            <button type="button" className="btn">
              REGISTER NOW
            </button>
          </section>
        </main>
      </div>
    </div>
  );
}
