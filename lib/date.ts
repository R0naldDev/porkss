import { fromZonedTime } from 'date-fns-tz';

const DEFAULT_TIME_ZONE = 'America/Caracas';

export function getRestaurantTimeZone() {
  return process.env.RESTAURANT_TIME_ZONE || DEFAULT_TIME_ZONE;
}

export function getRestaurantDate(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: getRestaurantTimeZone(),
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function getRestaurantDayRange(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error('Fecha inválida');
  }

  const timeZone = getRestaurantTimeZone();
  return {
    start: fromZonedTime(`${date}T00:00:00.000`, timeZone),
    end: fromZonedTime(`${date}T23:59:59.999`, timeZone),
  };
}
