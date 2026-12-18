/** Fila de sellos. Los llenos muestran la ilustración; el último lugar es el regalo. */
export function Stamps({ stamps, target, icon = "esmalte" }: { stamps: number; target: number; icon?: "esmalte" | "manicura" | "pedicura" }) {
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
                ? "border-bosque bg-crema shadow-[inset_0_0_0_2px_#1f3a2c]"
                : isGift
                  ? "border-dashed border-oro bg-arena"
                  : "border-beige bg-crema/60 text-beige"
            }`}
          >
            {isGift || filled ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`/ilustraciones/${isGift ? "regalo" : icon}.svg`} alt="" className="h-3/5 w-3/5" />
            ) : (
              i + 1
            )}
          </div>
        );
      })}
    </div>
  );
}
