import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';

type LeaderboardEntry = { teamName: string; totalPoints: number; rank: number };

export default function Leaderboard() {
  const loadItems = () => getJson<{ leaderboard: LeaderboardEntry[] }>('/api/leaderboard')
    .then(({ leaderboard }) => leaderboard);

  return (
    <CapabilityCard
      title="Leaderboard"
      description="Compare team point totals."
      loadItems={loadItems}
      emptyText="No leaderboard scores available."
      renderItem={(entry) => `#${entry.rank} ${entry.teamName}: ${entry.totalPoints} points`}
    />
  );
}
