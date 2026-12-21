import { createCn } from 'cn/config'

export const cn = createCn({
  extend: {
    classGroups: {
      'font-size': [
        {
          text: [
            (value: string) =>
              /^((heading|title|metric|label|copy|caption)-\d+|section-label)$/.test(value),
          ],
        },
      ],
    },
  },
})
