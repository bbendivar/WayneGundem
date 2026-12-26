import { Bell, Layers, Newspaper, PanelLeft, Save, Smartphone, Sparkles } from 'lucide-react'
import { Backup } from '@/components/dashboard/backup'
import { CategorySettings } from '@/components/settings/category-settings'
import { MenuSettings } from '@/components/settings/menu-settings'
import { NotificationSettings } from '@/components/settings/notification-settings'
import { Block } from '@/components/shared/block'
import { ExternalLink } from '@/components/shared/external-link'
import { PageHeader } from '@/components/shared/page-header'
import { ListSkeleton, QueryState } from '@/components/shared/states'
import { SwitchRow } from '@/components/shared/switch-row'
import { useNetwork, useSummary } from '@/hooks/queries'
import { useSettings } from '@/hooks/use-settings'

const Code = ({ children }: { children: string }) => (
  <code className="rounded bg-secondary px-1.5 py-0.5 text-[0.8125rem] break-words">{children}</code>
)

function Phone() {
  return (
    <QueryState query={useNetwork()} skeleton={<ListSkeleton rows={2} />}>
      {({ data: { phone_url } }) =>
        phone_url ? (
          <div className="space-y-2 text-sm">
            <p>Telefonunuz aynı Wi-Fi ağındayken tarayıcıda bu adresi açın:</p>
            <p className="font-heading text-xl font-bold break-all select-all">{phone_url}</p>
            <p className="text-muted-foreground">
              Sonra tarayıcı menüsünden “Ana ekrana ekle”yi seçin. Bilgisayar açık olmalıdır. Ayarlarınız telefona
              kendiliğinden geçmez; aşağıdan yedeği indirip telefonda yükleyebilirsiniz.
            </p>
          </div>
        ) : (
          <div className="space-y-2 text-sm">
            <p>Şu anda yalnızca bu bilgisayardan açılıyor.</p>
            <p className="text-muted-foreground">
              Evdeki Wi-Fi’dan telefonla açmak için GÜNDEM klasöründeki <Code>Telefon erişimi.cmd</Code> dosyasına çift
              tıklayın. Windows yönetici izni ister. İnternete açılmaz.
            </p>
          </div>
        )
      }
    </QueryState>
  )
}

function AiKey() {
  return (
    <QueryState query={useSummary()} skeleton={<ListSkeleton rows={2} />}>
      {({ data: { configured, model, daily_limit } }) =>
        configured ? (
          <p className="text-sm">
            Anahtar tanımlı. Model: <Code>{model}</Code>, günde en çok {daily_limit} özet.
          </p>
        ) : (
          <div className="space-y-2 text-sm">
            <p>Anahtar yok, özet kapalı. Açmak için:</p>
            <ol className="list-decimal space-y-1 pl-5">
              <li>
                <ExternalLink
                  href="https://platform.claude.com/settings/keys"
                  className="text-primary underline underline-offset-2"
                >
                  Claude Console
                </ExternalLink>
                ’da bir API anahtarı oluşturun (claude.ai aboneliğinden ayrıdır, kullandıkça ödenir).
              </li>
              <li>
                GÜNDEM klasöründeki <Code>.env</Code> dosyasına <Code>ANTHROPIC_API_KEY=…</Code> satırını ekleyin.
              </li>
              <li>GÜNDEM’i kapatıp yeniden açın.</li>
            </ol>
          </div>
        )
      }
    </QueryState>
  )
}

export function SettingsPage() {
  const { settings, update } = useSettings()
  return (
    <>
      <PageHeader title="Ayarlar">
        Ana sayfadaki bölümler “Özelleştir” düğmesinden, öbür seçimler buradan değişir.
      </PageHeader>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Block title="Sol menü" icon={PanelLeft} tone="blue">
          <MenuSettings />
        </Block>
        <Block title="Haber kategorileri ve kaynaklar" icon={Newspaper} tone="red">
          <CategorySettings />
        </Block>
        <Block title="Bildirimler" icon={Bell} tone="amber">
          <NotificationSettings />
        </Block>
        <Block title="Telefondan açma" icon={Smartphone} tone="blue">
          <Phone />
        </Block>
        <Block title="Haberler" icon={Layers} tone="red">
          <SwitchRow
            label="Aynı haberi birleştir"
            description="Birden çok yayıncının yazdığı haber tek satırda, “3 kaynak” düğmesiyle görünür."
            checked={settings.groupNews}
            onChange={(groupNews) => update({ groupNews })}
          />
        </Block>
        <Block title="Yapay zekâ özeti" icon={Sparkles} tone="violet">
          <AiKey />
        </Block>
        <Block title="Yedek" icon={Save} tone="slate">
          <Backup />
        </Block>
      </div>
    </>
  )
}
