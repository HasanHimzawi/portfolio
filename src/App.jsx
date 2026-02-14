import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import * as THREE from "three";

const C = {
  bg: "#050510", bg2: "#0a0a1a", accent: "#7B61FF", accent2: "#00E5A0", accent3: "#FF6B6B",
  accent4: "#61AFFF", accent5: "#FFD93D", card: "rgba(255,255,255,0.02)", border: "rgba(255,255,255,0.05)",
  glow: "rgba(123,97,255,0.15)", text: "#E8E8F0", muted: "#6B6B80",
};
const GRAD = `linear-gradient(135deg,${C.accent},${C.accent2})`;

function useInView(t = 0.1) {
  const r = useRef(null);
  const [v, setV] = useState(false);
  useEffect(() => {
    const el = r.current; if (!el) return;
    const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setV(true); o.unobserve(el); } }, { threshold: t });
    o.observe(el); return () => o.disconnect();
  }, [t]);
  return [r, v];
}

function useScroll() {
  const [s, setS] = useState(0);
  useEffect(() => {
    const h = () => setS(window.scrollY / (document.documentElement.scrollHeight - window.innerHeight));
    window.addEventListener("scroll", h, { passive: true }); return () => window.removeEventListener("scroll", h);
  }, []);
  return s;
}

function useWidth() {
  const [w, setW] = useState(typeof window !== "undefined" ? window.innerWidth : 1200);
  useEffect(() => {
    const h = () => setW(window.innerWidth);
    window.addEventListener("resize", h); return () => window.removeEventListener("resize", h);
  }, []);
  return w;
}

function useIsTouch() {
  const [t, setT] = useState(false);
  useEffect(() => {
    setT("ontouchstart" in window || navigator.maxTouchPoints > 0);
  }, []);
  return t;
}

/* ═══ THREE.JS HERO SCENE ═══ */
function ThreeScene({ isMob }) {
  const mountRef = useRef(null);
  const mouseRef = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const el = mountRef.current; if (!el) return;
    const w = el.clientWidth, h = el.clientHeight;
    const scene = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(60, w / h, 0.1, 1000);
    cam.position.z = isMob ? 35 : 30;
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: !isMob });
    renderer.setSize(w, h); renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMob ? 1.5 : 2));
    el.appendChild(renderer.domElement);
    scene.add(new THREE.AmbientLight(0x7B61FF, 0.3));
    const pt1 = new THREE.PointLight(0x7B61FF, 2, 100); pt1.position.set(10, 10, 10); scene.add(pt1);
    const pt2 = new THREE.PointLight(0x00E5A0, 1.5, 100); pt2.position.set(-10, -10, 5); scene.add(pt2);
    const pt3 = new THREE.PointLight(0xFF6B6B, 1, 80); pt3.position.set(0, 15, -10); scene.add(pt3);
    const mat = (color) => new THREE.MeshPhongMaterial({ color, wireframe: true, transparent: true, opacity: 0.22, shininess: 100, emissive: new THREE.Color(color), emissiveIntensity: 0.1 });
    const meshes = [];
    const count = isMob ? 5 : 8;
    const geos = [
      new THREE.IcosahedronGeometry(3, 1), new THREE.OctahedronGeometry(2.5, 0),
      new THREE.TorusKnotGeometry(2, 0.6, 80, 12, 2, 3), new THREE.TorusGeometry(2.5, 0.4, 16, 40),
      new THREE.IcosahedronGeometry(2, 0), new THREE.DodecahedronGeometry(2.2, 0),
      new THREE.TetrahedronGeometry(2.8, 0), new THREE.SphereGeometry(2, 8, 6),
    ];
    const cols = [0x7B61FF, 0x00E5A0, 0xFF6B6B, 0x61AFFF, 0xFFD93D, 0xFF61DC, 0x61FFD4, 0xB561FF];
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geos[i], mat(cols[i]));
      const a = (i / count) * Math.PI * 2, rad = 8 + Math.random() * 12;
      m.position.set(Math.cos(a) * rad, (Math.random() - 0.5) * 16, Math.sin(a) * rad - 5);
      m.userData = { rx: (Math.random() - 0.5) * 0.008, ry: (Math.random() - 0.5) * 0.008, rz: (Math.random() - 0.5) * 0.005, phase: Math.random() * Math.PI * 2, origY: m.position.y, speed: 0.3 + Math.random() * 0.5 };
      scene.add(m); meshes.push(m);
    }
    const pGeo = new THREE.BufferGeometry(); const pCount = isMob ? 200 : 600; const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount * 3; i++) pPos[i] = (Math.random() - 0.5) * 100;
    pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
    scene.add(new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0x7B61FF, size: 0.06, transparent: true, opacity: 0.5 })));
    let raf, time = 0;
    const animate = () => {
      time += 0.01;
      meshes.forEach(m => { m.rotation.x += m.userData.rx; m.rotation.y += m.userData.ry; m.rotation.z += m.userData.rz; m.position.y = m.userData.origY + Math.sin(time * m.userData.speed + m.userData.phase) * 1.5; });
      if (!isMob) {
        cam.position.x += (mouseRef.current.x * 4 - cam.position.x) * 0.02;
        cam.position.y += (-mouseRef.current.y * 3 - cam.position.y) * 0.02;
      }
      cam.lookAt(0, 0, 0); renderer.render(scene, cam); raf = requestAnimationFrame(animate);
    };
    animate();
    const onMouse = (e) => { mouseRef.current = { x: (e.clientX / window.innerWidth) * 2 - 1, y: (e.clientY / window.innerHeight) * 2 - 1 }; };
    if (!isMob) window.addEventListener("mousemove", onMouse);
    const onResize = () => { const nw = el.clientWidth, nh = el.clientHeight; cam.aspect = nw / nh; cam.updateProjectionMatrix(); renderer.setSize(nw, nh); };
    window.addEventListener("resize", onResize);
    return () => { cancelAnimationFrame(raf); if (!isMob) window.removeEventListener("mousemove", onMouse); window.removeEventListener("resize", onResize); renderer.dispose(); if (el.contains(renderer.domElement)) el.removeChild(renderer.domElement); };
  }, [isMob]);
  return <div ref={mountRef} style={{ position: "absolute", inset: 0, zIndex: 0 }} />;
}

/* ═══ CUSTOM CURSOR (desktop only) ═══ */
function Cursor() {
  const dot = useRef(null), ring = useRef(null);
  const pos = useRef({ x: 0, y: 0 }), target = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const move = (e) => { target.current = { x: e.clientX, y: e.clientY }; };
    window.addEventListener("mousemove", move);
    let raf;
    const loop = () => {
      pos.current.x += (target.current.x - pos.current.x) * 0.15;
      pos.current.y += (target.current.y - pos.current.y) * 0.15;
      if (dot.current) dot.current.style.transform = `translate(${target.current.x - 4}px,${target.current.y - 4}px)`;
      if (ring.current) ring.current.style.transform = `translate(${pos.current.x - 20}px,${pos.current.y - 20}px)`;
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => { cancelAnimationFrame(raf); window.removeEventListener("mousemove", move); };
  }, []);
  const s = { position: "fixed", borderRadius: "50%", pointerEvents: "none", zIndex: 9999 };
  return <>
    <div ref={dot} style={{ ...s, width: 8, height: 8, background: C.accent }} />
    <div ref={ring} style={{ ...s, width: 40, height: 40, border: `1.5px solid ${C.accent}66` }} />
  </>;
}

function ScrollProgress() {
  const s = useScroll();
  return <div style={{ position: "fixed", top: 0, left: 0, height: 3, width: `${s * 100}%`, background: GRAD, zIndex: 9998, boxShadow: `0 0 20px ${C.accent}` }} />;
}

function Grain() {
  return <div style={{ position: "fixed", inset: 0, zIndex: 9990, pointerEvents: "none", opacity: 0.03, backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")` }} />;
}

function GridBg({ opacity = 0.03 }) {
  return <div style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none", zIndex: 0 }}>
    <div style={{ position: "absolute", inset: -1, opacity, backgroundImage: `linear-gradient(${C.accent}15 1px, transparent 1px), linear-gradient(90deg, ${C.accent}15 1px, transparent 1px)`, backgroundSize: "60px 60px", maskImage: "radial-gradient(ellipse 80% 60% at 50% 50%, black 30%, transparent 70%)" }} />
  </div>;
}

function FloatingOrbs({ count = 6 }) {
  const orbs = useMemo(() => Array.from({ length: count }, (_, i) => ({
    x: Math.random() * 100, y: Math.random() * 100,
    size: 150 + Math.random() * 350,
    color: [C.accent, C.accent2, C.accent3, C.accent4][i % 4],
    dur: 15 + Math.random() * 20, delay: -Math.random() * 20
  })), [count]);
  return <div style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none", zIndex: 0 }}>
    {orbs.map((o, i) => <div key={i} style={{ position: "absolute", left: `${o.x}%`, top: `${o.y}%`, width: o.size, height: o.size, borderRadius: "50%", background: `radial-gradient(circle, ${o.color}12, transparent 70%)`, filter: "blur(40px)", animation: `floatOrb${i % 3} ${o.dur}s ease-in-out infinite`, animationDelay: `${o.delay}s` }} />)}
  </div>;
}

function GlowLine({ color = C.accent, vertical = false, style }) {
  return <div style={{ background: vertical ? `linear-gradient(180deg, transparent, ${color}40, ${color}, ${color}40, transparent)` : `linear-gradient(90deg, transparent, ${color}40, ${color}, ${color}40, transparent)`, ...(vertical ? { width: 1, height: "100%" } : { height: 1, width: "100%" }), ...style }} />;
}

function ScrambleText({ text, delay = 0 }) {
  const [display, setDisplay] = useState("");
  const [ref, vis] = useInView();
  const chars = "!<>-_\\/[]{}—=+*^?#ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
  useEffect(() => {
    if (!vis) return;
    let frame = 0; const total = text.length * 3;
    const timeout = setTimeout(() => {
      const iv = setInterval(() => {
        frame++; const p = frame / total, rev = Math.floor(p * text.length); let s = "";
        for (let i = 0; i < text.length; i++) { if (i < rev) s += text[i]; else if (i < rev + 3) s += chars[Math.floor(Math.random() * chars.length)]; else s += " "; }
        setDisplay(s); if (frame >= total) { setDisplay(text); clearInterval(iv); }
      }, 30);
    }, delay);
    return () => clearTimeout(timeout);
  }, [vis, text, delay]);
  return <span ref={ref} style={{ fontFamily: "monospace, sans-serif" }}>{display || "\u00A0"}</span>;
}

function TypedRoles() {
  const roles = ["AI Software Engineer", "Full-Stack Developer", "Scrum Leader", "Desktop App Developer", "Problem Solver"];
  const [idx, setIdx] = useState(0); const [txt, setTxt] = useState(""); const [del, setDel] = useState(false);
  useEffect(() => {
    const role = roles[idx], speed = del ? 30 : 60;
    if (!del && txt === role) { const t = setTimeout(() => setDel(true), 2000); return () => clearTimeout(t); }
    if (del && txt === "") { setDel(false); setIdx((idx + 1) % roles.length); return; }
    const t = setTimeout(() => setTxt(del ? role.slice(0, txt.length - 1) : role.slice(0, txt.length + 1)), speed);
    return () => clearTimeout(t);
  }, [txt, del, idx]);
  return <span>{txt}<span style={{ display: "inline-block", width: 3, height: "1em", background: C.accent, marginLeft: 2, animation: "blink 1s step-end infinite", verticalAlign: "text-bottom" }} /></span>;
}

function MagButton({ children, href, filled, onClick }) {
  const ref = useRef(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 }); const [hover, setHover] = useState(false);
  const handleMove = (e) => { const r = ref.current.getBoundingClientRect(); setOffset({ x: (e.clientX - r.left - r.width / 2) * 0.25, y: (e.clientY - r.top - r.height / 2) * 0.25 }); };
  const reset = () => { setOffset({ x: 0, y: 0 }); setHover(false); };
  const Tag = href ? "a" : "button";
  return <Tag ref={ref} href={href} onClick={onClick} onMouseMove={handleMove} onMouseEnter={() => setHover(true)} onMouseLeave={reset} style={{
    display: "inline-flex", alignItems: "center", gap: 8, padding: "14px 32px", borderRadius: 60, fontSize: 14, fontWeight: 600,
    textDecoration: "none", transform: `translate(${offset.x}px,${offset.y}px)`, transition: "transform 0.3s cubic-bezier(.23,1,.32,1), box-shadow 0.4s",
    cursor: "pointer", position: "relative", overflow: "hidden", border: "none",
    ...(filled ? { background: GRAD, color: "#fff", boxShadow: hover ? `0 10px 40px ${C.accent}60` : `0 4px 20px ${C.accent}30` }
      : { background: "transparent", color: "#fff", boxShadow: `inset 0 0 0 1.5px ${hover ? C.accent : "rgba(255,255,255,0.15)"}` })
  }}>{children}</Tag>;
}

function TiltCard({ children, style, noTilt }) {
  const ref = useRef(null);
  const [transform, setTransform] = useState("perspective(800px) rotateX(0) rotateY(0)");
  const [glare, setGlare] = useState({ x: 50, y: 50, o: 0 });
  const handleMove = (e) => {
    if (noTilt) return;
    const r = ref.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    setTransform(`perspective(800px) rotateX(${(y - 0.5) * -10}deg) rotateY(${(x - 0.5) * 10}deg) scale3d(1.02,1.02,1.02)`);
    setGlare({ x: x * 100, y: y * 100, o: 0.12 });
  };
  const reset = () => { setTransform("perspective(800px) rotateX(0) rotateY(0) scale3d(1,1,1)"); setGlare({ ...glare, o: 0 }); };
  return <div ref={ref} onMouseMove={handleMove} onMouseLeave={reset} style={{ transform: noTilt ? undefined : transform, transition: "transform 0.4s cubic-bezier(.23,1,.32,1)", willChange: noTilt ? undefined : "transform", position: "relative", borderRadius: 20, overflow: "hidden", ...style }}>
    {!noTilt && <div style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 2, background: `radial-gradient(circle at ${glare.x}% ${glare.y}%, rgba(255,255,255,${glare.o}), transparent 60%)`, transition: "opacity 0.3s" }} />}
    {children}
  </div>;
}

function FadeSection({ children, id, style, delay = 0 }) {
  const [ref, vis] = useInView(0.04);
  return <section id={id} ref={ref} style={{ opacity: vis ? 1 : 0, transform: vis ? "translateY(0)" : "translateY(60px)", transition: `all 1s cubic-bezier(.22,1,.36,1) ${delay}ms`, position: "relative", zIndex: 1, ...style }}>{children}</section>;
}

function Stagger({ children, gap = 80 }) {
  return children.map((child, i) => {
    const [ref, vis] = useInView(0.04);
    return <div key={i} ref={ref} style={{ opacity: vis ? 1 : 0, transform: vis ? "translateY(0) scale(1)" : "translateY(40px) scale(0.96)", transition: `all 0.7s cubic-bezier(.22,1,.36,1) ${i * gap}ms` }}>{child}</div>;
  });
}

function Marquee({ items }) {
  const doubled = [...items, ...items];
  return <div style={{ overflow: "hidden", padding: "16px 0", maskImage: "linear-gradient(90deg,transparent,black 10%,black 90%,transparent)" }}>
    <div style={{ display: "flex", gap: 20, animation: "marquee 35s linear infinite", width: "max-content" }}>
      {doubled.map((t, i) => <span key={i} style={{ padding: "8px 20px", borderRadius: 40, fontSize: 13, fontWeight: 600, whiteSpace: "nowrap", background: C.card, border: `1px solid ${C.border}`, color: C.muted, letterSpacing: 0.5 }}>{t}</span>)}
    </div>
  </div>;
}

/* ═══ ORBITAL SKILLS ═══ */
function OrbitalSkills({ mob }) {
  const [ref, vis] = useInView();
  const scale = mob ? 0.55 : 1;
  const rings = [
    { r: 105, skills: ["Python", "C#", "JS", "Java", "XAML"], speed: 28, color: C.accent },
    { r: 175, skills: ["React", "Angular", ".NET", "FastAPI", "Flask", "WPF"], speed: 38, color: C.accent2 },
    { r: 250, skills: ["SQL", "Git", "AWS", "REST", "ML", "Scrum", "EF Core", "Azure"], speed: 50, color: C.accent3 },
  ];
  return <div ref={ref} style={{ position: "relative", width: 540 * scale, height: 540 * scale, margin: "0 auto" }}>
    <div style={{ position: "absolute", left: "50%", top: "50%", transform: "translate(-50%,-50%)", width: 90 * scale, height: 90 * scale, borderRadius: "50%", background: GRAD, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 30 * scale, fontWeight: 900, color: "#fff", zIndex: 5, boxShadow: `0 0 ${80 * scale}px ${C.accent}50` }}>H</div>
    {[130, 210, 290].map((r, i) => <div key={`d${i}`} style={{ position: "absolute", left: "50%", top: "50%", width: r * 2 * scale, height: r * 2 * scale, marginLeft: -r * scale, marginTop: -r * scale, borderRadius: "50%", border: `1px dashed ${[C.accent, C.accent2, C.accent3][i]}08` }} />)}
    {rings.map((ring, ri) => (
      <div key={ri} style={{ position: "absolute", left: "50%", top: "50%", width: ring.r * 2 * scale, height: ring.r * 2 * scale, marginLeft: -ring.r * scale, marginTop: -ring.r * scale, borderRadius: "50%", border: `1px solid ${ring.color}15`, animation: vis ? `spin ${ring.speed}s linear infinite` : "none" }}>
        {ring.skills.map((sk, si) => {
          const angle = (si / ring.skills.length) * 360;
          return <div key={sk} style={{ position: "absolute", left: "50%", top: "50%", transform: `rotate(${angle}deg) translateY(-${ring.r * scale}px)` }}>
            <div style={{ transform: `rotate(-${angle}deg)`, animation: vis ? `counter-spin ${ring.speed}s linear infinite` : "none", padding: mob ? "4px 10px" : "6px 16px", borderRadius: 20, fontSize: mob ? 10 : 12, fontWeight: 600, background: `${ring.color}12`, color: ring.color, border: `1px solid ${ring.color}30`, whiteSpace: "nowrap", backdropFilter: "blur(8px)" }}>{sk}</div>
          </div>;
        })}
      </div>
    ))}
  </div>;
}

function AnimNum({ end, suffix = "" }) {
  const [v, setV] = useState(0); const [ref, vis] = useInView();
  useEffect(() => { if (!vis) return; let s = 0; const step = end / 60; const id = setInterval(() => { s += step; if (s >= end) { setV(end); clearInterval(id); } else setV(Math.floor(s)); }, 16); return () => clearInterval(id); }, [vis, end]);
  return <span ref={ref}>{v}{suffix}</span>;
}

function Blob({ color, size, style }) {
  return <div style={{ width: size, height: size, position: "absolute", filter: "blur(60px)", opacity: 0.25, animation: "morph 12s ease-in-out infinite", ...style }}>
    <svg viewBox="0 0 200 200" style={{ width: "100%", height: "100%" }}><path fill={color} d="M44.5,-59.1C56.9,-49.8,65.7,-35.3,71.2,-19.1C76.7,-2.8,78.9,15.3,72.5,30.3C66.1,45.4,51.1,57.5,34.6,65.3C18.1,73.1,0.1,76.7,-17.1,73C-34.3,69.3,-50.6,58.3,-60.3,43.5C-69.9,28.7,-73,10.2,-70.6,-7.1C-68.2,-24.5,-60.4,-40.7,-48.1,-50C-35.8,-59.4,-17.9,-61.9,-0.4,-61.4C17.2,-60.9,32.1,-68.4,44.5,-59.1Z" transform="translate(100 100)"><animate attributeName="d" dur="12s" repeatCount="indefinite" values="M44.5,-59.1C56.9,-49.8,65.7,-35.3,71.2,-19.1C76.7,-2.8,78.9,15.3,72.5,30.3C66.1,45.4,51.1,57.5,34.6,65.3C18.1,73.1,0.1,76.7,-17.1,73C-34.3,69.3,-50.6,58.3,-60.3,43.5C-69.9,28.7,-73,10.2,-70.6,-7.1C-68.2,-24.5,-60.4,-40.7,-48.1,-50C-35.8,-59.4,-17.9,-61.9,-0.4,-61.4C17.2,-60.9,32.1,-68.4,44.5,-59.1Z;M39.9,-52.3C51.2,-42.1,59.5,-29.3,63.8,-14.8C68.2,-0.4,68.5,15.6,62.2,28.8C55.8,42,42.8,52.3,28.3,58.5C13.8,64.7,-2.2,66.8,-18.5,63.3C-34.8,59.8,-51.3,50.7,-61.1,36.8C-70.9,22.9,-74,4.2,-70.6,-12.7C-67.2,-29.5,-57.4,-44.5,-44.3,-54.4C-31.2,-64.3,-15.6,-69.1,-0.3,-68.7C15,-68.3,28.6,-62.5,39.9,-52.3Z;M44.5,-59.1C56.9,-49.8,65.7,-35.3,71.2,-19.1C76.7,-2.8,78.9,15.3,72.5,30.3C66.1,45.4,51.1,57.5,34.6,65.3C18.1,73.1,0.1,76.7,-17.1,73C-34.3,69.3,-50.6,58.3,-60.3,43.5C-69.9,28.7,-73,10.2,-70.6,-7.1C-68.2,-24.5,-60.4,-40.7,-48.1,-50C-35.8,-59.4,-17.9,-61.9,-0.4,-61.4C17.2,-60.9,32.1,-68.4,44.5,-59.1Z" /></path></svg>
  </div>;
}

function CodeRain({ mob }) {
  const lines = useMemo(() => ["const app = express();", "import React from 'react';", "async def process():", "public class Service {", "SELECT * FROM users", "git push origin main", "npm run build", "<Component />", ".then(res => res.json())", "model.fit(X, y)", "docker compose up", "kubectl apply -f", "def __init__(self):", "return HttpResponse()", "useState(false)"], []);
  if (mob) return null;
  return <div style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none", zIndex: 0, opacity: 0.04 }}>
    {lines.map((l, i) => <div key={i} style={{ position: "absolute", left: `${(i * 7.2) % 100}%`, top: `${(i * 13) % 100}%`, fontFamily: "monospace", fontSize: 11, color: C.accent, transform: `rotate(${-15 + (i % 3) * 10}deg)`, whiteSpace: "nowrap", animation: `fadeInOut ${8 + i % 5}s ease-in-out infinite`, animationDelay: `${-i * 1.5}s` }}>{l}</div>)}
  </div>;
}

function Divider({ color = C.accent }) {
  return <div style={{ position: "relative", height: 80, display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1 }}>
    <div style={{ width: "80%", maxWidth: 800, height: 1, background: `linear-gradient(90deg, transparent, ${color}30, transparent)` }} />
    <div style={{ position: "absolute", width: 8, height: 8, borderRadius: "50%", background: color, boxShadow: `0 0 20px ${color}60` }} />
  </div>;
}

/* ═══ MOBILE NAV MENU ═══ */
function MobileMenu({ open, onClose, scrollTo, active }) {
  const links = ["Home", "About", "Experience", "Skills", "Projects", "Contact"];
  return <>
    {/* Overlay */}
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 998, opacity: open ? 1 : 0, pointerEvents: open ? "auto" : "none", transition: "opacity 0.3s", backdropFilter: "blur(4px)" }} />
    {/* Panel */}
    <div style={{ position: "fixed", top: 0, right: 0, bottom: 0, width: 260, background: "rgba(8,8,20,0.97)", zIndex: 999, transform: open ? "translateX(0)" : "translateX(100%)", transition: "transform 0.4s cubic-bezier(.22,1,.36,1)", borderLeft: `1px solid ${C.border}`, padding: "80px 32px 32px", display: "flex", flexDirection: "column", gap: 8, backdropFilter: "blur(24px)" }}>
      {links.map(l => {
        const id = l.toLowerCase(), isAct = active === id;
        return <button key={l} onClick={() => { scrollTo(id); onClose(); }} style={{ background: isAct ? `${C.accent}12` : "none", border: "none", color: isAct ? "#fff" : C.muted, fontSize: 16, fontWeight: 600, padding: "14px 20px", borderRadius: 12, textAlign: "left", cursor: "pointer", transition: "all 0.2s", borderLeft: isAct ? `3px solid ${C.accent}` : "3px solid transparent" }}>{l}</button>;
      })}
    </div>
  </>;
}

/* ═══ MAIN ═══ */
export default function Portfolio() {
  const [activeSection, setActiveSection] = useState("home");
  const [navScrolled, setNavScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const width = useWidth();
  const isTouch = useIsTouch();
  const mob = width < 768;
  const tab = width < 1024;

  useEffect(() => {
    const h = () => {
      setNavScrolled(window.scrollY > 80);
      const secs = ["home", "about", "experience", "skills", "projects", "contact"];
      for (const s of [...secs].reverse()) { const el = document.getElementById(s); if (el && el.getBoundingClientRect().top < 350) { setActiveSection(s); break; } }
    };
    window.addEventListener("scroll", h, { passive: true }); return () => window.removeEventListener("scroll", h);
  }, []);

  useEffect(() => { if (menuOpen) document.body.style.overflow = "hidden"; else document.body.style.overflow = ""; return () => { document.body.style.overflow = ""; }; }, [menuOpen]);

  const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  const W = { maxWidth: 1400, margin: "0 auto", padding: mob ? "0 20px" : "0 clamp(20px,4vw,56px)" };
  const navLinks = ["Home", "About", "Experience", "Skills", "Projects", "Contact"];
  const noTilt = isTouch;
  const secPad = mob ? "72px 0" : "100px 0";

  return (
    <div style={{ background: C.bg, color: C.text, fontFamily: "'Inter',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif", minHeight: "100vh", overflowX: "hidden", cursor: isTouch ? "auto" : "none" }}>
      <style>{`
        @keyframes blink{0%,100%{opacity:1}50%{opacity:0}}
        @keyframes marquee{0%{transform:translateX(0)}100%{transform:translateX(-50%)}}
        @keyframes spin{0%{transform:rotate(0deg)}100%{transform:rotate(360deg)}}
        @keyframes counter-spin{0%{transform:rotate(0deg)}100%{transform:rotate(-360deg)}}
        @keyframes morph{0%,100%{border-radius:60% 40% 30% 70%/60% 30% 70% 40%}50%{border-radius:30% 60% 70% 40%/50% 60% 30% 60%}}
        @keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-15px)}}
        @keyframes pulse-ring{0%{transform:scale(1);opacity:0.5}100%{transform:scale(1.8);opacity:0}}
        @keyframes gradient-shift{0%{background-position:0% 50%}50%{background-position:100% 50%}100%{background-position:0% 50%}}
        @keyframes floatOrb0{0%,100%{transform:translate(0,0)}50%{transform:translate(30px,-40px)}}
        @keyframes floatOrb1{0%,100%{transform:translate(0,0)}50%{transform:translate(-40px,25px)}}
        @keyframes floatOrb2{0%,100%{transform:translate(0,0)}50%{transform:translate(20px,35px)}}
        @keyframes fadeInOut{0%,100%{opacity:0}50%{opacity:1}}
        @keyframes borderGlow{0%,100%{border-color:${C.accent}20}50%{border-color:${C.accent}50}}
        ::selection{background:${C.accent}40;color:#fff}
        ${isTouch ? "" : `*{cursor:none !important}`}
        *{scrollbar-width:thin;scrollbar-color:${C.accent}40 transparent;box-sizing:border-box}
        ::-webkit-scrollbar{width:6px}::-webkit-scrollbar-track{background:transparent}::-webkit-scrollbar-thumb{background:${C.accent}40;border-radius:3px}
        html{scroll-behavior:smooth}
      `}</style>

      {!isTouch && <Cursor />}
      <ScrollProgress /><Grain />
      {mob && <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} scrollTo={scrollTo} active={activeSection} />}

      {/* ═══ NAV ═══ */}
      <nav style={{ position: "fixed", top: 0, left: 0, right: 0, zIndex: 100, padding: mob ? "0 16px" : "0 clamp(20px,4vw,56px)", background: navScrolled ? "rgba(5,5,16,0.82)" : "transparent", backdropFilter: navScrolled ? "blur(24px) saturate(180%)" : "none", borderBottom: navScrolled ? `1px solid ${C.border}` : "1px solid transparent", transition: "all 0.5s cubic-bezier(.22,1,.36,1)" }}>
        <div style={{ maxWidth: 1400, margin: "0 auto", display: "flex", alignItems: "center", justifyContent: "space-between", height: mob ? 60 : 72 }}>
          <div onClick={() => scrollTo("home")} style={{ cursor: isTouch ? "pointer" : "none" }}>
            <span style={{ fontSize: mob ? 20 : 24, fontWeight: 900, background: GRAD, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Himzawi</span>
          </div>
          {mob ? (
            <button onClick={() => setMenuOpen(!menuOpen)} style={{ background: "none", border: "none", cursor: "pointer", padding: 8, display: "flex", flexDirection: "column", gap: 5, zIndex: 1001 }}>
              <div style={{ width: 24, height: 2, background: "#fff", borderRadius: 1, transition: "all 0.3s", transform: menuOpen ? "rotate(45deg) translateY(7px)" : "none" }} />
              <div style={{ width: 24, height: 2, background: "#fff", borderRadius: 1, transition: "all 0.3s", opacity: menuOpen ? 0 : 1 }} />
              <div style={{ width: 24, height: 2, background: "#fff", borderRadius: 1, transition: "all 0.3s", transform: menuOpen ? "rotate(-45deg) translateY(-7px)" : "none" }} />
            </button>
          ) : (
            <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
              {navLinks.map(l => {
                const id = l.toLowerCase(), isAct = activeSection === id;
                return <button key={l} onClick={() => scrollTo(id)} style={{ background: "none", border: "none", color: isAct ? "#fff" : C.muted, fontSize: 13, fontWeight: 500, padding: "8px 18px", borderRadius: 8, letterSpacing: 0.3, position: "relative", transition: "color 0.3s", cursor: isTouch ? "pointer" : "none" }}>
                  {isAct && <span style={{ position: "absolute", bottom: 2, left: "50%", transform: "translateX(-50%)", width: 20, height: 2, background: GRAD, borderRadius: 1 }} />}
                  {l}
                </button>;
              })}
            </div>
          )}
        </div>
      </nav>

      {/* ═══ HERO ═══ */}
      <section id="home" style={{ minHeight: "100vh", display: "flex", alignItems: "center", position: "relative", overflow: "hidden", paddingTop: mob ? 80 : 0 }}>
        <ThreeScene isMob={mob} />
        <Blob color={C.accent} size={mob ? 350 : 700} style={{ top: -150, right: -250, zIndex: 0 }} />
        <Blob color={C.accent2} size={mob ? 250 : 500} style={{ bottom: -150, left: -150, zIndex: 0, animationDelay: "-4s" }} />
        {!mob && <Blob color={C.accent3} size={350} style={{ top: "40%", right: "10%", zIndex: 0, animationDelay: "-8s" }} />}

        {!mob && <div style={{ position: "absolute", left: 40, top: "15%", bottom: "15%", zIndex: 2, display: "flex", flexDirection: "column", alignItems: "center", gap: 12, opacity: 0.3 }}>
          <GlowLine color={C.accent} vertical style={{ flex: 1 }} />
          {[C.accent, C.accent2, C.accent3].map((c, i) => <div key={i} style={{ width: 6, height: 6, borderRadius: "50%", background: c, boxShadow: `0 0 12px ${c}` }} />)}
          <GlowLine color={C.accent2} vertical style={{ flex: 1 }} />
        </div>}

        <div style={{ ...W, position: "relative", zIndex: 2 }}>
          <div style={{ display: "grid", gridTemplateColumns: mob ? "1fr" : "1fr 1fr", gap: mob ? 36 : 64, alignItems: "center" }}>
            <div>
              <div style={{ display: "inline-flex", alignItems: "center", gap: 10, padding: "8px 20px", borderRadius: 40, background: "rgba(123,97,255,0.08)", border: `1px solid rgba(123,97,255,0.2)`, marginBottom: mob ? 24 : 36, backdropFilter: "blur(12px)" }}>
                <span style={{ position: "relative" }}>
                  <span style={{ width: 8, height: 8, borderRadius: "50%", background: C.accent2, display: "block" }} />
                  <span style={{ position: "absolute", inset: -4, borderRadius: "50%", border: `2px solid ${C.accent2}`, animation: "pulse-ring 2s ease-out infinite" }} />
                </span>
                <span style={{ color: "#aaa", fontSize: 12, fontWeight: 500, letterSpacing: 0.5 }}>Open to opportunities</span>
              </div>
              <h1 style={{ fontSize: mob ? 42 : "clamp(36px,5.5vw,76px)", fontWeight: 900, lineHeight: 1.05, margin: "0 0 12px", letterSpacing: -2 }}>
                <ScrambleText text="Hasan" delay={200} /><br />
                <span style={{ background: `linear-gradient(135deg,${C.accent},${C.accent2},${C.accent3})`, backgroundSize: "200% 200%", animation: "gradient-shift 4s ease infinite", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                  <ScrambleText text="Himzawi" delay={600} />
                </span>
              </h1>
              <p style={{ fontSize: mob ? 16 : "clamp(17px,2vw,24px)", color: C.muted, fontWeight: 400, lineHeight: 1.5, marginBottom: mob ? 28 : 40, minHeight: 28 }}><TypedRoles /></p>
              <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: mob ? 36 : 56 }}>
                <MagButton filled onClick={() => scrollTo("projects")}><span>Explore Work</span> <span style={{ fontSize: 18 }}>→</span></MagButton>
                <MagButton onClick={() => scrollTo("contact")}>Get in Touch</MagButton>
              </div>
              <div style={{ display: "flex", gap: mob ? 28 : "clamp(28px,4vw,64px)", flexWrap: "wrap" }}>
                {[{ n: 5, s: "+", l: "Projects Shipped" }, { n: 8, s: "+", l: "Technologies" }, { n: 1, s: "+", l: "Year Experience" }].map(({ n, s, l }) => (
                  <div key={l}>
                    <div style={{ fontSize: mob ? 28 : "clamp(28px,3.5vw,44px)", fontWeight: 900, background: GRAD, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}><AnimNum end={n} />{s}</div>
                    <div style={{ color: C.muted, fontSize: 12, marginTop: 4, fontWeight: 500 }}>{l}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Code terminal — hidden on mobile */}
            {!mob && <div style={{ position: "relative" }}>
              <div style={{ background: "rgba(10,10,30,0.6)", border: `1px solid ${C.border}`, borderRadius: 20, overflow: "hidden", animation: "borderGlow 4s ease-in-out infinite", backdropFilter: "blur(20px)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "14px 20px", borderBottom: `1px solid ${C.border}`, background: "rgba(255,255,255,0.02)" }}>
                  {["#FF5F57", "#FEBC2E", "#28C840"].map(c => <div key={c} style={{ width: 12, height: 12, borderRadius: "50%", background: c }} />)}
                  <span style={{ marginLeft: 12, fontSize: 12, color: C.muted, fontFamily: "monospace" }}>hasan@dev ~ portfolio</span>
                </div>
                <div style={{ padding: "24px 28px", fontFamily: "monospace", fontSize: 13, lineHeight: 2.2, color: "#ccc" }}>
                  <div><span style={{ color: C.accent2 }}>const</span> <span style={{ color: C.accent4 }}>developer</span> = {"{"}</div>
                  {[["name", '"Hasan Himzawi"'], ["role", '"AI Software Engineer"'], ["stack", '["Python", "C#", "React"]'], ["passion", '"Building the future"'], ["available", null]].map(([k, v]) =>
                    <div key={k} style={{ paddingLeft: 24 }}><span style={{ color: C.accent3 }}>{k}</span>: {v ? <span style={{ color: C.accent5 }}>{v}</span> : <span style={{ color: C.accent2 }}>true</span>},</div>
                  )}
                  <div>{"}"}</div>
                  <div style={{ marginTop: 8 }}><span style={{ color: C.accent }}>{">"}</span> <span style={{ color: C.muted }}>Ready to build something amazing_</span><span style={{ display: "inline-block", width: 8, height: 16, background: C.accent, animation: "blink 1s step-end infinite", verticalAlign: "text-bottom" }} /></div>
                </div>
              </div>
              <div style={{ position: "absolute", top: -16, right: -16, padding: "8px 18px", borderRadius: 12, background: GRAD, fontSize: 12, fontWeight: 700, color: "#fff", boxShadow: `0 8px 30px ${C.accent}50` }}>v2.0</div>
            </div>}
          </div>
        </div>
        <div style={{ position: "absolute", bottom: mob ? 20 : 40, left: "50%", transform: "translateX(-50%)", zIndex: 5, textAlign: "center" }}>
          <div style={{ width: 24, height: 40, borderRadius: 12, border: `2px solid ${C.border}`, display: "flex", justifyContent: "center", paddingTop: 8, margin: "0 auto" }}>
            <div style={{ width: 3, height: 8, borderRadius: 2, background: C.accent, animation: "float 2s ease-in-out infinite" }} />
          </div>
          <span style={{ color: C.muted, fontSize: 10, marginTop: 6, display: "block", letterSpacing: 2, textTransform: "uppercase" }}>Scroll</span>
        </div>
      </section>

      {/* ═══ MARQUEE ═══ */}
      <div style={{ padding: mob ? "20px 0" : "40px 0", borderTop: `1px solid ${C.border}`, borderBottom: `1px solid ${C.border}`, position: "relative", zIndex: 1 }}>
        <Marquee items={["Python", "C#", "JavaScript", "TypeScript", "React.js", "Angular", "ASP.NET", "FastAPI", "Flask", "WPF", "XAML", "Java", "HTML5", "CSS3", "SQL", "REST APIs", "Git", "Entity Framework", "Azure SQL", "Machine Learning", "AWS", "Scrum"]} />
      </div>

      {/* ═══ ABOUT ═══ */}
      <FadeSection id="about" style={{ padding: mob ? "72px 0" : "120px 0", position: "relative" }}>
        <GridBg opacity={0.04} />
        <FloatingOrbs count={mob ? 3 : 5} />
        <div style={W}>
          <div style={{ textAlign: "center", marginBottom: mob ? 40 : 72 }}>
            <span style={{ color: C.accent, fontSize: 13, fontWeight: 700, letterSpacing: 4, textTransform: "uppercase" }}>About</span>
            <h2 style={{ fontSize: mob ? 28 : "clamp(30px,4.5vw,50px)", fontWeight: 800, margin: "12px 0 0", letterSpacing: -1 }}>Who I <span style={{ background: GRAD, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Am</span></h2>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: mob ? "1fr" : "1fr 1fr", gap: 20, marginBottom: 20 }}>
            <Stagger gap={100}>
              <TiltCard noTilt={noTilt} style={{ background: C.card, border: `1px solid ${C.border}` }}>
                <div style={{ padding: mob ? "28px 24px" : "40px 44px", position: "relative", overflow: "hidden" }}>
                  <div style={{ position: "absolute", top: 0, right: 0, width: 200, height: 200, background: `radial-gradient(circle, ${C.accent}08, transparent 70%)` }} />
                  <span style={{ color: C.accent, fontSize: 12, fontWeight: 700, letterSpacing: 2, textTransform: "uppercase" }}>Bio</span>
                  <p style={{ color: "#ccc", fontSize: mob ? 15 : 17, lineHeight: 1.9, marginTop: 16 }}>Software developer based in Lebanon with a B.Sc in Computer Science from Beirut Arab University. I build intelligent full-stack applications with modern frameworks and AI-driven solutions.</p>
                  <p style={{ color: "#999", fontSize: mob ? 14 : 15, lineHeight: 1.9, marginTop: 16 }}>Beyond code, I lead — I've stepped into Scrum Master and Product Owner roles, managing sprints, prioritizing backlogs, and mentoring teammates.</p>
                </div>
              </TiltCard>
              <TiltCard noTilt={noTilt} style={{ background: C.card, border: `1px solid ${C.border}` }}>
                <div style={{ padding: mob ? "24px 20px" : "36px 40px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: mob ? 10 : 16, height: "100%", alignContent: "center" }}>
                  {[{ k: "Name", v: "Hasan Himzawi", c: C.accent }, { k: "Based In", v: "Lebanon", c: C.accent2 }, { k: "Degree", v: "B.Sc CS", c: C.accent3 }, { k: "Email", v: mob ? "Hasan@\ngmail.com" : "Hasanhimzawi@gmail.com", c: C.accent4 }].map(({ k, v, c }) =>
                    <div key={k} style={{ padding: mob ? "14px 16px" : "18px 22px", background: `${c}06`, border: `1px solid ${c}15`, borderRadius: 14 }}>
                      <div style={{ color: c, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: 2, marginBottom: 4 }}>{k}</div>
                      <div style={{ color: "#ddd", fontSize: mob ? 12 : 14, fontWeight: 500, whiteSpace: "pre-line" }}>{v}</div>
                    </div>
                  )}
                </div>
              </TiltCard>
            </Stagger>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: mob ? "1fr 1fr" : "repeat(4, 1fr)", gap: mob ? 12 : 20 }}>
            <Stagger gap={80}>
              {[
                { title: "Problem Solver", desc: "Elegant, scalable solutions", color: C.accent },
                { title: "Team Leader", desc: "Led sprints, mentored devs", color: C.accent2 },
                { title: "Fast Learner", desc: "Adopts new stacks rapidly", color: C.accent3 },
                { title: "Ship-First", desc: "Delivers under pressure", color: C.accent4 },
              ].map(({ title, desc, color }) =>
                <TiltCard key={title} noTilt={noTilt} style={{ background: C.card, border: `1px solid ${C.border}` }}>
                  <div style={{ padding: mob ? 20 : 28, textAlign: "center", position: "relative", overflow: "hidden" }}>
                    <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 3, background: `linear-gradient(90deg, transparent, ${color}, transparent)` }} />
                    <div style={{ color: "#fff", fontSize: mob ? 14 : 16, fontWeight: 700, marginBottom: 6, marginTop: 6 }}>{title}</div>
                    <div style={{ color: C.muted, fontSize: mob ? 11 : 13, lineHeight: 1.6 }}>{desc}</div>
                  </div>
                </TiltCard>
              )}
            </Stagger>
          </div>
        </div>
      </FadeSection>

      <Divider color={C.accent2} />

      {/* ═══ EXPERIENCE ═══ */}
      <FadeSection id="experience" style={{ padding: secPad, position: "relative" }}>
        <CodeRain mob={mob} />
        <FloatingOrbs count={mob ? 3 : 5} />
        <div style={W}>
          <div style={{ textAlign: "center", marginBottom: mob ? 40 : 80 }}>
            <span style={{ color: C.accent2, fontSize: 13, fontWeight: 700, letterSpacing: 4, textTransform: "uppercase" }}>Journey</span>
            <h2 style={{ fontSize: mob ? 28 : "clamp(30px,4.5vw,50px)", fontWeight: 800, margin: "12px 0 0", letterSpacing: -1 }}>My <span style={{ background: GRAD, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Experience</span></h2>
          </div>
          {/* Stats */}
          <div style={{ display: "grid", gridTemplateColumns: mob ? "repeat(2, 1fr)" : "repeat(4, 1fr)", gap: mob ? 12 : 20, marginBottom: mob ? 32 : 56 }}>
            <Stagger gap={60}>
              {[{ label: "Sprints Led", val: "10+", color: C.accent }, { label: "Apps Deployed", val: "5+", color: C.accent2 }, { label: "Team Members", val: "8+", color: C.accent3 }, { label: "Tech Stacks", val: "6+", color: C.accent4 }].map(h =>
                <TiltCard key={h.label} noTilt={noTilt} style={{ background: `linear-gradient(135deg, ${h.color}08, ${h.color}03)`, border: `1px solid ${h.color}18` }}>
                  <div style={{ padding: mob ? "20px 16px" : "28px 24px", textAlign: "center", position: "relative", overflow: "hidden" }}>
                    <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 2, background: `linear-gradient(90deg, transparent, ${h.color}, transparent)` }} />
                    <div style={{ fontSize: mob ? 28 : 36, fontWeight: 900, background: `linear-gradient(135deg, ${h.color}, ${h.color}aa)`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}><AnimNum end={parseInt(h.val)} />{h.val.replace(/\d+/, "")}</div>
                    <div style={{ fontSize: mob ? 10 : 12, color: C.muted, marginTop: 4, fontWeight: 600, letterSpacing: 1, textTransform: "uppercase" }}>{h.label}</div>
                  </div>
                </TiltCard>
              )}
            </Stagger>
          </div>

          {/* Featured Valsoft card */}
          <div style={{ marginBottom: mob ? 16 : 28 }}>
            <TiltCard noTilt={noTilt} style={{ background: C.card, border: `1px solid ${C.border}` }}>
              <div style={{ position: "relative", overflow: "hidden" }}>
                <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 3, background: `linear-gradient(90deg, ${C.accent}, ${C.accent2}, ${C.accent3})` }} />
                <div style={{ position: "absolute", top: -60, right: -60, width: 300, height: 300, borderRadius: "50%", background: `radial-gradient(circle, ${C.accent}08, transparent 70%)` }} />
                <div style={{ display: "grid", gridTemplateColumns: mob ? "1fr" : "1.2fr 1fr", gap: 0 }}>
                  <div style={{ padding: mob ? "28px 24px" : "48px 52px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16, flexWrap: "wrap" }}>
                      <span style={{ padding: "5px 14px", borderRadius: 20, fontSize: 11, fontWeight: 700, background: `${C.accent2}15`, color: C.accent2, border: `1px solid ${C.accent2}30` }}>CURRENT</span>
                      <span style={{ color: C.muted, fontSize: 12 }}>Jan 2025 — Present</span>
                    </div>
                    <h3 style={{ color: "#fff", fontSize: mob ? 24 : 32, fontWeight: 800, marginBottom: 6, lineHeight: 1.2 }}>AI Software Engineer</h3>
                    <p style={{ color: C.accent2, fontSize: mob ? 14 : 16, fontWeight: 600, marginBottom: mob ? 20 : 28 }}>Valsoft Corporation</p>
                    <div style={{ display: "grid", gridTemplateColumns: mob ? "1fr" : "1fr 1fr", gap: 10, marginBottom: mob ? 20 : 28 }}>
                      {["Developed & deployed full-stack apps with Python, C#, .NET, Angular & React", "Led Scrum sprints — task assignments, tracking, successful delivery", "Assumed Product Owner duties — backlog, user stories, stakeholders", "Mentored peers in agile workflows and collaborative problem-solving"].map((h, i) =>
                        <div key={i} style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
                          <div style={{ width: 5, height: 5, borderRadius: "50%", background: C.accent, flexShrink: 0, marginTop: 7 }} />
                          <span style={{ color: "#999", fontSize: mob ? 12 : 13, lineHeight: 1.7 }}>{h}</span>
                        </div>
                      )}
                    </div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                      {["Python", "C#", ".NET", "React", "Angular", "Scrum", "Git"].map(t => <span key={t} style={{ padding: "4px 12px", borderRadius: 20, fontSize: 11, fontWeight: 600, background: `${C.accent}10`, color: C.accent, border: `1px solid ${C.accent}20` }}>{t}</span>)}
                    </div>
                  </div>
                  {!mob && <div style={{ borderLeft: `1px solid ${C.border}`, padding: "48px 44px", display: "flex", flexDirection: "column", justifyContent: "center" }}>
                    <div style={{ marginBottom: 32 }}>
                      <div style={{ color: C.muted, fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: 2, marginBottom: 16 }}>Roles I've Held</div>
                      {["AI Software Engineer", "Scrum Master", "Product Owner", "Frontend Lead", "Backend Developer"].map((r, i) =>
                        <div key={r} style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 12 }}>
                          <div style={{ width: 28, height: 28, borderRadius: 8, background: `${[C.accent, C.accent2, C.accent3, C.accent4, C.accent5][i]}10`, border: `1px solid ${[C.accent, C.accent2, C.accent3, C.accent4, C.accent5][i]}25`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 800, color: [C.accent, C.accent2, C.accent3, C.accent4, C.accent5][i] }}>{String(i + 1).padStart(2, "0")}</div>
                          <span style={{ color: "#ccc", fontSize: 14, fontWeight: 500 }}>{r}</span>
                        </div>
                      )}
                    </div>
                    <div style={{ padding: "20px 24px", borderRadius: 14, background: `linear-gradient(135deg, ${C.accent}08, ${C.accent2}08)`, border: `1px solid ${C.border}` }}>
                      <div style={{ fontFamily: "monospace", fontSize: 12, color: C.muted, lineHeight: 1.9 }}>
                        <span style={{ color: C.accent2 }}>while</span> (true) {"{"}<br />
                        <span style={{ paddingLeft: 16 }}> build();</span><br />
                        <span style={{ paddingLeft: 16 }}> lead();</span><br />
                        <span style={{ paddingLeft: 16 }}> ship();</span><br />
                        {"}"}
                      </div>
                    </div>
                  </div>}
                </div>
              </div>
            </TiltCard>
          </div>

          {/* Two cards */}
          <div style={{ display: "grid", gridTemplateColumns: mob ? "1fr" : "1fr 1fr", gap: mob ? 16 : 24 }}>
            <Stagger gap={120}>
              {[
                { period: "2023 — 2024", role: "Sales Associate", company: "Sales PAC", color: C.accent2, highlights: ["Negotiated terms satisfying complex customer requirements", "Trained & coached associates to brand performance standards", "Maximized revenue across all product facets for diverse clients"], icon: "💼" },
                { period: "2022 — 2025", role: "B.Sc Computer Science", company: "Beirut Arab University", color: C.accent3, highlights: ["Full bachelor's degree in Computer Science", "Deep foundations in algorithms, data structures, and software engineering", "Applied theory to real-world projects and team collaborations"], icon: "🎓" },
              ].map(exp => (
                <TiltCard key={exp.role} noTilt={noTilt} style={{ background: C.card, border: `1px solid ${C.border}` }}>
                  <div style={{ padding: mob ? "28px 24px" : "36px 40px", position: "relative", overflow: "hidden", display: "flex", flexDirection: "column" }}>
                    <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 3, background: `linear-gradient(90deg, ${exp.color}, transparent)` }} />
                    <div style={{ position: "absolute", top: 16, right: 20, fontSize: 32, opacity: 0.08 }}>{exp.icon}</div>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
                      <div style={{ width: 10, height: 10, borderRadius: "50%", background: exp.color, boxShadow: `0 0 16px ${exp.color}50` }} />
                      <span style={{ color: exp.color, fontSize: 12, fontWeight: 700, letterSpacing: 1 }}>{exp.period}</span>
                    </div>
                    <h3 style={{ color: "#fff", fontSize: mob ? 20 : 22, fontWeight: 800, marginBottom: 4 }}>{exp.role}</h3>
                    <p style={{ color: exp.color, fontSize: 13, fontWeight: 600, marginBottom: 16 }}>{exp.company}</p>
                    {exp.highlights.map((h, i) => <div key={i} style={{ display: "flex", gap: 8, alignItems: "flex-start", marginBottom: 6 }}>
                      <span style={{ color: exp.color, fontSize: 14, lineHeight: 1.7, flexShrink: 0 }}>›</span>
                      <span style={{ color: "#999", fontSize: 13, lineHeight: 1.7 }}>{h}</span>
                    </div>)}
                  </div>
                </TiltCard>
              ))}
            </Stagger>
          </div>
        </div>
      </FadeSection>

      <Divider color={C.accent3} />

      {/* ═══ SKILLS ═══ */}
      <FadeSection id="skills" style={{ padding: secPad, position: "relative" }}>
        <GridBg opacity={0.03} />
        <FloatingOrbs count={mob ? 2 : 4} />
        <div style={W}>
          <div style={{ textAlign: "center", marginBottom: mob ? 40 : 72 }}>
            <span style={{ color: C.accent3, fontSize: 13, fontWeight: 700, letterSpacing: 4, textTransform: "uppercase" }}>Arsenal</span>
            <h2 style={{ fontSize: mob ? 28 : "clamp(30px,4.5vw,50px)", fontWeight: 800, margin: "12px 0 0", letterSpacing: -1 }}>Skills & <span style={{ background: GRAD, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Tech</span></h2>
          </div>
          <OrbitalSkills mob={mob} />
          <div style={{ display: "grid", gridTemplateColumns: mob ? "1fr" : "repeat(3, 1fr)", gap: mob ? 16 : 20, marginTop: mob ? 40 : 64 }}>
            <Stagger gap={80}>
              {[
                { title: "Languages", items: ["Python", "C#", "JavaScript", "TypeScript", "Java", "XAML", "SQL", "HTML/CSS"], color: C.accent },
                { title: "Frameworks", items: ["React", "Angular", ".NET / ASP.NET", "FastAPI", "Flask", "WPF", "Entity Framework Core"], color: C.accent2 },
                { title: "Tools & Cloud", items: ["Git / GitHub", "REST APIs", "AWS", "Azure SQL", "Scrum / Agile", "CI/CD", "Machine Learning"], color: C.accent3 },
              ].map(cat =>
                <TiltCard key={cat.title} noTilt={noTilt} style={{ background: C.card, border: `1px solid ${C.border}` }}>
                  <div style={{ padding: mob ? "24px 20px" : "32px 36px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
                      <div style={{ width: 4, height: 24, borderRadius: 2, background: cat.color }} />
                      <h3 style={{ color: "#fff", fontSize: mob ? 16 : 18, fontWeight: 700 }}>{cat.title}</h3>
                    </div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                      {cat.items.map(it => <span key={it} style={{ padding: "6px 14px", borderRadius: 10, fontSize: 12, fontWeight: 500, background: `${cat.color}10`, color: cat.color, border: `1px solid ${cat.color}20` }}>{it}</span>)}
                    </div>
                  </div>
                </TiltCard>
              )}
            </Stagger>
          </div>
          <div style={{ marginTop: mob ? 48 : 80 }}>
            <h3 style={{ textAlign: "center", fontSize: mob ? 20 : 22, fontWeight: 700, color: "#fff", marginBottom: mob ? 24 : 40 }}>Certifications</h3>
            <div style={{ display: "grid", gridTemplateColumns: mob ? "1fr" : "repeat(3, 1fr)", gap: mob ? 12 : 20 }}>
              <Stagger gap={100}>
                {[
                  { title: "Scrum / Agile Certification", org: "2025", desc: "Sprint planning, backlog refinement, user stories & delivery optimization", color: C.accent },
                  { title: "Advanced Software Engineering", org: "Walmart USA — Virtual", desc: "Heap data structures in Java, UML diagrams & ERDs for enterprise systems", color: C.accent2 },
                  { title: "Solutions Architecture", org: "AWS APAC — Virtual", desc: "Scalable hosting on Elastic Beanstalk, architecture decisions & cost analysis", color: C.accent3 },
                ].map(c => <TiltCard key={c.title} noTilt={noTilt} style={{ background: C.card, border: `1px solid ${C.border}` }}>
                  <div style={{ padding: mob ? "24px 20px" : "28px 32px", borderLeft: `3px solid ${c.color}` }}>
                    <div style={{ color: "#fff", fontSize: mob ? 14 : 16, fontWeight: 700, marginBottom: 6 }}>{c.title}</div>
                    <div style={{ color: c.color, fontSize: 12, fontWeight: 600, marginBottom: 8 }}>{c.org}</div>
                    <div style={{ color: C.muted, fontSize: 12, lineHeight: 1.7 }}>{c.desc}</div>
                  </div>
                </TiltCard>)}
              </Stagger>
            </div>
          </div>
        </div>
      </FadeSection>

      <Divider color={C.accent} />

      {/* ═══ PROJECTS ═══ */}
      <FadeSection id="projects" style={{ padding: secPad, position: "relative" }}>
        <CodeRain mob={mob} />
        <FloatingOrbs count={mob ? 3 : 5} />
        <div style={W}>
          <div style={{ textAlign: "center", marginBottom: mob ? 40 : 72 }}>
            <span style={{ color: C.accent, fontSize: 13, fontWeight: 700, letterSpacing: 4, textTransform: "uppercase" }}>Portfolio</span>
            <h2 style={{ fontSize: mob ? 28 : "clamp(30px,4.5vw,50px)", fontWeight: 800, margin: "12px 0 0", letterSpacing: -1 }}>Featured <span style={{ background: GRAD, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Projects</span></h2>
          </div>
          {/* Featured project */}
          <div style={{ marginBottom: mob ? 16 : 28 }}>
            <TiltCard noTilt={noTilt} style={{ background: C.card, border: `1px solid ${C.border}` }}>
              <div style={{ display: "grid", gridTemplateColumns: mob ? "1fr" : "1fr 1fr", gap: 0, position: "relative", overflow: "hidden" }}>
                <div style={{ padding: mob ? "28px 24px" : "48px 52px", position: "relative" }}>
                  <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: 3, background: `linear-gradient(90deg, ${C.accent}, ${C.accent2})` }} />
                  {!mob && <span style={{ fontSize: 72, fontWeight: 900, color: `${C.accent}08`, lineHeight: 1, position: "absolute", top: 20, right: 40 }}>01</span>}
                  <div style={{ color: C.accent, fontSize: 12, fontWeight: 700, letterSpacing: 2, textTransform: "uppercase", marginBottom: 10 }}>Featured Project</div>
                  <h3 style={{ color: "#fff", fontSize: mob ? 24 : 32, fontWeight: 800, marginBottom: 14 }}>AI Doctor</h3>
                  <p style={{ color: "#999", fontSize: mob ? 13 : 15, lineHeight: 1.8, marginBottom: 24 }}>AI-powered diagnostic web application delivering real-time medical predictions and recommendations through integrated machine learning models. Deployed on Render.</p>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {["Python", "Flask", "React", "Machine Learning", "Render"].map(t => <span key={t} style={{ padding: "5px 14px", borderRadius: 20, fontSize: 11, fontWeight: 600, background: `${C.accent}10`, color: C.accent, border: `1px solid ${C.accent}25` }}>{t}</span>)}
                  </div>
                </div>
                {!mob && <div style={{ background: "rgba(0,0,0,0.3)", padding: "40px 36px", fontFamily: "monospace", fontSize: 12, lineHeight: 2.2, color: "#888", borderLeft: `1px solid ${C.border}` }}>
                  <div><span style={{ color: C.accent }}>from</span> flask <span style={{ color: C.accent }}>import</span> Flask, request</div>
                  <div><span style={{ color: C.accent }}>from</span> model <span style={{ color: C.accent }}>import</span> predict</div>
                  <div style={{ marginTop: 12 }}>app = Flask(__name__)</div>
                  <div style={{ marginTop: 12 }}><span style={{ color: C.accent }}>@</span>app.route(<span style={{ color: C.accent5 }}>"/diagnose"</span>)</div>
                  <div><span style={{ color: C.accent2 }}>def</span> <span style={{ color: C.accent4 }}>diagnose</span>():</div>
                  <div style={{ paddingLeft: 20 }}>symptoms = request.json</div>
                  <div style={{ paddingLeft: 20 }}>result = predict(symptoms)</div>
                  <div style={{ paddingLeft: 20 }}><span style={{ color: C.accent }}>return</span> jsonify(result)</div>
                </div>}
              </div>
            </TiltCard>
          </div>
          {/* Project cards */}
          <div style={{ display: "grid", gridTemplateColumns: mob ? "1fr" : "repeat(3, 1fr)", gap: mob ? 16 : 24 }}>
            <Stagger gap={120}>
              {[
                { title: "Collection Agent", sub: "AI Loan Recovery", desc: "Smart loan recovery platform tracking overdue payments with AI-driven prioritization. Autonomous calling via Twilio + Vapi AI.", tags: ["React", "FastAPI", "Twilio", "Vapi AI"], color: C.accent2, num: "02" },
                { title: "Eagle AI", sub: "NL-to-SQL Assistant", desc: "Natural language SQL query assistant for non-technical teams. Custom analytics dashboard as a Power BI alternative.", tags: ["Python", "NLP", "SQL", "React"], color: C.accent3, num: "03" },
                { title: "BillingApp", sub: "WPF Desktop Application", desc: "Comprehensive WPF billing application with Entity Framework Core, API integrations, classic Windows styling, and database management.", tags: ["C#", "WPF", "XAML", "EF Core", "Azure SQL"], color: C.accent4, num: "04" },
              ].map(p => (
                <TiltCard key={p.title} noTilt={noTilt} style={{ background: C.card, border: `1px solid ${C.border}` }}>
                  <div style={{ padding: mob ? "24px 20px" : 32, display: "flex", flexDirection: "column", height: "100%", position: "relative", overflow: "hidden" }}>
                    <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 3, background: `linear-gradient(90deg, ${p.color}, transparent)` }} />
                    <span style={{ fontSize: mob ? 40 : 52, fontWeight: 900, color: `${p.color}08`, lineHeight: 1, marginBottom: 12 }}>{p.num}</span>
                    <div style={{ color: p.color, fontSize: 11, fontWeight: 700, letterSpacing: 2, textTransform: "uppercase", marginBottom: 6 }}>{p.sub}</div>
                    <h3 style={{ color: "#fff", fontSize: mob ? 20 : 22, fontWeight: 800, marginBottom: 10 }}>{p.title}</h3>
                    <p style={{ color: "#999", fontSize: 13, lineHeight: 1.8, flex: 1 }}>{p.desc}</p>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 16 }}>
                      {p.tags.map(t => <span key={t} style={{ padding: "4px 12px", borderRadius: 20, fontSize: 11, fontWeight: 600, background: `${p.color}10`, color: p.color, border: `1px solid ${p.color}25` }}>{t}</span>)}
                    </div>
                  </div>
                </TiltCard>
              ))}
            </Stagger>
          </div>
        </div>
      </FadeSection>

      <Divider color={C.accent2} />

      {/* ═══ CONTACT ═══ */}
      <FadeSection id="contact" style={{ padding: secPad, position: "relative" }}>
        <GridBg opacity={0.03} />
        <FloatingOrbs count={3} />
        <div style={W}>
          <div style={{ textAlign: "center", marginBottom: mob ? 40 : 72 }}>
            <span style={{ color: C.accent2, fontSize: 13, fontWeight: 700, letterSpacing: 4, textTransform: "uppercase" }}>Connect</span>
            <h2 style={{ fontSize: mob ? 28 : "clamp(30px,4.5vw,50px)", fontWeight: 800, margin: "12px 0 0", letterSpacing: -1 }}>Let's <span style={{ background: GRAD, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Talk</span></h2>
            <p style={{ color: C.muted, fontSize: mob ? 14 : 17, marginTop: 12, maxWidth: 500, margin: "12px auto 0" }}>Have a project in mind? Let's build something remarkable together.</p>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: mob ? "1fr" : "1fr 1fr", gap: mob ? 16 : 32, maxWidth: 1000, margin: "0 auto" }}>
            <TiltCard noTilt={noTilt} style={{ background: `linear-gradient(135deg, ${C.accent}12, ${C.accent2}08)`, border: `1px solid ${C.border}` }}>
              <div style={{ padding: mob ? "32px 24px" : "48px 44px", position: "relative", overflow: "hidden" }}>
                <div style={{ position: "absolute", top: -50, right: -50, width: 200, height: 200, borderRadius: "50%", background: `${C.accent}10`, filter: "blur(40px)" }} />
                <h3 style={{ color: "#fff", fontSize: mob ? 22 : 28, fontWeight: 800, marginBottom: 14, lineHeight: 1.3 }}>Ready to work<br />together?</h3>
                <p style={{ color: "#999", fontSize: mob ? 13 : 15, lineHeight: 1.7, marginBottom: 28 }}>I'm always excited about new challenges. Whether it's AI, full-stack, or desktop apps — let's create something impactful.</p>
                <MagButton filled href="mailto:Hasanhimzawi@gmail.com"><span>Send me an email</span> <span style={{ fontSize: 18 }}>→</span></MagButton>
              </div>
            </TiltCard>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: mob ? 10 : 16 }}>
              <Stagger gap={80}>
                {[
                  { label: "Email", value: "Hasanhimzawi\n@gmail.com", href: "mailto:Hasanhimzawi@gmail.com", color: C.accent },
                  { label: "Phone", value: "+961\n81753822", href: "tel:+96181753822", color: C.accent2 },
                  { label: "LinkedIn", value: "/in/hasan-\nhimzawi", href: "https://linkedin.com/in/hasan-himzawi/", color: "#0A66C2" },
                  { label: "GitHub", value: "/Himzawi", href: "https://github.com/Himzawi", color: "#E8E8F0" },
                ].map(c => (
                  <a key={c.label} href={c.href} target="_blank" rel="noopener noreferrer" style={{ textDecoration: "none" }}>
                    <TiltCard noTilt={noTilt} style={{ background: C.card, border: `1px solid ${C.border}`, height: "100%" }}>
                      <div style={{ padding: mob ? "20px 16px" : "28px 24px", position: "relative", overflow: "hidden" }}>
                        <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 2, background: c.color, opacity: 0.5 }} />
                        <div style={{ color: c.color, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: 2, marginBottom: 8 }}>{c.label}</div>
                        <div style={{ color: "#ddd", fontSize: mob ? 12 : 14, fontWeight: 600, whiteSpace: "pre-line", lineHeight: 1.5 }}>{c.value}</div>
                      </div>
                    </TiltCard>
                  </a>
                ))}
              </Stagger>
            </div>
          </div>
        </div>
      </FadeSection>

      {/* ═══ FOOTER ═══ */}
      <footer style={{ textAlign: "center", padding: mob ? "32px 20px" : "48px 24px", borderTop: `1px solid ${C.border}`, position: "relative", zIndex: 1 }}>
        <div style={{ fontSize: 20, fontWeight: 900, marginBottom: 12 }}>
          <span style={{ background: GRAD, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Himzawi</span>
        </div>
        <p style={{ color: C.muted, fontSize: 12 }}>© 2025 Hasan Himzawi — Crafted with precision & passion</p>
        <div style={{ display: "flex", justifyContent: "center", gap: 20, marginTop: 12 }}>
          {[{ label: "GitHub", href: "https://github.com/Himzawi" }, { label: "LinkedIn", href: "https://linkedin.com/in/hasan-himzawi/" }, { label: "Portfolio", href: "https://portfolio-f42c4.web.app" }].map(l =>
            <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" style={{ color: C.muted, fontSize: 12, textDecoration: "none" }}>{l.label}</a>
          )}
        </div>
      </footer>
    </div>
  );
}