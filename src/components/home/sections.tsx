"use client";

import { useT } from "@/components/i18n/provider";

import { CityNight, MountainSunset, OceanDusk, PineForest } from "./scenes";

const features = [
  {
    id: "private",
    icon: "M12 2l8 3v6c0 5-3.4 9.4-8 11-4.6-1.6-8-6-8-11V5l8-3Z",
  },
  {
    id: "pick",
    icon: "M12 21s-7-4.6-9.5-9A5.5 5.5 0 0 1 12 6a5.5 5.5 0 0 1 9.5 6c-2.5 4.4-9.5 9-9.5 9Z",
  },
  { id: "download", icon: "M12 3v12m0 0 4-4m-4 4-4-4M4 20h16" },
] as const;

function Tile({
  children,
  className = "",
  delay = "0s",
}: {
  children: React.ReactNode;
  className?: string;
  delay?: string;
}) {
  return (
    <div
      style={{ animationDelay: delay }}
      className={`motion-safe:animate-float rounded-2xl bg-white p-1.5 shadow-xl shadow-slate-900/15 ring-1 ring-slate-900/5 dark:bg-slate-800 dark:shadow-black/40 ${className}`}
    >
      <div className="h-full w-full overflow-hidden rounded-xl">{children}</div>
    </div>
  );
}

export function Collage() {
  const { home: t } = useT();
  return (
    <div
      aria-label={t.samples}
      className="relative mx-auto grid w-full max-w-md grid-cols-2 gap-4 sm:gap-5"
    >
      <div className="space-y-4 sm:space-y-5">
        <Tile className="aspect-[3/4]" delay="0s">
          <MountainSunset
            title={t.scenes.mountains}
            className="h-full w-full"
          />
        </Tile>
        <Tile className="aspect-[4/3]" delay="1.2s">
          <OceanDusk title={t.scenes.ocean} className="h-full w-full" />
        </Tile>
      </div>
      <div className="mt-10 space-y-4 sm:mt-14 sm:space-y-5">
        <Tile className="aspect-[4/3]" delay="0.6s">
          <CityNight title={t.scenes.city} className="h-full w-full" />
        </Tile>
        <Tile className="aspect-[3/4]" delay="1.8s">
          <PineForest title={t.scenes.forest} className="h-full w-full" />
        </Tile>
      </div>

      {/* Floating badges */}
      <div className="absolute -left-4 top-[46%] hidden rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 shadow-lg ring-1 ring-slate-900/5 sm:flex sm:items-center sm:gap-2 dark:bg-slate-800 dark:text-slate-100">
        <span className="text-rose-500">♥</span> {t.favorites}
      </div>
      <div className="absolute -right-3 bottom-6 hidden rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 shadow-lg ring-1 ring-slate-900/5 sm:flex sm:items-center sm:gap-2 dark:bg-slate-800 dark:text-slate-100">
        <span className="text-emerald-500">✓</span> {t.editsReady}
      </div>
    </div>
  );
}

export function Features() {
  const { home: t } = useT();
  return (
    <>
      <section className="relative mx-auto grid w-full max-w-6xl gap-4 px-6 pb-8 pt-6 sm:grid-cols-3">
        {features.map((f) => (
          <div
            key={f.id}
            className="rounded-2xl border border-slate-200/80 bg-white/70 p-5 backdrop-blur dark:border-slate-800 dark:bg-slate-900/50"
          >
            <span className="mb-3 flex size-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
              <svg
                aria-hidden
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.75}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-5"
              >
                <path d={f.icon} />
              </svg>
            </span>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              {t.features[f.id].title}
            </h2>
            <p className="mt-1 text-sm leading-6 text-slate-500 dark:text-slate-400">
              {t.features[f.id].text}
            </p>
          </div>
        ))}
      </section>

      <footer className="relative py-6 text-center text-xs text-slate-400 dark:text-slate-500">
        {t.footer}
      </footer>
    </>
  );
}
