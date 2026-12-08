const principles = [
  {
    title: "Clarity over clutter",
    body: "Every screen answers one question well. We remove more than we add.",
  },
  {
    title: "One source of truth",
    body: "Products, stock, orders and customers share a single model, so numbers always agree.",
  },
  {
    title: "Built for operators",
    body: "Designed for the people who run the business day to day — not for a demo reel.",
  },
]

export function About() {
  return (
    <section id="about" aria-labelledby="about-title" className="scroll-mt-20 bg-navy py-20 text-navy-foreground md:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <p className="text-sm font-semibold text-sidebar-primary">About Merivo</p>
            <h2 id="about-title" className="mt-3 text-3xl font-bold text-balance md:text-4xl">
              Software for businesses that have outgrown spreadsheets.
            </h2>
          </div>
          <div className="flex flex-col gap-4 leading-relaxed text-navy-muted">
            <p>
              Growing businesses tend to run on a patchwork of spreadsheets,
              inboxes and disconnected tools. Merivo replaces that patchwork with a
              single operational workspace where every order, product and
              customer is connected.
            </p>
            <p>
              Merivo is currently in early development. The demo workspace lets
              you explore the full product with sample data that stays in your
              browser.
            </p>
          </div>
        </div>
        <ul className="mt-14 grid gap-px overflow-hidden rounded-xl bg-sidebar-border md:grid-cols-3">
          {principles.map((p) => (
            <li key={p.title} className="bg-navy p-6 md:p-8">
              <h3 className="text-lg font-semibold">{p.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-navy-muted">{p.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
