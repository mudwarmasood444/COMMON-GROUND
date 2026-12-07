/** © 2026 Shaik Mudwar Masood — COMMONGROUND
 * Interactive 3D Earth (WebGL via three.js).
 * - three, world-atlas and topojson-client are imported INSIDE the effect, so none of it is in the dashboard's initial bundle.
 * - Land is painted from real Natural Earth geometry (world-atlas) into a canvas texture, re-painted when the theme changes.
 * - The render loop runs only while the globe is on screen AND the tab is visible; with prefers-reduced-motion it renders on demand only.
 * - Everything (geometries, materials, textures, renderer, listeners, observers) is released on unmount.
 */
"use client";
import { useEffect, useRef } from "react";
import { Minus, Plus, RotateCcw } from "lucide-react";
import { useTheme } from "@/lib/theme";
import { latLngToXYZ, NELLORE, type GlobeLocation } from "./globe-data";

interface Props {
  locations: GlobeLocation[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onUnavailable: (reason: string) => void;
}

interface Api { repaint: () => void; focus: (id: string | null) => void; zoom: (factor: number) => void; reset: () => void }

const MIN_D = 1.6, MAX_D = 4, START_D = 2.9;

export function EarthGlobe({ locations, selectedId, onSelect, onUnavailable }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<Api | null>(null);
  const homeLabel = useRef<HTMLDivElement>(null);
  const selLabel = useRef<HTMLDivElement>(null);
  const { theme } = useTheme();
  const selectedRef = useRef<string | null>(selectedId);
  const cb = useRef({ onSelect, onUnavailable });
  cb.current = { onSelect, onUnavailable };
  selectedRef.current = selectedId;
  const locKey = locations.map((l) => `${l.id}:${l.lat}:${l.lng}`).join("|");

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let disposed = false;
    let cleanup: () => void = () => {};

    (async () => {
      let THREE: typeof import("three");
      let OrbitControls: typeof import("three/examples/jsm/controls/OrbitControls.js").OrbitControls;
      let landTopo: unknown;
      let topoFeature: typeof import("topojson-client").feature;
      try {
        [THREE, { OrbitControls }, landTopo, { feature: topoFeature }] = await Promise.all([
          import("three"),
          import("three/examples/jsm/controls/OrbitControls.js"),
          import("world-atlas/land-110m.json").then((m) => m.default as unknown),
          import("topojson-client"),
        ]);
      } catch {
        if (!disposed) cb.current.onUnavailable("The 3D globe could not be loaded.");
        return;
      }
      if (disposed || !host.current) return;

      type Mesh = InstanceType<typeof THREE.Mesh>;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      // ── renderer (guarded: some browsers/GPUs refuse WebGL) ──
      let renderer: InstanceType<typeof THREE.WebGLRenderer>;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
      } catch {
        cb.current.onUnavailable("WebGL is not available in this browser.");
        return;
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setClearColor(0x000000, 0);
      const canvas = renderer.domElement;
      canvas.style.cssText = "display:block;width:100%;height:100%;touch-action:none;outline:none";
      canvas.setAttribute("role", "img");
      canvas.setAttribute("aria-label", "Interactive 3D globe. Drag to rotate, pinch or scroll to zoom. A list of locations follows below.");
      host.current.prepend(canvas);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 50);
      const homeXYZ = latLngToXYZ(NELLORE.lat, NELLORE.lng, 1);
      const startPos = new THREE.Vector3(...homeXYZ).setLength(START_D);
      camera.position.copy(startPos);

      // ── theme colours from CSS variables ──
      const channels = (name: string): [number, number, number] => {
        const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim().split(/\s+/).map(Number);
        return v.length === 3 && v.every(Number.isFinite) ? [v[0], v[1], v[2]] : [128, 128, 128];
      };
      const rgba = (name: string, a = 1) => { const [r, g, b] = channels(name); return `rgba(${r},${g},${b},${a})`; };
      const color = (name: string) => { const [r, g, b] = channels(name); return new THREE.Color(r / 255, g / 255, b / 255); };

      // ── Earth texture painted from real land geometry ──
      const W = 2048, H = 1024;
      const tex = document.createElement("canvas");
      tex.width = W; tex.height = H;
      const tctx = tex.getContext("2d");
      if (!tctx) { cb.current.onUnavailable("Canvas is not available in this browser."); renderer.dispose(); canvas.remove(); return; }
      type Ring = number[][];
      const rings: Ring[] = [];
      try {
        const topo = landTopo as { objects: { land: unknown } };
        const fc = topoFeature(topo as never, topo.objects.land as never) as unknown as { features?: { geometry: { type: string; coordinates: unknown } }[]; geometry?: { type: string; coordinates: unknown } };
        const geoms = fc.features ? fc.features.map((f) => f.geometry) : fc.geometry ? [fc.geometry] : [];
        for (const g of geoms) {
          if (g.type === "Polygon") rings.push(...(g.coordinates as Ring[]));
          else if (g.type === "MultiPolygon") for (const poly of g.coordinates as Ring[][]) rings.push(...poly);
        }
      } catch { /* land stays empty; the globe still renders with graticule and markers */ }

      const paint = () => {
        const g = tctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, rgba("--c-bg2")); g.addColorStop(0.5, rgba("--c-card")); g.addColorStop(1, rgba("--c-bg2"));
        tctx.fillStyle = g; tctx.fillRect(0, 0, W, H);
        tctx.lineWidth = 1; tctx.strokeStyle = rgba("--c-fg", 0.09);
        for (let lat = -60; lat <= 60; lat += 30) { const y = ((90 - lat) / 180) * H; tctx.beginPath(); tctx.moveTo(0, y); tctx.lineTo(W, y); tctx.stroke(); }
        for (let lng = -150; lng <= 180; lng += 30) { const x = ((lng + 180) / 360) * W; tctx.beginPath(); tctx.moveTo(x, 0); tctx.lineTo(x, H); tctx.stroke(); }
        tctx.beginPath();
        for (const ring of rings) {
          ring.forEach(([lng, lat], i) => {
            const x = ((lng + 180) / 360) * W, y = ((90 - lat) / 180) * H;
            if (i === 0) tctx.moveTo(x, y); else tctx.lineTo(x, y);
          });
          tctx.closePath();
        }
        tctx.fillStyle = rgba("--c-primary", 0.5); tctx.fill("evenodd");
        tctx.strokeStyle = rgba("--c-secondary", 0.7); tctx.lineWidth = 1.4; tctx.stroke();
      };
      paint();
      const texture = new THREE.CanvasTexture(tex);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

      const globe = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 64), new THREE.MeshBasicMaterial({ map: texture }));
      scene.add(globe);

      // ── atmosphere (fresnel glow) ──
      const glowUniforms = { glow: { value: color("--c-secondary") } };
      const atmosphere = new THREE.Mesh(
        new THREE.SphereGeometry(1.14, 48, 48),
        new THREE.ShaderMaterial({
          uniforms: glowUniforms, side: THREE.BackSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
          vertexShader: "varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
          fragmentShader: "uniform vec3 glow; varying vec3 vN; void main(){ float i = pow(max(0.0, 0.72 - dot(vN, vec3(0.0,0.0,1.0))), 3.0); gl_FragColor = vec4(glow, 1.0) * i; }",
        }),
      );
      scene.add(atmosphere);

      // ── markers, pulse ring, arcs ──
      const kindColor = { home: "--c-secondary", you: "--c-accent", illustrative: "--c-violet" } as const;
      const markerGeo = new THREE.SphereGeometry(1, 16, 16);
      const hitGeo = new THREE.SphereGeometry(0.05, 8, 8);
      const hitMat = new THREE.MeshBasicMaterial({ visible: false });
      const markerMats = {
        home: new THREE.MeshBasicMaterial({ color: color(kindColor.home) }),
        you: new THREE.MeshBasicMaterial({ color: color(kindColor.you) }),
        illustrative: new THREE.MeshBasicMaterial({ color: color(kindColor.illustrative) }),
      };
      const hits: Mesh[] = [];
      const posById = new Map<string, InstanceType<typeof THREE.Vector3>>();
      for (const l of locations) {
        const p = new THREE.Vector3(...latLngToXYZ(l.lat, l.lng, 1.006));
        posById.set(l.id, p);
        const s = l.kind === "home" ? 0.024 : l.kind === "you" ? 0.019 : 0.014;
        const m = new THREE.Mesh(markerGeo, markerMats[l.kind]);
        m.scale.setScalar(s); m.position.copy(p);
        scene.add(m);
        const h = new THREE.Mesh(hitGeo, hitMat);
        h.position.copy(p); h.userData = { id: l.id };
        scene.add(h); hits.push(h);
      }
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.03, 0.038, 48),
        new THREE.MeshBasicMaterial({ color: color(kindColor.home), transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }),
      );
      const homePos = posById.get("nellore") ?? new THREE.Vector3(...homeXYZ);
      ring.position.copy(homePos); ring.lookAt(homePos.clone().multiplyScalar(2));
      scene.add(ring);

      const arcMat = new THREE.LineBasicMaterial({ color: color(kindColor.illustrative), transparent: true, opacity: 0.55 });
      const pulseGeo = new THREE.SphereGeometry(0.012, 8, 8);
      const pulseMat = new THREE.MeshBasicMaterial({ color: color(kindColor.home) });
      const arcs: { curve: InstanceType<typeof THREE.QuadraticBezierCurve3>; pulse: Mesh; offset: number }[] = [];
      const arcGeos: InstanceType<typeof THREE.BufferGeometry>[] = [];
      locations.filter((l) => l.kind === "illustrative").forEach((l, i) => {
        const a = homePos, b = posById.get(l.id);
        if (!b) return;
        const ctrl = a.clone().add(b).multiplyScalar(0.5).normalize().multiplyScalar(1 + 0.4 * a.angleTo(b) + 0.02);
        const curve = new THREE.QuadraticBezierCurve3(a.clone(), ctrl, b.clone());
        const geo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(48));
        arcGeos.push(geo);
        scene.add(new THREE.Line(geo, arcMat));
        const pulse = new THREE.Mesh(pulseGeo, pulseMat);
        pulse.visible = !reduced;
        scene.add(pulse);
        arcs.push({ curve, pulse, offset: i / 8 });
      });

      // ── controls ──
      const controls = new OrbitControls(camera, canvas);
      controls.enablePan = false;
      controls.enableDamping = !reduced;
      controls.dampingFactor = 0.08;
      controls.minDistance = MIN_D; controls.maxDistance = MAX_D;
      controls.rotateSpeed = 0.6; controls.zoomSpeed = 0.7;
      controls.autoRotate = !reduced; controls.autoRotateSpeed = 0.45;
      const stopAuto = () => { controls.autoRotate = false; };
      controls.addEventListener("start", stopAuto);

      // ── sizing ──
      const resize = () => {
        const w = Math.max(1, el.clientWidth), h = Math.max(1, el.clientHeight);
        renderer.setSize(w, h, false);
        camera.aspect = w / h; camera.updateProjectionMatrix();
        invalidate();
      };
      const ro = new ResizeObserver(resize);

      // ── labels (HTML overlay, projected each render) ──
      const tmp = new THREE.Vector3();
      const place = (div: HTMLDivElement | null, id: string | null) => {
        if (!div) return;
        const p = id ? posById.get(id) : undefined;
        if (!p) { div.style.opacity = "0"; return; }
        tmp.copy(p).project(camera);
        const front = camera.position.dot(p) > 1.0; // facing the camera
        div.style.opacity = front ? "1" : "0";
        div.style.transform = `translate(${(tmp.x * 0.5 + 0.5) * el.clientWidth}px, ${(-tmp.y * 0.5 + 0.5) * el.clientHeight}px) translate(-50%, -190%)`;
      };

      // ── focus animation ──
      let focus: { from: InstanceType<typeof THREE.Vector3>; to: InstanceType<typeof THREE.Vector3>; t: number } | null = null;
      const focusOn = (id: string | null) => {
        const p = id ? posById.get(id) : undefined;
        if (!p) return;
        const d = Math.min(Math.max(camera.position.length(), 2.0), 2.8);
        const to = p.clone().setLength(d);
        if (reduced) { camera.position.copy(to); controls.update(); invalidate(); return; }
        controls.autoRotate = false;
        focus = { from: camera.position.clone(), to, t: 0 };
      };

      // ── render loop with visibility gating ──
      let raf = 0, running = false, onScreen = true, queued = false;
      const render = (now: number) => {
        if (focus) {
          focus.t = Math.min(1, focus.t + 0.04);
          const e = 1 - Math.pow(1 - focus.t, 3);
          camera.position.copy(focus.from).lerp(focus.to, e).setLength(focus.from.length() + (focus.to.length() - focus.from.length()) * e);
          if (focus.t >= 1) focus = null;
        }
        controls.update();
        if (!reduced) {
          const t = now / 1000, k = (t * 0.9) % 1;
          ring.scale.setScalar(1 + k * 1.8);
          (ring.material as InstanceType<typeof THREE.MeshBasicMaterial>).opacity = 0.8 * (1 - k);
          for (const a of arcs) a.pulse.position.copy(a.curve.getPoint(((t * 0.18 + a.offset) % 1)));
        }
        place(homeLabel.current, "nellore");
        const sel = selectedRef.current;
        place(selLabel.current, sel && sel !== "nellore" ? sel : null);
        renderer.render(scene, camera);
      };
      const loop = (now: number) => { if (!running) return; raf = requestAnimationFrame(loop); render(now); };
      function invalidate() {
        if (!reduced || queued || disposed) return;
        queued = true;
        requestAnimationFrame((n) => { queued = false; if (!disposed) render(n); });
      }
      const sync = () => {
        const should = onScreen && !document.hidden;
        if (reduced) { if (should) invalidate(); return; }
        if (should && !running) { running = true; raf = requestAnimationFrame(loop); }
        else if (!should && running) { running = false; cancelAnimationFrame(raf); }
      };
      const io = new IntersectionObserver((entries) => { onScreen = entries.some((e) => e.isIntersecting); sync(); }, { threshold: 0.05 });
      io.observe(el);
      document.addEventListener("visibilitychange", sync);
      if (reduced) controls.addEventListener("change", invalidate);

      // ── picking (tap/click, ignoring drags) ──
      const ray = new THREE.Raycaster();
      const ndc = new THREE.Vector2();
      let down: { x: number; y: number } | null = null;
      const onDown = (e: PointerEvent) => { down = { x: e.clientX, y: e.clientY }; };
      const onUp = (e: PointerEvent) => {
        if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) { down = null; return; }
        down = null;
        const r = canvas.getBoundingClientRect();
        ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        ray.setFromCamera(ndc, camera);
        const hit = ray.intersectObjects([globe, ...hits], false)[0]; // globe first = occlusion of far-side markers
        const id = hit && hit.object !== globe ? (hit.object.userData.id as string) : null;
        cb.current.onSelect(id);
      };
      canvas.addEventListener("pointerdown", onDown);
      canvas.addEventListener("pointerup", onUp);
      const onLost = (e: Event) => { e.preventDefault(); cb.current.onUnavailable("The 3D view lost its graphics context."); };
      canvas.addEventListener("webglcontextlost", onLost);

      api.current = {
        repaint: () => {
          paint(); texture.needsUpdate = true;
          glowUniforms.glow.value = color("--c-secondary");
          markerMats.home.color = color(kindColor.home); markerMats.you.color = color(kindColor.you); markerMats.illustrative.color = color(kindColor.illustrative);
          arcMat.color = color(kindColor.illustrative); pulseMat.color = color(kindColor.home);
          (ring.material as InstanceType<typeof THREE.MeshBasicMaterial>).color = color(kindColor.home);
          invalidate();
        },
        focus: focusOn,
        zoom: (f) => { camera.position.setLength(Math.min(MAX_D, Math.max(MIN_D, camera.position.length() * f))); controls.update(); invalidate(); },
        reset: () => { focus = { from: camera.position.clone(), to: startPos.clone(), t: reduced ? 1 : 0 }; if (reduced) { camera.position.copy(startPos); focus = null; } invalidate(); },
      };

      ro.observe(el);
      resize();
      sync();
      if (selectedRef.current) focusOn(selectedRef.current);

      cleanup = () => {
        running = false; cancelAnimationFrame(raf);
        io.disconnect(); ro.disconnect();
        document.removeEventListener("visibilitychange", sync);
        canvas.removeEventListener("pointerdown", onDown); canvas.removeEventListener("pointerup", onUp);
        canvas.removeEventListener("webglcontextlost", onLost);
        controls.removeEventListener("start", stopAuto); controls.removeEventListener("change", invalidate);
        controls.dispose();
        for (const geo of [globe.geometry, atmosphere.geometry, markerGeo, hitGeo, ring.geometry, pulseGeo, ...arcGeos]) geo.dispose();
        for (const mat of [globe.material, atmosphere.material, hitMat, arcMat, pulseMat, ring.material, markerMats.home, markerMats.you, markerMats.illustrative]) (mat as { dispose(): void }).dispose();
        texture.dispose();
        renderer.dispose();
        renderer.forceContextLoss();
        canvas.remove();
        api.current = null;
      };
    })();

    return () => { disposed = true; cleanup(); };
  }, [locKey]); // eslint-disable-line react-hooks/exhaustive-deps -- `locations` is represented by locKey

  useEffect(() => { api.current?.repaint(); }, [theme]);
  useEffect(() => { if (selectedId) api.current?.focus(selectedId); }, [selectedId]);

  const btn = "focus-ring grid h-11 w-11 place-items-center rounded-full glass-strong text-ink-1 hover:bg-fg/10";
  const sel = locations.find((l) => l.id === selectedId && l.id !== "nellore");
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[560px] select-none">
      <div ref={host} className="absolute inset-0 overflow-hidden rounded-full" />
      <div ref={homeLabel} aria-hidden className="pointer-events-none absolute left-0 top-0 whitespace-nowrap rounded-full bg-secondary px-2.5 py-0.5 text-xs font-bold text-bg opacity-0 transition-opacity">Nellore</div>
      <div ref={selLabel} aria-hidden className="pointer-events-none absolute left-0 top-0 whitespace-nowrap rounded-full border border-fg/25 bg-surface px-2.5 py-0.5 text-xs font-semibold opacity-0 transition-opacity">{sel?.label}</div>
      <div className="absolute bottom-2 right-2 flex flex-col gap-2" role="group" aria-label="Globe zoom controls">
        <button type="button" className={btn} aria-label="Zoom in" onClick={() => api.current?.zoom(0.8)}><Plus className="h-5 w-5" aria-hidden /></button>
        <button type="button" className={btn} aria-label="Zoom out" onClick={() => api.current?.zoom(1.25)}><Minus className="h-5 w-5" aria-hidden /></button>
        <button type="button" className={btn} aria-label="Reset view to Nellore" onClick={() => { api.current?.reset(); onSelect(null); }}><RotateCcw className="h-5 w-5" aria-hidden /></button>
      </div>
    </div>
  );
}
