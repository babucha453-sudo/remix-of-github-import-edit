// Shown in place of a booking form while online requests are switched off.
export function CallToBook({ name, phone, className }: { name: string; phone?: string | null; className?: string }) {
  return (
    <div className={`p-6 text-center ${className ?? ''}`}>
      <h3 className="text-lg font-semibold mb-2">Call to book</h3>
      <p className="text-sm text-muted-foreground">
        Online appointment requests are paused for now. Please phone the office to book with {name}.
      </p>
      {phone && <a className="mt-4 inline-block rounded-full bg-foreground px-5 py-2 text-sm font-semibold text-background" href={`tel:${phone.replace(/[^\d+]/g, '')}`}>Call {phone}</a>}
    </div>
  );
}
