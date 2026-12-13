import { TicketCard } from "../components/TicketCard.jsx";

const CATEGORIES = ["concert", "theatre", "sports", "conference", "other"];

function makePreviewEvents(category) {
  const future = new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString();
  const past = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
  const code = category.slice(0, 3).toUpperCase();

  return [
    {
      id: `${category}-normal`,
      label: "Normal",
      eventCode: `${code}-101`,
      name: `Sample ${category} Headline Show`,
      venue: "Main Arena, Mumbai",
      category,
      startsAt: future,
      ticketPrice: 150000,
      seatsAvailable: 65,
    },
    {
      id: `${category}-low`,
      label: "Low seats",
      eventCode: `${code}-102`,
      name: `Limited ${category} Night`,
      venue: "Studio Hall, Bengaluru",
      category,
      startsAt: future,
      ticketPrice: 95000,
      seatsAvailable: 4,
    },
    {
      id: `${category}-soldout`,
      label: "Sold out",
      eventCode: `${code}-103`,
      name: `Sold Out ${category} Gala`,
      venue: "Grand Dome, Delhi",
      category,
      startsAt: future,
      ticketPrice: 200000,
      seatsAvailable: 0,
    },
    {
      id: `${category}-started`,
      label: "Started",
      eventCode: `${code}-104`,
      name: `Started ${category} Matinee`,
      venue: "City Stage, Pune",
      category,
      startsAt: past,
      ticketPrice: 80000,
      seatsAvailable: 20,
    },
  ];
}

/**
 * Dev-only visual QA matrix (/dev/cards) showing all 5 categories
 * across normal, low-seats, sold-out, and started states.
 */
export function DevCardsPage() {
  return (
    <main className="mx-auto max-w-[1240px] px-4 sm:px-6 py-10 space-y-12">
      <div>
        <p className="font-mono text-xs font-bold uppercase tracking-widest text-ink-600 dark:text-paper-300">
          Dev Preview · Toggle Sun/Moon in Navbar for After Hours
        </p>
        <h1 className="mt-1 font-display text-4xl font-extrabold">
          Ticket Card Theme Matrix
        </h1>
      </div>

      {CATEGORIES.map((category) => (
        <section key={category} className="space-y-4">
          <h2 className="font-display text-2xl font-extrabold uppercase tracking-wide">
            {category}
          </h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {makePreviewEvents(category).map((ev) => (
              <div key={ev.id} className="space-y-1.5">
                <p className="font-mono text-xs font-bold uppercase text-ink-600 dark:text-paper-300">
                  {ev.label}
                </p>
                <TicketCard event={ev} onBook={() => {}} />
              </div>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
