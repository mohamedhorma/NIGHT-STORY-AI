import { Settings2 } from "lucide-react";

/** Explicit "configuration required" state — never fake a working integration. */
export function ConfigRequired({ service, vars, children }: { service: string; vars: string[]; children?: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-amber-400/30 bg-amber-500/[0.07] p-5" role="status">
      <div className="flex items-start gap-3">
        <span className="rounded-lg bg-amber-500/15 p-2 text-amber-300">
          <Settings2 className="h-5 w-5" />
        </span>
        <div className="text-sm">
          <p className="font-semibold text-amber-100">Configuration required — {service}</p>
          <p className="mt-1 text-amber-100/80">
            This feature is built and ready, but the server is missing:{" "}
            {vars.map((v, i) => (
              <span key={v}>
                <code className="well rounded px-1.5 py-0.5 font-mono text-xs">{v}</code>
                {i < vars.length - 1 ? ", " : ""}
              </span>
            ))}
            . Add it to <code className="font-mono text-xs">.env.local</code> (or Vercel env vars) and redeploy. See README.
          </p>
          {children && <div className="mt-2 text-amber-100/80">{children}</div>}
        </div>
      </div>
    </div>
  );
}
