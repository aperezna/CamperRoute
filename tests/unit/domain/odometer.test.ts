import { describe, expect, it } from 'vitest';

import { decideOdometerReading } from '@/domain/odometer';

describe('decideOdometerReading', () => {
  const baseInput = {
    currentOdometer: 10_000,
    odometerUpdatedAt: new Date('2026-01-10T00:00:00.000Z'),
  };

  it('updates a current reading that is greater than the stored odometer', () => {
    expect(
      decideOdometerReading({
        ...baseInput,
        newReading: 10_125,
        source: 'route',
        endDate: new Date('2026-01-11T00:00:00.000Z'),
      }),
    ).toEqual({
      status: 'updated',
      previousOdometer: 10_000,
      odometer: 10_125,
    });
  });

  it('explicitly ignores a route ending before the last odometer update', () => {
    expect(
      decideOdometerReading({
        ...baseInput,
        newReading: 10_125,
        source: 'route',
        endDate: new Date('2026-01-09T23:59:59.999Z'),
      }),
    ).toEqual({
      status: 'ignored_historical',
      odometer: 10_000,
    });
  });

  it('distinguishes equal and lower readings without updating', () => {
    expect(
      decideOdometerReading({ ...baseInput, newReading: 10_000, source: 'maintenance' }),
    ).toEqual({ status: 'equal', odometer: 10_000 });

    expect(
      decideOdometerReading({ ...baseInput, newReading: 9_900, source: 'refueling' }),
    ).toEqual({ status: 'lower', odometer: 10_000 });
  });

  it.each([
    ['negative', -1, 'negative'],
    ['NaN', Number.NaN, 'nan'],
  ] as const)('rejects %s readings', (_label, newReading, reason) => {
    expect(
      decideOdometerReading({ ...baseInput, newReading, source: 'maintenance' }),
    ).toEqual({ status: 'rejected', reason, odometer: 10_000 });
  });
});
