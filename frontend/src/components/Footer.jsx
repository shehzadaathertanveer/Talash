import { Link } from 'react-router-dom';

const YEAR = new Date().getFullYear();

const Footer = () => (
  <footer className="border-t-[1.5px] border-ink bg-ink text-paper">
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12">
      <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="font-mono text-[10px] font-medium tracking-[0.22em] text-vermilion uppercase">
            TALASH · Est. for the curious
          </p>
          <p className="mt-3 font-display text-3xl leading-[1.05] font-bold tracking-tight text-cream sm:text-4xl">
            Where your <em className="text-vermilion">Talash</em> ends.
          </p>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-paper/60">
            Real places from OpenStreetMap and people around you — searched by keyword, pinned on
            the map, rated by the neighbourhood.
          </p>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-10">
          <div>
            <p className="font-mono text-[10px] tracking-[0.2em] text-paper/45 uppercase">Find</p>
            <div className="mt-2.5 flex flex-col items-start gap-2 text-sm">
              <Link to="/" className="text-paper/80 transition hover:text-cream hover:underline">
                Explore nearby
              </Link>
              <Link
                to="/places/new"
                className="text-paper/80 transition hover:text-cream hover:underline"
              >
                Add a place
              </Link>
              <Link
                to="/register"
                className="text-paper/80 transition hover:text-cream hover:underline"
              >
                Create an account
              </Link>
            </div>
          </div>
          <div className="max-w-xs">
            <p className="font-mono text-[10px] tracking-[0.2em] text-paper/45 uppercase">
              Free &amp; open
            </p>
            <p className="mt-2.5 text-xs leading-relaxed text-paper/55">
              Map tiles &copy; Esri &amp; OpenStreetMap contributors. Place data from OpenStreetMap.
              No paid APIs, no ads, no tracking.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-9 flex flex-col gap-2 border-t border-paper/15 pt-5 font-mono text-[10px] tracking-[0.12em] text-paper/40 uppercase sm:flex-row sm:items-center sm:justify-between">
        <span>&copy; {YEAR} TALASH</span>
        <span>Made for finding what is nearby</span>
      </div>
    </div>
  </footer>
);

export default Footer;
