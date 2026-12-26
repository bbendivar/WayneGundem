import { Bookmark, Heart } from 'lucide-react'
import { SavedItems } from '@/components/saved/saved-items'
import { Wishlist } from '@/components/saved/wishlist'
import { Block } from '@/components/shared/block'
import { PageHeader } from '@/components/shared/page-header'

export function SavedPage() {
  return (
    <>
      <PageHeader title="Kaydedilenler">Bu tarayıcıda saklanır.</PageHeader>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Block title="Sonra oku" icon={Bookmark} tone="blue">
          <SavedItems />
        </Block>
        <Block
          title="Oyun istek listem"
          icon={Heart}
          tone="pink"
          more={{ to: '/oyunlar?tab=fiyat', label: 'Oyun ekle' }}
        >
          <div className="@container">
            <Wishlist />
          </div>
        </Block>
      </div>
    </>
  )
}
