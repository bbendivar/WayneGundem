import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Moon,
  Sun,
  type LucideIcon,
} from 'lucide-react'

/** WMO hava kodunun Türkçe adı ve simgesi. */
export function describeWeather(code: number, isDay = true): { label: string; icon: LucideIcon } {
  if (code === 0) return { label: 'Açık', icon: isDay ? Sun : Moon }
  if (code <= 2) return { label: 'Parçalı bulutlu', icon: isDay ? CloudSun : Cloud }
  if (code === 3) return { label: 'Bulutlu', icon: Cloud }
  if (code === 45 || code === 48) return { label: 'Sisli', icon: CloudFog }
  if (code >= 51 && code <= 57) return { label: 'Çiseleme', icon: CloudDrizzle }
  if (code >= 61 && code <= 67) return { label: 'Yağmurlu', icon: CloudRain }
  if (code >= 71 && code <= 77) return { label: 'Karlı', icon: CloudSnow }
  if (code >= 80 && code <= 82) return { label: 'Sağanak', icon: CloudRain }
  if (code === 85 || code === 86) return { label: 'Kar sağanağı', icon: CloudSnow }
  if (code >= 95) return { label: 'Gök gürültülü', icon: CloudLightning }
  return { label: 'Bilinmiyor', icon: Cloud }
}
