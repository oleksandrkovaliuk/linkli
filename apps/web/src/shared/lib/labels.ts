export const followersLabel = (count: number) => (count === 1 ? '1 follower' : `${count} followers`)

export const ownerLabel = (owner: { name: string } | null) =>
  owner ? `Shared by ${owner.name}` : 'Shared folder'
