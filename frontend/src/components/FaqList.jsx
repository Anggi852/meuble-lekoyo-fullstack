export default function FaqList({ items = [] }) {
  if (!items.length) return null;

  return (
    <dl className="grid grid-cols-1 gap-x-12 gap-y-8 sm:grid-cols-2">
      {items.map((item, idx) => {
        const question = item.q || item.question || '';
        const answer = item.a || item.answer || '';

        return (
          <div
            key={item.id ?? idx}
            className="border-t border-[#1B130D]/15 pt-4"
          >
            <dt className="font-heading text-lg font-semibold leading-snug text-[#1B130D]">
              {question}
            </dt>
            <dd className="mt-2 text-sm leading-relaxed text-[#5C4E43]">
              {answer}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}