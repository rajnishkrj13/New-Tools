import { ImageResponse } from 'next/og';
import { fromQuery, whatText } from '@/lib/typing/share';

/** The picture shown when a typing result is shared on WhatsApp, X or LinkedIn. */
export async function GET(req: Request) {
  const r = fromQuery(Object.fromEntries(new URL(req.url).searchParams));
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: '#f4f1ea', padding: 64, fontFamily: 'sans-serif', color: '#1b1915' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 44, height: 44, background: '#1b1915', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#f4f1ea', fontSize: 30, fontWeight: 700 }}>T</div>
          <div style={{ display: 'flex', fontSize: 34, fontWeight: 700 }}>
            Tooly<span style={{ color: '#c0402b' }}>verse</span>
          </div>
          <div style={{ marginLeft: 'auto', fontSize: 24, color: '#8a3b6a', letterSpacing: 3 }}>TYPING RESULT</div>
        </div>
        {r ? (
          <div style={{ display: 'flex', flexDirection: 'column', marginTop: 'auto' }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 24 }}>
              <div style={{ display: 'flex', fontSize: 190, fontWeight: 700, lineHeight: 1, letterSpacing: -6 }}>{r.netWpm}</div>
              <div style={{ display: 'flex', fontSize: 56, fontWeight: 700 }}>WPM</div>
              <div style={{ display: 'flex', fontSize: 56, color: '#2c6a45', marginLeft: 32 }}>{r.accuracy}%</div>
              <div style={{ display: 'flex', fontSize: 30, color: '#47433b' }}>accuracy</div>
            </div>
            <div style={{ display: 'flex', fontSize: 36, color: '#47433b', marginTop: 18 }}>{whatText(r)}</div>
            <div style={{ display: 'flex', fontSize: 24, color: '#6b6458', marginTop: 28 }}>Take the free typing test at toolyverse.com/typing-test</div>
          </div>
        ) : (
          <div style={{ display: 'flex', fontSize: 80, fontWeight: 700, marginTop: 'auto' }}>Free typing test: English and Hindi</div>
        )}
      </div>
    ),
    { width: 1200, height: 630, headers: { 'Cache-Control': 'public, max-age=86400' } },
  );
}
