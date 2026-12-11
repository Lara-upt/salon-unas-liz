export function Stamps({ stamps, target }: { stamps: number; target: number }) {
  return (
    <div className="grid grid-cols-6 gap-2" aria-label={`${stamps} de ${target - 1} sellos`}>
      {Array.from({ length: target }, (_, i) => {
        const isGift = i === target - 1;
        const filled = i < stamps;
        return (
          <div
            key={i}
            className={`flex aspect-square items-center justify-center rounded-full border-2 text-lg ${
              filled
                ? "border-rose-600 bg-rose-600 text-white"
                : isGift
                  ? "border-dashed border-amber-400 bg-amber-50"
                  : "border-rose-200 bg-white text-rose-200"
            }`}
          >
            {isGift ? "🎁" : filled ? "💅" : i + 1}
          </div>
        );
      })}
    </div>
  );
}
