// A loaded trip with fixed dates, for tests that pin the clock against a trip: the built-in
// sample's own dates follow today's date.
export const FIXED_TRIP = {
  title: 'Fixed Trip',
  subtitle: '',
  meta: { start: '2027-06-06', end: '2027-07-31', destination: 'Porto' },
  calendar: { events: [{ date: '2027-06-06', cls: 'travel', tag: 'Fly', title: 'Fly in', loc: '', note: '' }] },
  weeks: [{ n: 1, start: '2027-06-06', end: '2027-06-13', dates: 'Jun 6 – Jun 13', title: 'Week one', tag: 'rest', tagLabel: 'Rest', items: ['Unpack'] }],
  food: [], outdoor: [],
};

export async function useFixedTrip(page) {
  await page.addInitScript((t) => {
    if (!localStorage.getItem('periplus.trip.v2')) localStorage.setItem('periplus.trip.v2', t);
  }, JSON.stringify(FIXED_TRIP));
}
