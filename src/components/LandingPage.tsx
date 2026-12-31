import { ArrowDown, ArrowRight, ArrowUpRight, Compass, MapPin, Utensils } from 'lucide-react';
import { APP_PATH } from '../routes';
import '../styles/landing.css';

function PickPreview() {
  return (
    <figure className="field-preview">
      <svg className="field-map" viewBox="0 0 560 480" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <path className="field-water" d="M-25 346C132 271 93 173 202 119S338 82 460-33H612V-66H380C291 36 204 33 142 81S48 241-25 271Z" />
        <g className="field-streets">
          <path d="M-44 394C81 346 143 220 195 169s103-36 155-69S454 11 529-35M-22 434C115 373 164 244 223 192s102-40 171-74S497 29 570-22M2 483C130 405 186 285 245 230s123-41 187-83S537 54 601 25M-20 211C61 156 71 92 119 48S232 3 303-56M-39 117C38 87 46 36 114-9" />
          <path d="M253 510C286 467 306 388 349 354s98-40 158-71 82-61 104-126M328 520C363 469 369 407 430 378s98-40 166-91M402 516C427 474 436 430 492 407s78-27 106-57M433 326l-44-79m110 48-53-80m-135 98-33-61m-10-23-36-45m-41 42 41 58m205-173 54 65m-132-99 30 47M47 338l91 45m-62-69 93 47M115 263l83 57M149 209l65 57M207 42l24 56M484 10l44 35" />
        </g>
        <path className="field-trail" d="M34 423C108 381 136 305 193 242s96-60 151-79c54-19 89-48 123-90" />
        <circle className="field-waypoint" cx="467" cy="73" r="13" />
        <circle className="field-waypoint-center" cx="467" cy="73" r="4" />
      </svg>
      <figcaption className="field-legend">
        <span><Compass size={17} aria-hidden="true" /> From the field</span>
        <span>Example pick</span>
      </figcaption>
      <article className="field-note" aria-label="Example recommendation">
        <div className="field-note-category"><Utensils size={16} aria-hidden="true" /> Food &amp; Stall</div>
        <h2>The morning lumpia stall</h2>
        <p>Go before nine, while the wrappers are still warm. Ask for extra peanut sauce.</p>
        <div className="field-note-location"><MapPin size={16} aria-hidden="true" /> Quezon City, Philippines</div>
        <details className="field-note-details">
          <summary>What makes it a JustOne pick?</summary>
          <p>A good daily pick gives you something you can try: when to go and what to order.</p>
        </details>
      </article>
    </figure>
  );
}

export function LandingPage() {
  return (
    <div className="field-page">
      <header className="field-header field-wrap">
        <a className="field-brand" href="/">
          <img src="/logo.svg" alt="" width="36" height="36" />
          JustOne
        </a>
        <nav aria-label="Landing navigation">
          <a className="field-nav-link" href="#how-it-works">How it works</a>
          <a className="field-nav-link field-nav-app" href={APP_PATH}>Open app <ArrowUpRight size={16} aria-hidden="true" /></a>
        </nav>
      </header>

      <main>
        <section className="field-hero field-wrap" aria-labelledby="field-title">
          <div className="field-intro">
            <p className="field-kicker"><span /> A neighborhood field guide</p>
            <h1 id="field-title">Good tips come from <em>real people.</em></h1>
            <p className="field-lede">
              A stall that opens before sunrise. A repair shop worth walking to. On JustOne, people who sign in with Pi get one pick per day. See what they’d spend it on.
            </p>
            <div className="field-hero-actions">
              <a className="field-cta" href={APP_PATH}>Browse picks <ArrowRight size={19} aria-hidden="true" /></a>
              <a className="field-story-link" href="#how-it-works">Read the story <ArrowDown size={17} aria-hidden="true" /></a>
            </div>
            <p className="field-guest">No sign-in needed to browse.</p>
          </div>
          <PickPreview />
        </section>

        <section className="field-story" id="how-it-works" aria-labelledby="field-story-title">
          <div className="field-wrap field-story-layout">
            <div className="field-story-intro">
              <p className="field-kicker"><span /> How JustOne works</p>
              <h2 id="field-story-title">What would you tell a friend?</h2>
              <p>Hundreds of star ratings won’t tell you when the lumpia is still warm. That’s the kind of detail worth passing on.</p>
            </div>
            <ol className="field-steps">
              <li>
                <span aria-hidden="true">01</span>
                <div><h3>Browse without an account.</h3><p>Look around by city or category, from food stalls and shops to songs and useful tips.</p></div>
              </li>
              <li>
                <span aria-hidden="true">02</span>
                <div><h3>Spend your daily pick.</h3><p>Sign in with Pi to share one recommendation. Your next slot opens at midnight UTC.</p></div>
              </li>
              <li>
                <span aria-hidden="true">03</span>
                <div><h3>Come back after you try it.</h3><p>Tap “I Tried This” to vouch for a pick, or share it with someone who’d use it.</p></div>
              </li>
            </ol>
          </div>
        </section>
      </main>

      <footer className="field-footer field-wrap">
        <div>
          <p className="field-kicker">JustOne · Built on Pi</p>
          <p>Find something worth trying.</p>
        </div>
        <a className="field-cta" href={APP_PATH}>Explore Discover <ArrowRight size={19} aria-hidden="true" /></a>
      </footer>
    </div>
  );
}
