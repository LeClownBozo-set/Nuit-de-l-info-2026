import { Icon } from '@/components/icons';
import { degreesToCardinal, formatFrenchHour, type SurfScore, type TideStatus } from '@/lib/conditions';
import { SEABED_HINTS, SEABED_LABELS } from '@/lib/labels';
import type { Conditions, Seabed } from '@/lib/types';
import { DirectionArrow, formatDecimalFr } from './SpotBadges';

interface SpotConditionsGridProps {
  conditions: Conditions;
  surfScore: SurfScore;
  tideStatus: TideStatus;
  seabed?: Seabed;
}

function rainNote(rainMm24h: number | null): { value: string; hint: string; alert: boolean } {
  if (rainMm24h === null) {
    return { value: 'Indisponible', hint: 'Cumul pluie 24 h manquant', alert: false };
  }
  if (rainMm24h >= 10) {
    return { value: `${formatDecimalFr(rainMm24h)} mm`, hint: 'Forte pluie 24 h : risque de ruissellement', alert: true };
  }
  if (rainMm24h >= 3) {
    return { value: `${formatDecimalFr(rainMm24h)} mm`, hint: 'Pluie modérée sur les dernières 24 h', alert: false };
  }
  return { value: `${formatDecimalFr(rainMm24h)} mm`, hint: 'Temps sec sur les dernières 24 h', alert: false };
}

/** Grille détaillée des conditions actuelles (houle, vent, marée et fond, température/pluie). */
export function SpotConditionsGrid({ conditions, surfScore, tideStatus, seabed }: Readonly<SpotConditionsGridProps>) {
  const waveCard = degreesToCardinal(conditions.waveDirDeg);
  const windCard = degreesToCardinal(conditions.windDirDeg);
  const rain = rainNote(conditions.rainMm24h);

  return (
    <section aria-labelledby="conditions-actuelles-heading">
      <h2 id="conditions-actuelles-heading" className="text-xl font-extrabold">
        Conditions actuelles
      </h2>
      <dl className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-[var(--line)] bg-[var(--background)] p-4">
          <dt className="flex items-center gap-1.5 text-sm text-[var(--mute)]">
            <Icon name="waves" size={18} className="text-[var(--sea)]" />
            Houle
          </dt>
          <dd className="mt-1 font-display text-2xl font-extrabold">
            {formatDecimalFr(conditions.waveHeightM)} m
          </dd>
          <dd className="mt-1 text-sm font-semibold">Période {conditions.wavePeriodS} s</dd>
          <dd className="mt-1 flex items-center gap-1.5 text-xs text-[var(--mute)]">
            <DirectionArrow deg={conditions.waveDirDeg} label={`Houle venant de ${waveCard}`} />
            <span>
              Secteur {waveCard} ({conditions.waveDirDeg}°)
            </span>
          </dd>
        </div>

        <div className="rounded-xl border border-[var(--line)] bg-[var(--background)] p-4">
          <dt className="flex items-center gap-1.5 text-sm text-[var(--mute)]">
            <Icon name="wind" size={18} className="text-[var(--sea)]" />
            Vent
          </dt>
          <dd className="mt-1 font-display text-2xl font-extrabold">{conditions.windKmh} km/h</dd>
          <dd className="mt-1 text-sm font-semibold">{surfScore.windOrientationLabel}</dd>
          <dd className="mt-1 flex items-center gap-1.5 text-xs text-[var(--mute)]">
            <DirectionArrow deg={conditions.windDirDeg} label={`Vent venant de ${windCard}`} />
            <span>
              Secteur {windCard} ({conditions.windDirDeg}°)
            </span>
          </dd>
        </div>

        <div className="rounded-xl border border-[var(--line)] bg-[var(--background)] p-4">
          <dt className="flex items-center gap-1.5 text-sm text-[var(--mute)]">
            <Icon name="tide" size={18} className="text-[var(--sea)]" />
            Marée et fond
          </dt>
          <dd className="mt-1 font-display text-xl font-extrabold">{tideStatus.label}</dd>
          {conditions.tide ? (
            <>
              <dd className="mt-1 text-xs text-[var(--mute)]">
                Pleine mer : <strong className="text-[var(--foreground)]">{formatFrenchHour(conditions.tide.nextHigh)}</strong>
              </dd>
              <dd className="mt-0.5 text-xs text-[var(--mute)]">
                Basse mer : <strong className="text-[var(--foreground)]">{formatFrenchHour(conditions.tide.nextLow)}</strong>
              </dd>
            </>
          ) : (
            <dd className="mt-1 text-xs text-[var(--mute)]">Horaires de marée non disponibles</dd>
          )}
          {seabed && (
            <dd className="mt-2 text-xs text-[var(--mute)]">
              Fond : <strong className="text-[var(--foreground)]">{SEABED_LABELS[seabed]}</strong>. {SEABED_HINTS[seabed]}
            </dd>
          )}
        </div>

        <div className="rounded-xl border border-[var(--line)] bg-[var(--background)] p-4">
          <dt className="flex items-center gap-1.5 text-sm text-[var(--mute)]">
            <Icon name="thermometer" size={18} className="text-[var(--sea)]" />
            Eau et pluie sur 24 h
          </dt>
          <dd className="mt-1 font-display text-2xl font-extrabold">
            {conditions.seaTempC === undefined ? '— °C' : `${formatDecimalFr(conditions.seaTempC)} °C`}
          </dd>
          <dd className={`mt-1 text-sm font-semibold ${rain.alert ? 'text-[var(--coral)]' : ''}`}>
            Pluie : {rain.value}
          </dd>
          <dd className="mt-0.5 text-xs text-[var(--mute)]">{rain.hint}</dd>
        </div>
      </dl>
    </section>
  );
}
