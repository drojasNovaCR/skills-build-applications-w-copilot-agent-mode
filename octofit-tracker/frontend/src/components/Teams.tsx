import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';

type Team = { name: string; members: string[] };

export default function Teams() {
  const loadItems = () => getJson<{ teams: Team[] }>('/api/teams')
    .then(({ teams }) => teams);

  return (
    <CapabilityCard
      title="Teams"
      description="Manage teams and members."
      loadItems={loadItems}
      emptyText="No teams available."
      renderItem={(team) => `${team.name} (${team.members.length} members)`}
    />
  );
}
