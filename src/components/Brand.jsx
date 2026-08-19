import { Link } from "react-router-dom";

export function Brand() {
  return (
    <Link className="inline-flex items-center gap-3 rounded-lg focus-visible:outline-offset-4" to="/" aria-label="Focus Forest home">
      <span className="relative block size-9 rounded-xl bg-primary-soft" aria-hidden="true">
        <span className="absolute left-[9px] top-[7px] h-4 w-2.5 -rotate-45 rounded-[100%_0_100%_0] bg-primary" />
        <span className="absolute bottom-[7px] right-[8px] h-4 w-2.5 rotate-45 rounded-[0_100%_0_100%] bg-primary-strong" />
      </span>
      <span className="text-base font-bold tracking-tight text-foreground">Focus Forest</span>
    </Link>
  );
}
