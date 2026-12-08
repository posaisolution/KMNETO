import { messages } from '@/lib/i18n/messages';
import { PLATAFORMAS, type PlataformaValor } from '@/lib/plataforma';

type PlataformaSelectorProps = {
  value: PlataformaValor | null;
  onChange: (value: PlataformaValor | null) => void;
};

/**
 * Optional single choice of the app used in a jornada. Neutral text labels
 * only. Tapping the selected option again clears it.
 */
export function PlataformaSelector({ value, onChange }: PlataformaSelectorProps) {
  return (
    <div className="mb-5">
      <span id="plataforma-label" className="mb-1.5 block text-sm font-medium text-fg">
        {messages.plataforma.label}
      </span>
      <div
        role="radiogroup"
        aria-labelledby="plataforma-label"
        className="grid grid-cols-2 gap-2"
      >
        {PLATAFORMAS.map((plataforma) => {
          const activa = value === plataforma;

          return (
            <button
              key={plataforma}
              type="button"
              role="radio"
              aria-checked={activa}
              onClick={() => onChange(activa ? null : plataforma)}
              className={`min-h-12 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                activa
                  ? 'bg-fg text-white shadow-sm'
                  : 'border border-line bg-surface text-fg hover:bg-bg-soft'
              }`}
            >
              {messages.plataforma.nombres[plataforma]}
            </button>
          );
        })}
      </div>
      <p className="mt-1.5 text-xs text-dim">{messages.plataforma.hint}</p>
    </div>
  );
}
