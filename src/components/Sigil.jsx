/* Line icons for the site's sections, drawn for this site around five
   ideas: a tripwire, a cage, a camera, an eye and an open channel. */

const PATHS = {
  // two anchors and the line strung between them
  wire: (
    <>
      <path d="M4.5 9 7.5 12 4.5 15 1.5 12Z" />
      <path d="M19.5 9 22.5 12 19.5 15 16.5 12Z" />
      <path d="M7.5 12h3.2M13.3 12h3.2" />
      <circle cx="12" cy="12" r="1.1" fill="currentColor" stroke="none" />
      <path d="M12 8.2v1.4M12 14.4v1.4" />
    </>
  ),
  // a hexagonal cell holding three linked nodes
  cage: (
    <>
      <path d="M12 2.2 20.5 7.1v9.8L12 21.8 3.5 16.9V7.1Z" />
      <path d="M12 8.2 15.4 14H8.6Z" strokeOpacity="0.55" />
      <circle cx="12" cy="8.2" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="15.4" cy="14" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="8.6" cy="14" r="1.3" fill="currentColor" stroke="none" />
    </>
  ),
  // a lens inside viewfinder corners
  cam: (
    <>
      <path d="M2 7V3.5h3.5M18.5 3.5H22V7M22 17v3.5h-3.5M5.5 20.5H2V17" />
      <rect x="6" y="8" width="12" height="8" rx="1.2" />
      <circle cx="12" cy="12" r="2.3" />
      <circle cx="12" cy="12" r="0.7" fill="currentColor" stroke="none" />
    </>
  ),
  // an eye with a reticle
  eye: (
    <>
      <path d="M2 12C6 5.6 18 5.6 22 12 18 18.4 6 18.4 2 12Z" />
      <circle cx="12" cy="12" r="3.1" />
      <circle cx="12" cy="12" r="0.9" fill="currentColor" stroke="none" />
      <path d="M12 2v2.6M12 19.4V22" />
    </>
  ),
  // a transmitter and its signal
  signal: (
    <>
      <circle cx="12" cy="15" r="1.4" fill="currentColor" stroke="none" />
      <path d="M12 16.4V22" />
      <path d="M8.2 11.4a5.4 5.4 0 0 1 7.6 0" />
      <path d="M5.2 8.4a9.6 9.6 0 0 1 13.6 0" />
      <path d="M2.4 5.4a13.6 13.6 0 0 1 19.2 0" strokeOpacity="0.5" />
    </>
  ),
};

export default function Sigil({ name, size = 22, className = '' }) {
  return (
    <svg
      className={`sigil ${className}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {PATHS[name]}
    </svg>
  );
}

/* The small label above a section heading: icon, number, name. */
export function SectionTag({ sigil, index, children, className = '' }) {
  return (
    <p className={`section__tag ${className}`}>
      <Sigil name={sigil} />
      <span className="section__tag-no">{index}</span>
      <span>{children}</span>
    </p>
  );
}

/* A tripwire strung between two sections, with a pulse running along it. */
export function Tripwire() {
  return (
    <div className="tripwire container" aria-hidden="true">
      <span className="tripwire__node" />
      <span className="tripwire__line" />
      <span className="tripwire__node" />
    </div>
  );
}
