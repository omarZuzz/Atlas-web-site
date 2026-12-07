import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="font-serif text-5xl text-navy">404</h1>
      <Link href="/" className="optical-center rounded-pill bg-navy px-6 py-3 font-bold text-white">
        Volver al inicio
      </Link>
    </main>
  );
}
