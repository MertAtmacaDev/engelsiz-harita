export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-4 px-4 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Engelsiz Harita</h1>
      <p className="text-lg leading-8 text-zinc-700 dark:text-zinc-300">
        Kaldırımdaki engelleri fotoğraf ve konumla haritada işaretleyin,
        topluluk doğrulasın, belediyeye hazır şikâyet metni oluşturun.
      </p>
      <p className="text-base text-zinc-700 dark:text-zinc-300">
        Harita çok yakında burada olacak.
      </p>
    </main>
  );
}
