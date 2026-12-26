import { expect, it } from 'vitest'
import { channelUrl } from './youtube'

it.each([
  ['@trthaber', 'https://www.youtube.com/@trthaber'],
  ['youtube.com/@trthaber/videos', 'https://www.youtube.com/@trthaber'],
  ['https://m.youtube.com/channel/UC123', 'https://www.youtube.com/channel/UC123'],
  ['https://www.youtube.com/feeds/videos.xml?channel_id=UC1', 'https://www.youtube.com/feeds/videos.xml?channel_id=UC1'],
  ['https://www.youtube.com/watch?v=1', null],
  ['https://youtube.com.example/@a', null],
  ['trt haber', null],
])('%s', (input, expected) => {
  expect(channelUrl(input)).toBe(expected)
})
