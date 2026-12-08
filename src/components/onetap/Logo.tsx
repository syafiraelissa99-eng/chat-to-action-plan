export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <span className="grid size-8 place-items-center rounded-xl bg-gradient-primary shadow-soft">
        <span className="grid size-4 place-items-center rounded-full border-[2.5px] border-primary-foreground">
          <span className="size-1.5 rounded-full bg-primary-foreground" />
        </span>
      </span>
      <span className="text-lg font-bold tracking-tight">OneTap</span>
    </span>
  );
}
