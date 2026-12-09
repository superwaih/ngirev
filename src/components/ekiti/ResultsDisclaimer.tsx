import { ShieldAlert } from 'lucide-react';

export default function ResultsDisclaimer() {
  return (
    <div className="mt-8 rounded-2xl border border-amber-500/30 bg-amber-500/[0.06] p-4 sm:p-5 flex items-start gap-3.5">
      <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-amber-500/15">
        <ShieldAlert size={17} className="text-amber-600 dark:text-amber-400" />
      </div>
      <div>
        <p className="text-sm font-bold text-primary mb-1">Disclaimer</p>
        <p className="text-xs sm:text-[13px] text-muted leading-relaxed">
          Collation for the Ekiti State election is complete and the result has been officially declared by INEC.
          The figures shown here are the final declared totals, reconciled against polling-unit sheets uploaded to the
          INEC IReV portal. NGelectionpolls is not a results authority. We publish results that INEC has released alongside
          what was submitted by our eyewitness reporters and monitors at polling units. If results are tampered with, our
          system is built to detect it and flag what changed — giving you a way to cross-check that the final numbers INEC
          announced match what was actually counted at the polling units.
        </p>
      </div>
    </div>
  );
}
