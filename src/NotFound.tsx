import { useEffect } from 'react';
import { LevelUpBuiltBy } from './LevelUpBuiltBy';

/** The page shown for an address that does not exist on this site. */
export function NotFound({
  name,
  source,
  bg,
  fg,
  accent,
  accentText = '#fff'
}: {
  name: string;
  source: string;
  bg: string;
  fg: string;
  accent: string;
  accentText?: string;
}) {
  useEffect(() => {
    document.title = `Page not found · ${name}`;
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex';
    document.head.appendChild(meta);
    return () => meta.remove();
  }, [name]);
  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '1.25rem',
        padding: '2rem 1.5rem',
        textAlign: 'center',
        background: bg,
        color: fg
      }}
    >
      <p style={{ margin: 0, fontSize: '.75rem', letterSpacing: '.22em', textTransform: 'uppercase', opacity: 0.6 }}>{name}</p>
      <h1 style={{ margin: 0, fontSize: 'clamp(4.5rem, 16vw, 9rem)', lineHeight: 1, fontWeight: 600, letterSpacing: '-.03em' }}>404</h1>
      <p style={{ margin: 0, fontSize: '1.15rem', fontWeight: 500 }}>This page doesn’t exist.</p>
      <p style={{ margin: 0, maxWidth: '26rem', opacity: 0.7, lineHeight: 1.55 }}>
        The link may be broken or the page may have moved. Everything else is still here.
      </p>
      <a
        href='/'
        style={{
          marginTop: '.5rem',
          display: 'inline-flex',
          alignItems: 'center',
          padding: '.8rem 1.6rem',
          borderRadius: 999,
          background: accent,
          color: accentText,
          textDecoration: 'none',
          fontWeight: 600,
          fontSize: '.95rem'
        }}
      >
        Back to the home page
      </a>
      <div style={{ marginTop: '2.5rem', fontSize: '.9rem' }}>
        <LevelUpBuiltBy source={source} />
      </div>
    </main>
  );
}
