/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";

/**
 * Soft gradient glow behind the app. Cheap by design: 3 blurred blobs, animation disabled for reduced motion
 * (global rule) and on small screens, opacity driven by the theme (--mesh-opacity).
 */
export function MeshBackground({ intense = false }: { intense?: boolean }) {
  const style = { opacity: intense ? "calc(var(--mesh-opacity) * 1.8)" : "var(--mesh-opacity)" };
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-bg">
      <div style={style} className="absolute -left-32 -top-32 h-[480px] w-[480px] rounded-full bg-primary blur-[80px] md:motion-safe:animate-mesh" />
      <div style={{ ...style, animationDelay: "-7s" }} className="absolute right-[-120px] top-1/3 h-[420px] w-[420px] rounded-full bg-violet blur-[80px] md:motion-safe:animate-mesh" />
      <div style={{ ...style, animationDelay: "-14s" }} className="absolute bottom-[-160px] left-1/3 h-[440px] w-[440px] rounded-full bg-secondary blur-[90px] md:motion-safe:animate-mesh" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,transparent,rgb(var(--c-bg)/0.7))]" />
    </div>
  );
}
