import { Closing } from "@/components/dom/Closing";
import { Corridor } from "@/components/dom/Corridor";
import { FloorSimulator } from "@/components/dom/FloorSimulator";
import { Hero } from "@/components/dom/Hero";
import { Preloader } from "@/components/dom/Preloader";
import { Telemetry } from "@/components/dom/Telemetry";

export default function Page() {
  return (
    <>
      <Preloader />
      <main id="main">
        <Hero />
        <Corridor />
        <FloorSimulator />
        <Telemetry />
        <Closing />
      </main>
    </>
  );
}
