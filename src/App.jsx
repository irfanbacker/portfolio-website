import { useCallback, useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";
import KineticTitle from "./KineticTitle.jsx";
import ThemeToggle from "./ThemeToggle.jsx";
import portrait from "./assets/portrait.jpg";

const projects = [
  {
    year: "2025",
    title: "Ledgerline",
    role: "Lead engineer",
    desc: "Invoicing and cash-flow tracking for small exporters. Multi-currency ledger, PDF pipeline, and a reconciliation view that cut monthly close from days to hours.",
    stack: ["TypeScript", "PostgreSQL", "Node.js", "React"],
  },
  {
    year: "2024",
    title: "Harbour",
    role: "Full-stack",
    desc: "Booking platform for backwater houseboat operators along the Kerala coast. Offline-first search so captains can confirm trips with patchy signal.",
    stack: ["SvelteKit", "Supabase", "IndexedDB"],
  },
  {
    year: "2023",
    title: "Monsoon Watch",
    role: "Side project",
    desc: "Open-source dashboard aggregating IMD rainfall telemetry for district-level flood alerts. 40k sensor readings a minute on modest hardware.",
    stack: ["Go", "TimescaleDB", "WebSockets"],
  },
];

const SCENES = [
  { id: "index", label: "Index" },
  { id: "work", label: "Work" },
  { id: "about", label: "About" },
  { id: "contact", label: "Contact" },
];

const ease = [0.76, 0, 0.24, 1];

const group = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.25 } },
};

const item = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] } },
};

function Portrait({ reduced }) {
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 50, damping: 18 });
  const sy = useSpring(py, { stiffness: 50, damping: 18 });

  useEffect(() => {
    if (reduced) return;
    const onMove = (e) => {
      px.set((e.clientX / window.innerWidth - 0.5) * -14);
      py.set((e.clientY / window.innerHeight - 0.5) * -8);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [reduced, px, py]);

  return (
    <div className="portrait-wrap">
      <motion.div
        className="portrait-shift"
        style={reduced ? undefined : { x: sx, y: sy }}
      >
        <motion.img
          className="portrait"
          src={portrait}
          alt="Portrait of Irfan Backer"
          initial={reduced ? false : { opacity: 0, scale: 1.05 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.2, ease, delay: 0.5 }}
        />
      </motion.div>
      <motion.span
        className="portrait-fade"
        aria-hidden="true"
        style={reduced ? undefined : { x: sx, y: sy }}
      />
    </div>
  );
}

function Scene({ dir, reduced, children }) {
  return (
    <motion.section
      className="scene"
      custom={dir}
      initial="enter"
      animate="center"
      exit="exit"
      variants={{
        enter: (d) =>
          reduced
            ? { opacity: 0 }
            : {
                clipPath: d > 0 ? "inset(100% 0 0 0)" : "inset(0 0 100% 0)",
                opacity: 1,
              },
        center: {
          clipPath: "inset(0% 0 0 0)",
          opacity: 1,
          transition: { duration: reduced ? 0 : 0.55, ease },
        },
        exit: (d) =>
          reduced
            ? { opacity: 0 }
            : {
                clipPath: d > 0 ? "inset(0 0 100% 0)" : "inset(100% 0 0 0)",
                opacity: 1,
                transition: { duration: reduced ? 0 : 0.42, ease },
              },
      }}
    >
      <motion.div
        className="scene-inner"
        variants={group}
        initial={reduced ? false : "hidden"}
        animate="show"
      >
        {children}
      </motion.div>
    </motion.section>
  );
}

export default function App() {
  const reduced = useReducedMotion();
  const [[current, dir], setState] = useState(() => {
    const h = window.location.hash.slice(1);
    const i = SCENES.findIndex((s) => s.id === h);
    return [i >= 0 ? i : 0, 0];
  });
  const lock = useRef(false);
  const accum = useRef(0);
  const accumTimer = useRef(0);
  const touchY = useRef(null);

  useEffect(() => {
    history.replaceState(null, "", `#${SCENES[current].id}`);
  }, [current]);

  const go = useCallback(
    (next) => {
      setState(([c]) => {
        const n = Math.max(0, Math.min(SCENES.length - 1, next));
        if (n === c || lock.current) return [c, 0];
        lock.current = true;
        setTimeout(() => (lock.current = false), reduced ? 60 : 1050);
        return [n, n > c ? 1 : -1];
      });
    },
    [reduced]
  );

  useEffect(() => {
    const onWheel = (e) => {
      if (lock.current) return;
      const scene = e.target.closest?.(".scene");
      if (scene && scene.scrollHeight > scene.clientHeight + 4) {
        const atTop = scene.scrollTop <= 0;
        const atBottom =
          scene.scrollTop + scene.clientHeight >= scene.scrollHeight - 4;
        if ((e.deltaY > 0 && !atBottom) || (e.deltaY < 0 && !atTop)) return;
      }
      accum.current += e.deltaY;
      clearTimeout(accumTimer.current);
      accumTimer.current = setTimeout(() => (accum.current = 0), 250);
      if (Math.abs(accum.current) > 90) {
        go(current + (accum.current > 0 ? 1 : -1));
        accum.current = 0;
      }
    };
    const onKey = (e) => {
      if (["ArrowDown", "PageDown", " "].includes(e.key)) {
        e.preventDefault();
        go(current + 1);
      } else if (["ArrowUp", "PageUp"].includes(e.key)) {
        e.preventDefault();
        go(current - 1);
      } else if (e.key === "Home") go(0);
      else if (e.key === "End") go(SCENES.length - 1);
    };
    const onTouchStart = (e) => {
      touchY.current = e.touches[0].clientY;
    };
    const onTouchEnd = (e) => {
      if (touchY.current == null) return;
      const dy = touchY.current - e.changedTouches[0].clientY;
      if (Math.abs(dy) > 60) go(current + (dy > 0 ? 1 : -1));
      touchY.current = null;
    };
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("keydown", onKey);
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onTouchEnd);
    };
  }, [current, go]);

  return (
    <div className="stage">
      <header className="bar bar-top">
        <a
          className="wordmark"
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            go(0);
          }}
        >
          Irfan Backer
        </a>
        <ThemeToggle />
      </header>

      <main className="viewport" id="top">
        <AnimatePresence mode="wait" custom={dir} initial={false}>
          {current === 0 && (
            <Scene key="index" dir={dir} reduced={reduced}>
              <div className="hero-center">
                <Portrait reduced={reduced} />
                <KineticTitle />
                <motion.div className="hero-meta" variants={item}>
                  <span>Full-stack developer</span>
                  <span className="hero-meta-dot" aria-hidden="true" />
                  <span>Kochi · UTC+5:30</span>
                  <span className="hero-meta-dot" aria-hidden="true" />
                  <span className="accent">Open to work</span>
                </motion.div>
              </div>
              <motion.p className="hero-hint" variants={item}>
                Move your cursor through the letters — scroll or press ↓ to
                continue
              </motion.p>
            </Scene>
          )}

          {current === 1 && (
            <Scene key="work" dir={dir} reduced={reduced}>
              <motion.p className="scene-label" variants={item}>
                Selected work <span className="accent">/ 3</span>
              </motion.p>
              <ul className="work-list">
                {projects.map((p, i) => (
                  <motion.li
                    key={p.title}
                    className="work-row"
                    variants={item}
                    style={{ listStyle: "none" }}
                  >
                    <span className="work-idx accent">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="work-main">
                      <span className="work-title">{p.title}</span>
                      <span className="work-more">
                        <span className="work-more-inner">
                          <span className="work-desc">{p.desc}</span>
                          <span className="work-stack">
                            {p.stack.join(" · ")}
                          </span>
                        </span>
                      </span>
                    </span>
                    <span className="work-meta">
                      <span>{p.year}</span>
                      <span>{p.role}</span>
                    </span>
                  </motion.li>
                ))}
              </ul>
            </Scene>
          )}

          {current === 2 && (
            <Scene key="about" dir={dir} reduced={reduced}>
              <motion.p className="scene-label" variants={item}>
                About
              </motion.p>
              <div className="about-grid">
                <motion.p className="about-lede" variants={item}>
                  Seven years writing software for teams that ship. I care
                  about the <em>unglamorous middle</em> of the stack — data
                  models, migrations, the queue nobody wants to own — because
                  that is where products quietly succeed or fail.
                </motion.p>
                <motion.dl className="facts" variants={item}>
                  <dt>Now</dt>
                  <dd>Senior engineer, contracting independently</dd>
                  <dt>Strongest in</dt>
                  <dd>TypeScript, Go, Postgres, and the space between them</dd>
                  <dt>Off screen</dt>
                  <dd>Rainy-day cycling, filter coffee, amateur cartography</dd>
                </motion.dl>
              </div>
            </Scene>
          )}

          {current === 3 && (
            <Scene key="contact" dir={dir} reduced={reduced}>
              <motion.p className="scene-label" variants={item}>
                Next step
              </motion.p>
              <div className="contact-center">
                <motion.a
                  className="contact-mail"
                  href="mailto:hello@irfanbacker.dev"
                  variants={item}
                >
                  hello@
                  <br />
                  irfanbacker.dev
                </motion.a>
                <motion.p className="contact-note" variants={item}>
                  Tell me what you&rsquo;re building and where it hurts. I
                  reply within two working days.
                </motion.p>
                <motion.div className="contact-links" variants={item}>
                  <a href="https://github.com/irfanbacker" rel="me">
                    GitHub
                  </a>
                  <a href="https://www.linkedin.com/in/irfanbacker" rel="me">
                    LinkedIn
                  </a>
                </motion.div>
              </div>
            </Scene>
          )}
        </AnimatePresence>
      </main>

      <footer className="bar bar-bottom">
        <nav className="chapters" aria-label="Scenes">
          {SCENES.map((s, i) => (
            <button
              key={s.id}
              className={i === current ? "chapter active" : "chapter"}
              aria-current={i === current ? "true" : undefined}
              onClick={() => go(i)}
            >
              {s.label}
            </button>
          ))}
        </nav>
        <div className="ticks" aria-hidden="true">
          {SCENES.map((s, i) => (
            <span key={s.id} className={i <= current ? "tick done" : "tick"} />
          ))}
        </div>
      </footer>
    </div>
  );
}
