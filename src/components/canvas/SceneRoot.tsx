"use client";

import gsap from "gsap";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { Component, type ReactNode, useEffect, useState } from "react";
import { useSceneStore } from "@/store/useSceneStore";

const SceneCanvas = dynamic(() => import("./SceneCanvas"), { ssr: false });

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    useSceneStore.getState().set({ compiled: true });
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** The one canvas. It lives in the layout and is never unmounted. Without WebGL the page still
 *  reads in full over a still daylight gradient. */
export function SceneRoot() {
  const text = usePathname() === "/privacy";
  const drawer = useSceneStore((s) => s.drawer);
  const compiled = useSceneStore((s) => s.compiled);
  const [webgl, setWebgl] = useState(false);
  useEffect(() => {
    const ctx = document.createElement("canvas").getContext("webgl2");
    if (!ctx) useSceneStore.getState().set({ compiled: true });
    ctx?.getExtension("WEBGL_lose_context")?.loseContext();
    setWebgl(Boolean(ctx));
  }, []);
  // The words are readable from the first paint. The room comes into focus behind them once every shader
  // is compiled, and nothing waits for it: a slow or stuck driver costs the view, never the page.
  useEffect(() => {
    if (!compiled) return;
    const { rail, set } = useSceneStore.getState();
    const moved = window.scrollY > 40 || matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (moved) rail.reveal = 1;
    else gsap.fromTo(rail, { reveal: 0 }, { reveal: 1, duration: 1.8, ease: "power3.out" });
    set({ revealed: true });
  }, [compiled]);
  return (
    <div className="scene" data-defocus={drawer} data-ready={compiled} aria-hidden="true">
      {webgl && !text && (
        <Boundary>
          <SceneCanvas />
        </Boundary>
      )}
    </div>
  );
}
