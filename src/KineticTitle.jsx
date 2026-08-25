import { useEffect, useRef } from "react";
import { useReducedMotion } from "motion/react";

const LINES = ["Irfan", "Backer"];
const BASE_W = 360;
const MAX_W = 900;
const RADIUS = 280;

export default function KineticTitle() {
  const hostRef = useRef(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced) return;
    const host = hostRef.current;
    const letters = Array.from(host.querySelectorAll(".kl")).map((el) => ({
      el,
      w: BASE_W,
      soft: 0,
      k: 0,
    }));
    const s = { x: -9999, y: -9999, raf: 0 };

    const onMove = (e) => {
      s.x = e.clientX;
      s.y = e.clientY;
    };
    const onLeave = () => {
      s.x = -9999;
      s.y = -9999;
    };

    const tick = () => {
      for (const L of letters) {
        const r = L.el.getBoundingClientRect();
        const d = Math.hypot(
          s.x - (r.left + r.width / 2),
          s.y - (r.top + r.height / 2)
        );
        const t = Math.max(0, 1 - d / RADIUS);
        const ease = t * t * (3 - 2 * t);
        L.w += (BASE_W + ease * (MAX_W - BASE_W) - L.w) * 0.13;
        L.soft += (ease * 70 - L.soft) * 0.13;
        L.k += (ease - L.k) * 0.13;
        L.el.style.fontVariationSettings = `'opsz' 144, 'wght' ${L.w.toFixed(0)}, 'SOFT' ${L.soft.toFixed(0)}, 'WONK' ${
          L.k > 0.5 ? 1 : 0
        }`;
      }
      s.raf = requestAnimationFrame(tick);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerleave", onLeave);
    s.raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(s.raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerleave", onLeave);
    };
  }, [reduced]);

  return (
    <h1 className="kinetic" ref={hostRef} aria-label="Irfan Backer">
      {LINES.map((line) => (
        <span className="kinetic-line" key={line} aria-hidden="true">
          {line.split("").map((ch, i) => (
            <span className="kl" key={i}>
              {ch}
            </span>
          ))}
        </span>
      ))}
    </h1>
  );
}
