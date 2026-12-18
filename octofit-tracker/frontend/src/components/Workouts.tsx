import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';

type Workout = { title: string; reason: string };

export default function Workouts() {
  const loadItems = () => getJson<{ suggestions: Workout[] }>(
    `/api/workouts/suggestions/${encodeURIComponent('mona@example.com')}`
  ).then(({ suggestions }) => suggestions);

  return (
    <CapabilityCard
      title="Workout suggestions"
      description="Recommend workouts from activity patterns."
      loadItems={loadItems}
      emptyText="No workout suggestions available."
      renderItem={(workout) => `${workout.title}: ${workout.reason}`}
    />
  );
}
