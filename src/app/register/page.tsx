import { RegisterForm } from "./register-form";

export const metadata = { title: "Create your account" };

function ApertureIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="12" cy="12" r="9.5" />
      <path d="m14.3 8.5 4.9-.4M9.7 8.5 12 3M7.2 12 4.5 16.5M9.7 15.5l-3.6 3.3M14.3 15.5 12 21M16.8 12l2.7 4.5" />
    </svg>
  );
}

export default function RegisterPage() {
  return (
    <main className="relative flex flex-1 items-center justify-center overflow-hidden bg-slate-50 px-4 py-12 dark:bg-slate-950">
      {/* Soft decorative glow behind the card */}
      <div className="pointer-events-none absolute -top-32 left-1/2 size-[36rem] -translate-x-1/2 rounded-full bg-indigo-400/20 blur-3xl dark:bg-indigo-600/20" />
      <div className="pointer-events-none absolute -bottom-40 right-0 size-[28rem] rounded-full bg-fuchsia-400/15 blur-3xl dark:bg-fuchsia-600/15" />

      <div className="relative w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <span className="mb-5 flex size-12 items-center justify-center rounded-2xl bg-linear-to-br from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-600/30">
            <ApertureIcon className="size-6" />
          </span>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Create your account
          </h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Register to view and select your photos.
          </p>
        </div>

        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-8 dark:border-slate-800 dark:bg-slate-900/60 dark:shadow-black/30">
          <RegisterForm />
        </div>
      </div>
    </main>
  );
}
