import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Team = {
  name: string;
  members: string[];
};

export default function Teams() {
  const [teams, setTeams] = useState<Team[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getJson<{ teams: Team[] }>('/api/teams')
      .then((data) => setTeams(data.teams))
      .catch((requestError: unknown) => {
        setError(requestError instanceof Error ? requestError.message : 'Unable to load teams');
      });
  }, []);

  if (error) {
    return (
      <CapabilityCard title="Teams" description="Manage teams and members.">
        <p role="alert">Unable to load teams: {error}</p>
      </CapabilityCard>
    );
  }

  if (teams === null) {
    return (
      <CapabilityCard title="Teams" description="Manage teams and members.">
        <p role="status">Loading teams...</p>
      </CapabilityCard>
    );
  }

  if (teams.length === 0) {
    return (
      <CapabilityCard title="Teams" description="Manage teams and members.">
        <p>No teams found.</p>
      </CapabilityCard>
    );
  }

  return (
    <CapabilityCard title="Teams" description="Manage teams and members.">
      <ul>
        {teams.map((team, index) => (
          <li key={`${team.name}-${index}`}>
            {team.name}: {team.members.length} member(s)
          </li>
        ))}
      </ul>
    </CapabilityCard>
  );
}
