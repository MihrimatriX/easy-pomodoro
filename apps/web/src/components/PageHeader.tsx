type PageHeaderProps = {
  title: string;
  subtitle?: string;
  /** Small line above the title, phones only (the sidebar shows it on desktop). */
  eyebrow?: string;
  /** Show the subtitle on phones too (default: desktop only, to save height). */
  subtitleOnMobile?: boolean;
};

/** One header for every page: same type, spacing and alignment as its content. */
export function PageHeader({
  title,
  subtitle,
  eyebrow,
  subtitleOnMobile = false,
}: PageHeaderProps) {
  return (
    <header className="page-header">
      {eyebrow && <p className="page-eyebrow mobile-only">{eyebrow}</p>}
      <h1 className="page-title text-foreground">{title}</h1>
      {subtitle && (
        <p className={`page-sub ${subtitleOnMobile ? "" : "lg-only"}`}>
          {subtitle}
        </p>
      )}
    </header>
  );
}
