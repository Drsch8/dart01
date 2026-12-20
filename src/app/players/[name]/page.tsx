import { PlayerProfile } from '@/components/Profiles'

export default async function PlayerPage({ params }: { params: Promise<{ name: string }> }) {
  const { name } = await params
  return <PlayerProfile name={decodeURIComponent(name)} />
}
