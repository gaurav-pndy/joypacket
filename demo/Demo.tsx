import { useEffect, useState } from "react";
import PetDemo from "./PetDemo";
import WishStarDemo from "./WishStarDemo";

const TABS = [
  { id: "pixel-pet", label: "Pixel Pet", n: "01" },
  { id: "wish-star", label: "Wish Star", n: "02" },
] as const;
type Tab = (typeof TABS)[number]["id"];

const fromHash = (): Tab =>
  window.location.hash.replace("#", "") === "wish-star"
    ? "wish-star"
    : "pixel-pet";

export default function Demo() {
  const [tab, setTab] = useState<Tab>(fromHash);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onHash = () => setTab(fromHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const choose = (id: Tab) => {
    setTab(id);
    window.history.replaceState(null, "", `#${id}`);
  };

  const copyInstall = async () => {
    try {
      await navigator.clipboard.writeText("npm install joypacket");
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="app">
      <header className="bar">
        <a
          className="brand"
          href="#pixel-pet"
          onClick={() => choose("pixel-pet")}
        >
          {/* <svg viewBox="0 0 7 7" width="16" height="16" aria-hidden="true" shapeRendering="crispEdges">
            <path d="M3 0h1v2h2v1H4v1h2v1H4v2H3V5H1V4h2V3H1V2h2z" fill="currentColor" />
          </svg> */}
          joypacket
        </a>

        <nav className="tabs" aria-label="Components">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-current={tab === t.id ? "page" : undefined}
              onClick={() => choose(t.id)}
            >
              <i>{t.n}</i>
              {t.label}
            </button>
          ))}
        </nav>

        <div className="bar__end">
          <button
            type="button"
            className="install"
            onClick={copyInstall}
            title="Copy install command"
          >
            <span>$</span> npm i joypacket{" "}
            <em>{copied ? "copied ✓" : "copy"}</em>
          </button>
          <a
            className="gh"
            href="https://github.com/gaurav-pndy/joypacket"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub ↗
          </a>
          <a
            className="gh"
            href="https://www.npmjs.com/package/joypacket"
            target="_blank"
            rel="noopener noreferrer"
          >
            npm ↗
          </a>
        </div>
      </header>

      <main key={tab}>
        {tab === "pixel-pet" ? <PetDemo /> : <WishStarDemo />}
      </main>
    </div>
  );
}
