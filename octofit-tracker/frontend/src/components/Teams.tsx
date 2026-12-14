import { useEffect, useState } from 'react';
import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';

type Team = { name: string; members: string[] };

export default function Teams() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getJson<{ teams: Team[] }>('/api/teams')
      .then(({ teams: result }) => setTeams(result))
      .catch((caught: unknown) => setError(caught instanceof Error ? caught.message : 'Request failed'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <CapabilityCard title="Teams" description="Manage teams and members."
      loading={loading} error={error} empty={teams.length === 0} emptyMessage="No teams found.">
      <ul className="list-group">
        {teams.map((team, index) => (
          <li className="list-group-item" key={`${team.name}-${index}`}>
            {team.name} ({team.members.length} members)
          </li>
        ))}
      </ul>
    </CapabilityCard>
  );
}
