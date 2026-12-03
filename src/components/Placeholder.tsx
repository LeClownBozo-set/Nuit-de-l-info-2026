interface PlaceholderProps {
  title: string;
  owner: string;
  children?: React.ReactNode;
}

/** Page en construction : remplacée par le propriétaire du périmètre. */
export function Placeholder({ title, owner, children }: Readonly<PlaceholderProps>) {
  return (
    <section className="rounded-lg border border-dashed border-[var(--line)] p-6">
      <h1 className="text-3xl font-extrabold">{title}</h1>
      <p className="mt-2 text-[var(--mute)]">En construction ({owner}).</p>
      {children}
    </section>
  );
}
