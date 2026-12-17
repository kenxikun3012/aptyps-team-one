import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden">
      <nav className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6 lg:px-8">
        <Link href="/" className="flex items-center gap-3" aria-label="HerIdea home">
          <span className="grid h-10 w-10 place-items-center rounded-2xl bg-[#142d4e] text-lg font-bold text-white">H</span>
          <span className="text-xl font-bold tracking-tight text-[#142d4e]">HerIdea</span>
        </Link>
        <div className="hidden items-center gap-8 text-sm font-medium text-slate-600 md:flex">
          <a href="#community" className="transition hover:text-[#142d4e]">Community</a>
          <a href="#academy" className="transition hover:text-[#142d4e]">Academy</a>
          <a href="#opportunity" className="transition hover:text-[#142d4e]">Opportunity</a>
        </div>
        <a href="#join" className="rounded-full bg-[#142d4e] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1c4777]">Join HerIdea</a>
      </nav>

      <section className="mx-auto grid w-full max-w-6xl gap-12 px-6 pb-20 pt-16 lg:grid-cols-[1.05fr_.95fr] lg:items-center lg:px-8 lg:pb-28 lg:pt-24">
        <div>
          <p className="mb-5 inline-flex rounded-full bg-[#e8f1f7] px-4 py-2 text-sm font-semibold text-[#1c5b7d]">A community for women who are ready to grow</p>
          <h1 className="max-w-3xl text-5xl font-bold leading-[1.05] tracking-[-0.04em] text-[#142d4e] sm:text-6xl">Turn hidden skills into <span className="text-[#d77b5d]">opportunities.</span></h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">Learn from professionals, find your people, build proof of what you can do, and take your next step with confidence.</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a id="join" href="#community" className="rounded-full bg-[#d77b5d] px-6 py-3.5 text-center font-semibold text-white transition hover:bg-[#c6674d]">Start your journey</a>
            <a href="#academy" className="rounded-full border border-[#b8c8d4] px-6 py-3.5 text-center font-semibold text-[#142d4e] transition hover:border-[#142d4e]">Explore the Academy</a>
          </div>
        </div>
        <div className="relative rounded-[2.5rem] bg-[#e8f1f7] p-6 sm:p-10">
          <div className="absolute -right-4 -top-5 rounded-2xl bg-white px-4 py-3 shadow-lg shadow-slate-300/40"><p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Your progress</p><p className="mt-1 text-2xl font-bold text-[#142d4e]">Growing steadily ✨</p></div>
          <div className="rounded-[2rem] bg-[#142d4e] p-7 text-white shadow-2xl shadow-[#142d4e]/20 sm:p-9">
            <p className="text-sm font-medium text-[#b9d6e4]">A small step can open a new door.</p>
            <p className="mt-10 max-w-sm text-3xl font-semibold leading-tight">“I already had the skill. HerIdea helped me see what I could do with it.”</p>
            <div className="mt-12 flex items-center gap-3 border-t border-white/15 pt-5"><span className="grid h-10 w-10 place-items-center rounded-full bg-[#d77b5d] font-bold">T</span><div><p className="font-semibold">Thandar</p><p className="text-sm text-[#b9d6e4]">Home-based food entrepreneur</p></div></div>
          </div>
        </div>
      </section>

      <section className="border-y border-slate-200 bg-white" id="community">
        <div className="mx-auto grid w-full max-w-6xl gap-5 px-6 py-12 sm:grid-cols-3 lg:px-8">
          {[["01", "Community", "Connect with women who understand your journey."], ["02", "Academy", "Learn practical skills from experienced professionals."], ["03", "Opportunity", "Show your work and discover what is next."]].map(([number, title, description]) => <article key={title} className="rounded-3xl bg-[#f8fafb] p-6"><span className="text-sm font-bold text-[#d77b5d]">{number}</span><h2 className="mt-7 text-2xl font-bold text-[#142d4e]">{title}</h2><p className="mt-3 leading-7 text-slate-600">{description}</p></article>)}
        </div>
      </section>

      <section id="academy" className="mx-auto grid w-full max-w-6xl gap-10 px-6 py-20 lg:grid-cols-[.8fr_1.2fr] lg:px-8">
        <div><p className="text-sm font-bold uppercase tracking-[.18em] text-[#d77b5d]">Built around you</p><h2 className="mt-4 text-4xl font-bold tracking-tight text-[#142d4e]">Your skills deserve a place to grow.</h2><p className="mt-5 leading-8 text-slate-600">Whether you are learning between responsibilities or preparing for your next career move, HerIdea brings the right support into one welcoming space.</p></div>
        <div id="opportunity" className="grid gap-4 sm:grid-cols-2"><div className="rounded-3xl bg-[#f5eee9] p-7"><p className="text-3xl">☕</p><h3 className="mt-8 text-xl font-bold text-[#142d4e]">Her Café</h3><p className="mt-2 leading-7 text-slate-600">A safe place to share, ask, listen and encourage.</p></div><div className="rounded-3xl bg-[#e8f1f7] p-7"><p className="text-3xl">✦</p><h3 className="mt-8 text-xl font-bold text-[#142d4e]">Skill portfolio</h3><p className="mt-2 leading-7 text-slate-600">Show practical work, completed projects and progress.</p></div></div>
      </section>

      <footer className="bg-[#142d4e] px-6 py-8 text-center text-sm text-[#b9d6e4]">HerIdea · Learn from her. Grow with her. Empower each other.</footer>
    </main>
  );
}
