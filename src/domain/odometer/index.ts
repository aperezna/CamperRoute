export type OdometerSource = 'route' | 'maintenance' | 'refueling';

export type OdometerDecision =
  | { status: 'updated'; previousOdometer: number; odometer: number }
  | { status: 'ignored_historical'; odometer: number }
  | { status: 'equal'; odometer: number }
  | { status: 'lower'; odometer: number }
  | { status: 'rejected'; reason: 'negative' | 'nan'; odometer: number };

export interface OdometerReadingInput {
  currentOdometer: number;
  newReading: number;
  source: OdometerSource;
  odometerUpdatedAt: Date;
  endDate?: Date;
}

function invalidReadingReason(reading: number): 'negative' | 'nan' | undefined {
  if (Number.isNaN(reading)) {
    return 'nan';
  }

  return reading < 0 ? 'negative' : undefined;
}

export function decideOdometerReading({
  currentOdometer,
  newReading,
  source,
  odometerUpdatedAt,
  endDate,
}: OdometerReadingInput): OdometerDecision {
  const invalidReason = invalidReadingReason(newReading);
  if (invalidReason !== undefined) {
    return { status: 'rejected', reason: invalidReason, odometer: currentOdometer };
  }

  if (source === 'route' && endDate !== undefined && endDate < odometerUpdatedAt) {
    return { status: 'ignored_historical', odometer: currentOdometer };
  }

  if (newReading === currentOdometer) {
    return { status: 'equal', odometer: currentOdometer };
  }

  if (newReading < currentOdometer) {
    return { status: 'lower', odometer: currentOdometer };
  }

  return {
    status: 'updated',
    previousOdometer: currentOdometer,
    odometer: newReading,
  };
}
