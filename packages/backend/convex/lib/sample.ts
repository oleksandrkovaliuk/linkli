import { hostOf } from '@linkly/shared'
import { type Email, type Group, recapEmail } from './email'

/** A recap with made-up news, for someone who has none yet and wants to see what one looks like. */
export function sampleEmail(links: { appUrl: string; offUrl: string }): Email {
  const { appUrl } = links
  const host = hostOf(appUrl)
  const groups: Group[] = [
    {
      site: 'A blog you follow',
      host,
      items: [
        {
          url: `${appUrl}/`,
          title: 'New posts show up here',
          description: 'With a picture and a few words, so you know what is worth opening.',
          image: `${appUrl}/email/sample.jpg`,
        },
        {
          url: `${appUrl}/following`,
          title: 'Follow a few sites to get your own',
          description: 'Any blog will do, even one without a newsletter.',
        },
      ],
    },
    {
      site: 'A page you follow',
      host,
      items: [
        {
          url: `${appUrl}/following`,
          title: 'A changed page shows what changed',
          change: { removed: ['Open until 18:00'], added: ['Open until 20:00'], more: 0 },
        },
      ],
    },
  ]
  const email = recapEmail({ ...links, groups, saved: [], says: 'just a sample, i made this up' })
  return { ...email, subject: 'A sample of your morning recap' }
}
