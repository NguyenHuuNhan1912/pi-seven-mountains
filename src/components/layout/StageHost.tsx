"use client";

import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { MarkerLayer } from "@/features/map/MarkerLayer";
import { useExperience, type Quality } from "@/stores/experience";

const Stage = dynamic(() => import("@/three/scenes/Stage"), { ssr: false });

function detect(): Quality | null {
  const asked = new URLSearchParams(window.location.search).get("quality");
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2");
  if (!gl) return null;
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const gpu = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  if (asked === "low" || asked === "medium" || asked === "high") return asked;
  if (/swiftshader|llvmpipe|basic render/i.test(gpu)) return "low";
  const cores = navigator.hardwareConcurrency ?? 4;
  const touch = window.matchMedia("(pointer: coarse)").matches;
  const width = Math.min(window.innerWidth, window.innerHeight);
  if (touch && width < 700) return "low";
  if (touch || cores <= 4 || window.innerWidth < 1100 || /intel/i.test(gpu)) return "medium";
  return "high";
}

/** Fixed backdrop shared by every page, so the camera can fly from one page to the next. */
export function StageHost() {
  const status = useExperience((s) => s.status);
  const onStage = useExperience((s) => s.onStage);
  const t = useTranslations("common");

  useEffect(() => {
    if (!onStage || useExperience.getState().status !== "pending") return;
    // The page becomes readable first; the scene loads once it is needed and the main thread is quiet.
    const start = () => {
      const quality = detect();
      useExperience.getState().set(quality ? { quality, status: "loading" } : { status: "unsupported" });
    };
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(start, { timeout: 1200 });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(start, 200);
    return () => clearTimeout(id);
  }, [onStage]);

  const running = status === "loading" || status === "ready";
  return (
    <>
      <div data-stage={status} className="stage-poster fixed inset-0 z-0" aria-hidden="true">
        {running && <div className={`absolute inset-0 transition-opacity duration-[1600ms] ease-land ${status === "ready" ? "opacity-100" : "opacity-0"}`}><Stage /></div>}
      </div>
      {status === "loading" && onStage && (
        <p role="status" className="pointer-events-none fixed right-[clamp(1.25rem,4.2vw,5rem)] top-28 z-30 flex items-center gap-3 text-small text-ink-soft">
          <span className="relative block h-px w-16 overflow-hidden bg-line"><span className="loading-bar absolute inset-y-0 left-0 w-1/2 bg-jade" /></span>
          {t("loading")}
        </p>
      )}
      {status === "unsupported" && <p role="status" className="sr-only">{t("noWebgl")}</p>}
      <MarkerLayer />
    </>
  );
}
