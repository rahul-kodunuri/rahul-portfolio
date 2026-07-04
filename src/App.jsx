import React, { useEffect, useRef, useState, useCallback } from 'react';
import { ArrowUpRight, Mail, Phone, ExternalLink } from 'lucide-react';

/* ---------------------------------------------------------
   DATA
--------------------------------------------------------- */

const PRINCIPLES = [
  {
    label: '01',
    text: "I debug from first principles, not from Stack Overflow's first result.",
  },
  {
    label: '02',
    text: 'State lives in one place. Everything else just reads from it.',
  },
  {
    label: '03',
    text: 'I ship things that survive handoff — documented, not just working.',
  },
  {
    label: '04',
    text: 'A vague spec is a decision I get to make, not a blocker.',
  },
];

const WORK = [
  {
    id: 'voice',
    title: 'Full-duplex voice system',
    tag: 'Real-time audio',
    summary: 'Simultaneous streaming + playback, without collisions.',
    problem:
      "A live AI voice feature needed to stream the user's mic while the AI spoke back — naive builds let both run at once, causing feedback loops and dead conversations on any dropped connection.",
    approach:
      "Built a state-machine for mic gating: the mic is hard-disabled the instant playback starts, and re-enabled only on an explicit playback-complete acknowledgment rather than assumed timing. Layered auto-reconnect on top, up to 5 retries, so a flaky connection doesn't end the session.",
    outcome:
      'Zero audio collisions in testing; dropped-connection failures effectively eliminated.',
  },
  {
    id: 'pipeline',
    title: '7-state recording pipeline',
    tag: 'Audio processing',
    summary: 'Pause, resume, and merge — without a single audible click.',
    problem:
      'AI-driven skill assessments needed users to pause and resume spoken answers mid-recording, but naively concatenating WAV chunks introduces clicks, gaps, and corrupted headers.',
    approach:
      'Designed a 7-state pipeline (idle → loading → listening → ready → recording → paused → submitting) with careful buffer management across pause/resume boundaries, plus RMS-based voice activity detection to separate speech from silence for the assessment engine.',
    outcome:
      'Gapless recordings, reliably processed — later reused across a second interview screen.',
  },
  {
    id: 'video',
    title: 'Native video player rebuild',
    tag: 'Architecture',
    summary: 'One monolith became four modular, memoized pieces.',
    problem:
      'The lesson player was a single screen mixing rendering, controls, and quiz logic — hard to extend, and it crashed on some Android devices with an opaque ExoPlayer error.',
    approach:
      "Split it into modular components and shipped timestamp-triggered assessment overlays synced to native playback events. Traced the crash to dependency version drift interacting with Android's activity lifecycle — the player held a reference to an Activity that could go null on backgrounding.",
    outcome:
      'Crash resolved at the root cause, not patched around; player architecture now extensible.',
  },
  {
    id: 'sync',
    title: 'The 5-second bug',
    tag: 'Debugging',
    summary: 'A typo-scale error, at production scale.',
    problem:
      'Progress-tracking data was drifting for some users, with no obvious symptom in the frontend code itself.',
    approach:
      'Read the polling spec line-by-line against the implementation instead of trusting the code was correct, and found a 5-second interval running where the spec called for 5 minutes.',
    outcome:
      'Fixed before it silently corrupted data at scale — invisible bugs are still bugs.',
  },
  {
    id: 'journey',
    title: 'Learning-journey refactor',
    tag: 'Data architecture',
    summary: 'Backend is the source of truth. No exceptions.',
    problem:
      'Module and milestone status was at risk of being recomputed client-side — a fragile pattern where any drift from backend truth creates silent, hard-to-trace bugs.',
    approach:
      'Rebuilt the screens to derive status purely from API-provided fields, holding the line on a team-agreed architecture boundary even when the API response was momentarily inconsistent.',
    outcome:
      'Traced those inconsistencies to their source — and found a backend bug affecting multiple activities.',
  },
];

const STACK = [
  { group: 'Languages', items: ['JavaScript'] },
  {
    group: 'Mobile',
    items: [
      'React Native',
      'React Hooks',
      'React Navigation',
      'Native Modules',
    ],
  },
  { group: 'State / Data', items: ['React Query', 'Zustand'] },
  { group: 'Backend / Services', items: ['Firebase Auth', 'Firestore'] },
  {
    group: 'Integration',
    items: ['REST APIs', 'Axios', 'WebSockets', 'PCM Audio Streaming'],
  },
  { group: 'Tooling', items: ['Git', 'GitHub', 'adb', 'Gradle'] },
];

/* ---------------------------------------------------------
   CUSTOM CURSOR
--------------------------------------------------------- */

function useCanHover() {
  const [canHover, setCanHover] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    setCanHover(mq.matches);
    const handler = (e) => setCanHover(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);
  return canHover;
}

function Cursor({ canHover }) {
  const dotRef = useRef(null);
  const ringRef = useRef(null);
  const [label, setLabel] = useState('');
  const [variant, setVariant] = useState('default'); // default | link | view

  const mouse = useRef({ x: 0, y: 0 });
  const ring = useRef({ x: 0, y: 0 });
  const raf = useRef(null);

  useEffect(() => {
    if (!canHover) return;

    const onMove = (e) => {
      mouse.current.x = e.clientX;
      mouse.current.y = e.clientY;
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0) translate(-50%, -50%)`;
      }
    };

    const loop = () => {
      ring.current.x += (mouse.current.x - ring.current.x) * 0.18;
      ring.current.y += (mouse.current.y - ring.current.y) * 0.18;
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ring.current.x}px, ${ring.current.y}px, 0) translate(-50%, -50%)`;
      }
      raf.current = requestAnimationFrame(loop);
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    raf.current = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener('mousemove', onMove);
      cancelAnimationFrame(raf.current);
    };
  }, [canHover]);

  useEffect(() => {
    if (!canHover) return;
    const onOver = (e) => {
      const target = e.target.closest('[data-cursor]');
      if (!target) {
        setVariant('default');
        setLabel('');
        return;
      }
      const kind = target.getAttribute('data-cursor');
      setVariant(kind);
      setLabel(target.getAttribute('data-cursor-label') || '');
    };
    document.addEventListener('mouseover', onOver);
    return () => document.removeEventListener('mouseover', onOver);
  }, [canHover]);

  if (!canHover) return null;

  const ringScale = variant === 'default' ? 1 : variant === 'view' ? 2.6 : 1.8;

  return (
    <>
      <div
        ref={dotRef}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: 6,
          height: 6,
          borderRadius: '50%',
          background: '#e9a23b',
          pointerEvents: 'none',
          zIndex: 9999,
          willChange: 'transform',
          opacity: variant === 'view' ? 0 : 1,
          transition: 'opacity 0.2s ease',
        }}
      />
      <div
        ref={ringRef}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: 36,
          height: 36,
          borderRadius: '50%',
          border: '1px solid rgba(233,162,59,0.6)',
          background:
            variant === 'view' ? 'rgba(233,162,59,0.12)' : 'transparent',
          pointerEvents: 'none',
          zIndex: 9998,
          willChange: 'transform',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transition:
            'width 0.25s ease, height 0.25s ease, background 0.25s ease, border-color 0.25s ease',
          width: 36 * ringScale,
          height: 36 * ringScale,
          marginLeft: -(36 * ringScale) / 2 + 18,
          marginTop: -(36 * ringScale) / 2 + 18,
        }}
      >
        {label && (
          <span
            style={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: 10,
              letterSpacing: '0.08em',
              color: '#e9a23b',
              textTransform: 'uppercase',
              whiteSpace: 'nowrap',
            }}
          >
            {label}
          </span>
        )}
      </div>
    </>
  );
}

/* ---------------------------------------------------------
   MAGNETIC CARD WRAPPER
--------------------------------------------------------- */

function Magnetic({
  children,
  strength = 14,
  className = '',
  style = {},
  ...rest
}) {
  const ref = useRef(null);
  const raf = useRef(null);
  const target = useRef({ x: 0, y: 0 });
  const current = useRef({ x: 0, y: 0 });

  const onMove = useCallback(
    (e) => {
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / rect.width - 0.5;
      const relY = (e.clientY - rect.top) / rect.height - 0.5;
      target.current.x = relX * strength;
      target.current.y = relY * strength;
      el.style.setProperty(
        '--gx',
        `${((e.clientX - rect.left) / rect.width) * 100}%`,
      );
      el.style.setProperty(
        '--gy',
        `${((e.clientY - rect.top) / rect.height) * 100}%`,
      );
      el.style.setProperty('--glow', '1');
    },
    [strength],
  );

  const onLeave = useCallback(() => {
    target.current.x = 0;
    target.current.y = 0;
    if (ref.current) ref.current.style.setProperty('--glow', '0');
  }, []);

  useEffect(() => {
    const loop = () => {
      current.current.x += (target.current.x - current.current.x) * 0.15;
      current.current.y += (target.current.y - current.current.y) * 0.15;
      if (ref.current) {
        ref.current.style.transform = `translate3d(${current.current.x}px, ${current.current.y}px, 0)`;
      }
      raf.current = requestAnimationFrame(loop);
    };
    raf.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf.current);
  }, []);

  return (
    <div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      className={className}
      style={{ willChange: 'transform', ...style }}
      {...rest}
    >
      {children}
    </div>
  );
}

/* ---------------------------------------------------------
   SCROLL REVEAL
--------------------------------------------------------- */

function Reveal({ children, className = '', delay = 0 }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true);
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateY(0)' : 'translateY(22px)',
        transition: `opacity 0.7s ease ${delay}ms, transform 0.7s ease ${delay}ms`,
      }}
    >
      {children}
    </div>
  );
}

/* ---------------------------------------------------------
   MAIN
--------------------------------------------------------- */

export default function Portfolio() {
  const canHover = useCanHover();
  const [activeCase, setActiveCase] = useState(null);

  const handleKeyToggle = (id) => (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setActiveCase((prev) => (prev === id ? null : id));
    }
  };

  return (
    <div
      style={{
        background: '#0a0b0f',
        color: '#eceef1',
        fontFamily: "'Inter', -apple-system, sans-serif",
        minHeight: '100vh',
        cursor: canHover ? 'none' : 'auto',
        position: 'relative',
        overflowX: 'hidden',
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap');
        * { box-sizing: border-box; }
        .heading-font { font-family: 'Space Grotesk', sans-serif; }
        .mono-font { font-family: 'JetBrains Mono', monospace; }
        a { color: inherit; text-decoration: none; }
        ::selection { background: rgba(233,162,59,0.3); color: #fff; }
        .glow-card {
          position: relative;
        }
        .glow-card::before {
          content: "";
          position: absolute;
          inset: 0;
          border-radius: inherit;
          padding: 1px;
          background: radial-gradient(220px circle at var(--gx, 50%) var(--gy, 50%), rgba(233,162,59,0.55), transparent 60%);
          opacity: var(--glow, 0);
          transition: opacity 0.3s ease;
          pointer-events: none;
        }
        @media (prefers-reduced-motion: reduce) {
          * { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }
        }
      `}</style>

      <Cursor canHover={canHover} />

      <div style={{ maxWidth: 880, margin: '0 auto', padding: '0 24px' }}>
        {/* HERO */}
        <header
          style={{
            padding: '84px 0 56px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            borderBottom: '1px solid #1c1e24',
            textAlign: 'left',
          }}
        >
          <Reveal>
            <div
              className="mono-font"
              style={{
                fontSize: 12,
                color: '#e9a23b',
                letterSpacing: '0.12em',
                marginBottom: 20,
              }}
            >
              REACT NATIVE DEVELOPER
            </div>
          </Reveal>
          <Reveal delay={80}>
            <h1
              className="heading-font"
              style={{
                fontSize: 'clamp(38px, 6.5vw, 68px)',
                fontWeight: 700,
                lineHeight: 1.05,
                letterSpacing: '-0.02em',
                margin: 0,
              }}
            >
              Rahul Kodunuri
            </h1>
          </Reveal>
          <Reveal delay={160}>
            <p
              style={{
                fontSize: 19,
                color: '#9aa0aa',
                maxWidth: 620,
                marginTop: 22,
                lineHeight: 1.6,
              }}
            >
              I build reliable React Native experiences by thinking in systems
              first — where state lives, how contracts hold, and what breaks
              when multiple things happen at once.
            </p>
          </Reveal>

          <Reveal delay={210}>
            <div
              style={{
                display: 'flex',
                gap: 10,
                flexWrap: 'wrap',
                marginTop: 18,
              }}
            >
              {[
                'React Native',
                'State & contracts',
                'Performance',
                'Debugging',
              ].map((t) => (
                <span
                  key={t}
                  style={{
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: 12.5,
                    padding: '7px 12px',
                    borderRadius: 999,
                    border: '1px solid #2a2d34',
                    background: 'rgba(14,16,21,0.6)',
                    color: '#c7cbd1',
                  }}
                >
                  {t}
                </span>
              ))}
            </div>
          </Reveal>

          <Reveal delay={240}>
            <div
              style={{
                display: 'flex',
                gap: 12,
                marginTop: 32,
                flexWrap: 'wrap',
              }}
            >
              <a
                href="https://mail.google.com/mail/?view=cm&to=kodunurirahul581@gmail.com"
                target="_blank"
                rel="noopener noreferrer"
                data-cursor="link"
                data-cursor-label="Email"
                style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 13,
                  padding: '10px 16px',
                  border: '1px solid #e9a23b',
                  color: '#e9a23b',
                  borderRadius: 6,
                }}
              >
                Get in touch
              </a>
              <a
                href="https://github.com/rahul-kodunuri"
                target="_blank"
                rel="noopener noreferrer"
                data-cursor="link"
                data-cursor-label="Open"
                style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 13,
                  padding: '10px 16px',
                  border: '1px solid #2a2d34',
                  color: '#9aa0aa',
                  borderRadius: 6,
                }}
              >
                GitHub
              </a>
              <a
                href="https://www.linkedin.com/in/rahul-kodunuri-081a44340/"
                target="_blank"
                rel="noopener noreferrer"
                data-cursor="link"
                data-cursor-label="Open"
                style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 13,
                  padding: '10px 16px',
                  border: '1px solid #2a2d34',
                  color: '#9aa0aa',
                  borderRadius: 6,
                }}
              >
                LinkedIn
              </a>
            </div>
          </Reveal>
        </header>

        {/* HOW I THINK */}
        <section style={{ padding: '90px 0', textAlign: 'left' }}>
          <Reveal>
            <div
              className="mono-font"
              style={{
                fontSize: 12,
                color: '#e9a23b',
                letterSpacing: '0.1em',
                marginBottom: 20,
                textTransform: 'uppercase',
              }}
            >
              How I think
            </div>
          </Reveal>
          <Reveal delay={60}>
            <p
              style={{
                fontSize: 20,
                lineHeight: 1.7,
                color: '#c7cbd1',
                maxWidth: 680,
                marginBottom: 44,
              }}
            >
              Six months building a live AI product taught me more about
              judgment than syntax. I've traced native crashes to root cause
              instead of patching symptoms, pushed back on backend contracts
              that didn't scaffold cleanly on the frontend, and made real
              technical calls from specs that were half-finished. I write
              components that are reusable and presentation-only, because state
              that lives in one place is state you can actually trust.
            </p>
          </Reveal>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              gap: 20,
            }}
          >
            {PRINCIPLES.map((p, i) => (
              <Reveal key={p.label} delay={i * 70}>
                <div style={{ borderTop: '1px solid #2a2d34', paddingTop: 16 }}>
                  <div
                    className="mono-font"
                    style={{ fontSize: 11, color: '#565b64', marginBottom: 10 }}
                  >
                    {p.label}
                  </div>
                  <div
                    style={{ fontSize: 15, color: '#dfe1e6', lineHeight: 1.5 }}
                  >
                    {p.text}
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* SELECTED WORK */}
        <section style={{ padding: '40px 0 90px', textAlign: 'left' }}>
          <Reveal>
            <div
              className="mono-font"
              style={{
                fontSize: 12,
                color: '#e9a23b',
                letterSpacing: '0.1em',
                marginBottom: 32,
                textTransform: 'uppercase',
              }}
            >
              Selected Work
            </div>
          </Reveal>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {WORK.map((w, i) => {
              const open = activeCase === w.id;
              return (
                <Reveal key={w.id} delay={i * 50}>
                  <Magnetic
                    strength={8}
                    className="glow-card"
                    onClick={() => setActiveCase(open ? null : w.id)}
                    onKeyDown={handleKeyToggle(w.id)}
                    role="button"
                    tabIndex={0}
                    aria-expanded={open}
                    data-cursor="view"
                    data-cursor-label={open ? 'Close' : 'View'}
                    style={{
                      border: '1px solid #1e2027',
                      borderRadius: 12,
                      padding: '24px 26px',
                      background: '#0e1015',
                      cursor: 'pointer',
                      outline: 'none',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        gap: 20,
                      }}
                    >
                      <div>
                        <div
                          className="mono-font"
                          style={{
                            fontSize: 11,
                            color: '#e9a23b',
                            marginBottom: 6,
                            letterSpacing: '0.06em',
                          }}
                        >
                          {w.tag}
                        </div>
                        <h3
                          className="heading-font"
                          style={{ fontSize: 21, fontWeight: 700, margin: 0 }}
                        >
                          {w.title}
                        </h3>
                        <p
                          style={{
                            fontSize: 14.5,
                            color: '#8f95a0',
                            marginTop: 6,
                          }}
                        >
                          {w.summary}
                        </p>
                      </div>
                      <ArrowUpRight
                        size={20}
                        color="#565b64"
                        style={{
                          transform: open ? 'rotate(45deg)' : 'rotate(0deg)',
                          transition: 'transform 0.3s ease',
                          flexShrink: 0,
                          marginTop: 4,
                        }}
                      />
                    </div>

                    <div
                      style={{
                        maxHeight: open ? 400 : 0,
                        opacity: open ? 1 : 0,
                        overflow: 'hidden',
                        transition:
                          'max-height 0.4s ease, opacity 0.3s ease, margin-top 0.4s ease',
                        marginTop: open ? 20 : 0,
                        display: 'grid',
                        gridTemplateColumns: '1fr 1fr',
                        gap: 20,
                      }}
                    >
                      <div>
                        <div
                          className="mono-font"
                          style={{
                            fontSize: 10,
                            color: '#565b64',
                            textTransform: 'uppercase',
                            marginBottom: 6,
                          }}
                        >
                          Problem
                        </div>
                        <p
                          style={{
                            fontSize: 14,
                            color: '#b2b7c0',
                            lineHeight: 1.6,
                          }}
                        >
                          {w.problem}
                        </p>
                      </div>
                      <div>
                        <div
                          className="mono-font"
                          style={{
                            fontSize: 10,
                            color: '#565b64',
                            textTransform: 'uppercase',
                            marginBottom: 6,
                          }}
                        >
                          Approach
                        </div>
                        <p
                          style={{
                            fontSize: 14,
                            color: '#b2b7c0',
                            lineHeight: 1.6,
                          }}
                        >
                          {w.approach}
                        </p>
                      </div>
                      <div
                        style={{
                          gridColumn: '1 / -1',
                          borderLeft: '2px solid #e9a23b',
                          paddingLeft: 14,
                        }}
                      >
                        <div
                          className="mono-font"
                          style={{
                            fontSize: 10,
                            color: '#e9a23b',
                            textTransform: 'uppercase',
                            marginBottom: 6,
                          }}
                        >
                          Outcome
                        </div>
                        <p
                          style={{
                            fontSize: 14,
                            color: '#dfe1e6',
                            lineHeight: 1.6,
                          }}
                        >
                          {w.outcome}
                        </p>
                      </div>
                    </div>
                  </Magnetic>
                </Reveal>
              );
            })}
          </div>
        </section>

        {/* PERSONAL PROJECT */}
        <section style={{ padding: '20px 0 90px', textAlign: 'left' }}>
          <Reveal>
            <div
              className="mono-font"
              style={{
                fontSize: 12,
                color: '#e9a23b',
                letterSpacing: '0.1em',
                marginBottom: 20,
                textTransform: 'uppercase',
              }}
            >
              Outside of work
            </div>
          </Reveal>
          <Reveal delay={60}>
            <Magnetic
              strength={6}
              className="glow-card"
              data-cursor="view"
              data-cursor-label="Open"
              onClick={() =>
                window.open(
                  'https://github.com/rahul-kodunuri/SkillToCarreer',
                  '_blank',
                )
              }
              style={{
                border: '1px solid #1e2027',
                borderRadius: 12,
                padding: 30,
                background: '#0e1015',
                cursor: 'pointer',
              }}
            >
              <h3
                className="heading-font"
                style={{ fontSize: 24, fontWeight: 700, margin: 0 }}
              >
                Skill2Career.Ai
              </h3>
              <p
                style={{
                  fontSize: 15,
                  color: '#9aa0aa',
                  marginTop: 12,
                  lineHeight: 1.6,
                  maxWidth: 560,
                }}
              >
                Nobody assigned me this one. An AI-powered career platform —
                mock interviews, resume builder, job matching — with Firebase
                Auth and Firestore underneath, and Groq plus RapidAPI driving
                the interview feedback and job matching. Built because I wanted
                to, not because a sprint required it.
              </p>
              <div
                style={{
                  marginTop: 18,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 13,
                  color: '#e9a23b',
                }}
              >
                View repository <ArrowUpRight size={14} />
              </div>
            </Magnetic>
          </Reveal>
        </section>

        {/* STACK */}
        <section style={{ padding: '20px 0 90px' }}>
          <Reveal>
            <div
              className="mono-font"
              style={{
                fontSize: 12,
                color: '#e9a23b',
                letterSpacing: '0.1em',
                marginBottom: 28,
                textTransform: 'uppercase',
              }}
            >
              Stack
            </div>
          </Reveal>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            {STACK.map((s, i) => (
              <Reveal key={s.group} delay={i * 40}>
                <div
                  style={{
                    display: 'flex',
                    gap: 20,
                    flexWrap: 'wrap',
                    alignItems: 'baseline',
                  }}
                >
                  <div
                    className="mono-font"
                    style={{
                      fontSize: 12,
                      color: '#565b64',
                      minWidth: 130,
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                    }}
                  >
                    {s.group}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {s.items.map((item) => (
                      <span
                        key={item}
                        style={{
                          fontFamily: "'JetBrains Mono', monospace",
                          fontSize: 13,
                          padding: '6px 12px',
                          borderRadius: 20,
                          border: '1px solid #2a2d34',
                          color: '#c7cbd1',
                        }}
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* EDUCATION - minimal */}
        <Reveal>
          <section
            style={{ padding: '0 0 60px', borderTop: '1px solid #1c1e24' }}
          >
            <div
              className="mono-font"
              style={{
                fontSize: 11,
                color: '#565b64',
                margin: '24px 0 14px',
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
              }}
            >
              Education
            </div>
            <div style={{ fontSize: 13.5, color: '#8f95a0', lineHeight: 1.8 }}>
              B.Tech Computer Engineering, Bhagwan Mahavir College of
              Engineering and Technology, Surat — 2023–2025, CGPA 8.12/10
              <br />
              Diploma in Computer Engineering, Bhagwan Mahavir Polytechnic,
              Surat — 2020–2023, CGPA 8.06/10
            </div>
          </section>
        </Reveal>

        {/* FOOTER */}
        <footer
          style={{ padding: '50px 0 60px', borderTop: '1px solid #1c1e24' }}
        >
          <Reveal>
            <h2
              className="heading-font"
              style={{
                fontSize: 'clamp(26px, 4vw, 38px)',
                fontWeight: 700,
                margin: 0,
              }}
            >
              Let's build something worth debugging.
            </h2>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 24,
                marginTop: 26,
              }}
            >
              <a
                href="https://mail.google.com/mail/?view=cm&to=kodunurirahul581@gmail.com"
                target="_blank"
                rel="noopener noreferrer"
                data-cursor="link"
                data-cursor-label="Email"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 13.5,
                  color: '#9aa0aa',
                }}
              >
                <Mail size={14} /> kodunurirahul581@gmail.com
              </a>
              <a
                href="tel:9725688890"
                data-cursor="link"
                data-cursor-label="Call"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 13.5,
                  color: '#9aa0aa',
                }}
              >
                <Phone size={14} /> +91 97256 88890
              </a>
              <a
                href="https://github.com/rahul-kodunuri"
                target="_blank"
                rel="noopener noreferrer"
                data-cursor="link"
                data-cursor-label="Open"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 13.5,
                  color: '#9aa0aa',
                }}
              >
                <ExternalLink size={14} /> github.com/rahul-kodunuri
              </a>
              <a
                href="https://www.linkedin.com/in/rahul-kodunuri-081a44340/"
                target="_blank"
                rel="noopener noreferrer"
                data-cursor="link"
                data-cursor-label="Open"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 13.5,
                  color: '#9aa0aa',
                }}
              >
                <ExternalLink size={14} /> linkedin.com/in/rahul-kodunuri
              </a>
            </div>
            <div
              className="mono-font"
              style={{ fontSize: 11, color: '#3d4148', marginTop: 40 }}
            >
              Rahul Kodunuri © 2026 — Surat, Gujarat
            </div>
          </Reveal>
        </footer>
      </div>
    </div>
  );
}
