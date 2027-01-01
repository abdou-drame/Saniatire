import { BrandMark } from "@/components/brand/brand-logo";
import { structureInitials } from "@/lib/structure-identity";
import { cn } from "@/lib/utils";

/** Signe d'une clinique sans logo : ses initiales. Décoratif, le nom est écrit à côté. */
export function StructureMark({ name, className }: { name?: string | null; className?: string }) {
  const initials = name ? structureInitials(name) : "";
  if (!initials) return <BrandMark className={className} />;

  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent3-dark font-heading text-sm font-semibold text-white",
        className,
      )}
    >
      {initials}
    </span>
  );
}
