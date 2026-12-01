import { connection } from 'next/server';
import TravelDesk from '../components/TravelDesk';
import { defaultTrip } from '../lib/planner';

export default async function Page() {
  await connection();
  return <TravelDesk initialTrip={defaultTrip()} />;
}
