// LevelUp Ecosystem signature ("Built by" + logo), the same as on blackpater.com.
const CSS =
  '.lu-built-by{display:inline-flex;align-items:center;gap:.5rem;color:inherit;opacity:.6;text-decoration:none;transition:opacity .2s ease;vertical-align:middle}' +
  '.lu-built-by:hover,.lu-built-by:focus-visible{opacity:1}' +
  '.lu-built-by__label{font-size:.7rem;letter-spacing:.18em;text-transform:uppercase}' +
  '.lu-built-by__logo{height:1rem;width:auto}' +
  '.lu-built-by__sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}';

export function LevelUpBuiltBy({ source }: { source: string }) {
  const href = `https://levelup-ecosystem.com/?utm_source=${source}&utm_medium=referral&utm_campaign=built_by`;
  return (
    <>
      <style>{CSS}</style>
      <a
        href={href}
        target="_blank"
        rel="noopener"
        className="lu-built-by"
        data-lu-built-by=""
        title="Website by LevelUp Ecosystem"
        aria-label="Website built by LevelUp Ecosystem (opens in a new tab)"
      >
        <span className="lu-built-by__label">Built by</span>
        <span className="lu-built-by__sr">LevelUp Ecosystem</span>
        <svg className="lu-built-by__logo" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 220" fill="none" aria-hidden="true" focusable="false">
          <defs>
            <linearGradient id="lu-bb-top" x1="500" y1="10" x2="500" y2="90" gradientUnits="userSpaceOnUse">
              <stop stopColor="currentColor" stopOpacity="0.95" />
              <stop offset="1" stopColor="currentColor" stopOpacity="0.80" />
            </linearGradient>
            <linearGradient id="lu-bb-bottom" x1="500" y1="95" x2="500" y2="205" gradientUnits="userSpaceOnUse">
              <stop stopColor="currentColor" stopOpacity="0.75" />
              <stop offset="1" stopColor="currentColor" stopOpacity="0.45" />
            </linearGradient>
          </defs>
          <text x="50%" y="85" textAnchor="middle" fill="url(#lu-bb-top)" fontFamily="system-ui, -apple-system, 'Segoe UI', Roboto, 'DM Sans', sans-serif" fontSize="100px" fontWeight="900" letterSpacing="-0.01em">LevelUp</text>
          <text x="50%" y="198" textAnchor="middle" fill="url(#lu-bb-bottom)" fontFamily="system-ui, -apple-system, 'Segoe UI', Roboto, 'DM Sans', sans-serif" fontSize="135px" fontWeight="900" letterSpacing="0.01em">Ecosystem</text>
        </svg>
      </a>
    </>
  );
}
