export default function MonthSection({ month }) {
  const hasBuild = month.build && month.build.length > 0;
  const hasActivity = month.activity && month.activity.length > 0;

  const List = ({ items, dotClass }) => (
    <ul className="space-y-1.5">
      {items.map((text) => (
        <li key={text} className="flex gap-2.5 text-sm text-gray-700 leading-relaxed">
          <span className={`mt-[7px] w-1.5 h-1.5 rounded-full shrink-0 ${dotClass}`} />
          <span>{text}</span>
        </li>
      ))}
    </ul>
  );

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <h2 className="text-lg font-bold text-gray-900 leading-tight">{month.month}</h2>
      <p className="text-sm font-medium text-green-800 mt-0.5">{month.headline}</p>

      {hasBuild && (
        <div className="mt-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-green-700 mb-2">
            Product &amp; build changes
          </p>
          <List items={month.build} dotClass="bg-green-600" />
        </div>
      )}

      {hasActivity && (
        <div className="mt-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-500 mb-2">
            Activity &amp; data
          </p>
          <List items={month.activity} dotClass="bg-gray-300" />
        </div>
      )}

      {month.empty && (
        <p className="mt-3 text-xs italic text-gray-400 leading-relaxed">{month.empty}</p>
      )}
    </section>
  );
}