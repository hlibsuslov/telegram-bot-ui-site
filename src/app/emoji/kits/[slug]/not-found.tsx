import Link from "next/link";

export default function KitNotFound() {
  return (
    <section className="tg-glass rounded-3xl p-6">
      <h1 className="text-xl font-semibold">Emoji kit not found</h1>
      <p className="tg-hint mt-2 text-sm">This kit is not in the catalog. Browse the kits that are.</p>
      <Link href="/emoji/kits" className="tg-accent mt-3 inline-block underline">Back to Emoji kits</Link>
    </section>
  );
}
