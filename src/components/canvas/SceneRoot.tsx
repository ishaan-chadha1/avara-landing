"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { Component, type ReactNode, useEffect, useState } from "react";
import { loading } from "@/lib/loading";
import { useSceneStore } from "@/store/useSceneStore";

const SceneCanvas = dynamic(() => import("./SceneCanvas").then((m) => ((loading.code = 1), m)), { ssr: false });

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
