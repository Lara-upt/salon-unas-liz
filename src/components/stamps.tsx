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
                ? "border-bosque bg-bosque text-crema"
                : isGift
                  ? "border-dashed border-oro bg-arena"
                  : "border-beige bg-crema text-beige"
            }`}
          >
            {isGift ? "🎁" : filled ? "💅" : i + 1}
          </div>
        );
      })}
    </div>
  );
}
