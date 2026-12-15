import Link from "next/link";

export default function LivePresidentialCard() {
  return (
    <div className="flex h-full flex-col justify-between rounded-2xl border border-emerald-200 bg-emerald-50/60 p-6 md:p-8">
      <div>
        <span className="inline-flex rounded-full bg-white px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-emerald-800">
          Live count
        </span>
        <h3 className="mt-3 text-xl font-bold text-text-primary md:text-2xl">
          Live presidential result
        </h3>
        <p className="mt-2 text-body-sm text-text-secondary">
          State totals on the national map. Open a state to see each local
          government, on the map and in the panel.
        </p>
      </div>
      <Link
        href="/civic/live"
        className="mt-5 inline-flex w-fit items-center gap-2 rounded-xl bg-primary-container px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary"
      >
        Open live result
        <span aria-hidden>→</span>
      </Link>
    </div>
  );
}
