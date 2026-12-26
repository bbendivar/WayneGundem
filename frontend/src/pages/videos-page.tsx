import { ListVideo, SquarePlay } from 'lucide-react'
import { Block } from '@/components/shared/block'
import { PageHeader } from '@/components/shared/page-header'
import { ChannelEditor } from '@/components/videos/channel-editor'
import { Videos } from '@/components/videos/videos'
import { useSettings } from '@/hooks/use-settings'

const DISPLAY = { view: 'cards', images: true, shape: 'wide', count: 60 } as const

export function VideosPage() {
  const { channels } = useSettings().settings
  return (
    <>
      <PageHeader title="YouTube">Seçtiğiniz kanalların son videoları. YouTube hesabı gerekmez.</PageHeader>
      <div className="space-y-4">
        <Block title="Kanallarım" icon={ListVideo} tone="slate">
          <ChannelEditor />
        </Block>
        {channels.length > 0 && (
          <Block title="Son videolar" icon={SquarePlay} tone="red">
            <div className="@container">
              <Videos display={DISPLAY} />
            </div>
          </Block>
        )}
      </div>
    </>
  )
}
