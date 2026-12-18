import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';

type Activity = { type: string; minutes: number; points: number };

export default function Activities() {
  const loadItems = () => getJson<{ activities: Activity[] }>('/api/activities')
    .then(({ activities }) => activities);

  return (
    <CapabilityCard
      title="Activities"
      description="Track student activity minutes and points."
      loadItems={loadItems}
      emptyText="No activities recorded."
      renderItem={(activity) => `${activity.type}: ${activity.minutes} minutes, ${activity.points} points`}
    />
  );
}
