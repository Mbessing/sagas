export function SiteFooter() {
  return (
    <footer className="border-t pb-28">
      <div className="shell gutter flex flex-col gap-3 py-10 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="display text-4xl">Sagas</p>
          <p className="mt-2 text-sm text-muted-foreground">Complete one-night adventures in a box. Made in Denmark.</p>
        </div>
        <p className="label text-muted-foreground">Draft site · working name · 2026</p>
      </div>
    </footer>
  );
}
