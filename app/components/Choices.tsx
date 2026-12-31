/** Pulsanti a scelta singola: radio nativi, quindi vanno anche con le frecce. */
export function Choices<T extends string>({ name, legend, list, current, label, pick }: { name: string; legend: string; list: readonly T[]; current: T; label(v: T): string; pick(v: T): void }) {
  return (
    <fieldset>
      <legend className="mb-2 font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {list.map((v) => (
          <label key={v} className="chip choice flex items-center">
            <input type="radio" name={name} className="sr-only" checked={current === v} onChange={() => pick(v)} />
            {label(v)}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
