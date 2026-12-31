# İslami Rehber (Islamic Guide)

Namaz vakitleri, kıble pusulası, Kur'an-ı Kerim, dua topluluğu, hac/umre rehberi
ve yapay zeka destekli İslami bilgi asistanı ("İmam Robo") sunan bir mobil
uygulama. Expo (React Native, bare workflow) ile geliştirilmiştir.

## Başlıca Özellikler
- Namaz vakitleri, kalıcı bildirim ve vakit hatırlatıcıları (native Android widget/servis)
- Kıble pusulası ve en yakın cami bulucu (Leaflet + OpenStreetMap)
- Kur'an okuma, sesli dinleme, favoriler ve notlar
- Dua topluluğu (paylaşım, dua etme, şikayet ve kullanıcı engelleme)
- Hac & Umre rehberi, İslami takvim, Nüzul zaman çizelgesi, zekât/fitre hesabı
- Tesbih, Elif-Ba öğrenme, esmaü'l-hüsna
- Google Gemini tabanlı yapay zeka asistanı
- Çoklu tema, bulut senkronizasyonu (Supabase)

## Teknoloji
- Expo SDK 57, React Native 0.86, expo-router
- Supabase (auth + veritabanı, RLS)
- Google Gemini (Supabase Edge Function üzerinden)
- Android native modüller (kalıcı bildirim/servis) — `android/` git'e dahildir

## Kurulum
```bash
npm install
cp .env.example .env   # değerleri doldurun
npx expo run:android   # geliştirme derlemesi (bare workflow)
```

> ⚠️ Bu proje **bare workflow** kullanır; `android/` klasörü git'e dahildir.
> `expo prebuild` ÇALIŞTIRMAYIN — native widget/servis kodunu ezer.

## Ortam Değişkenleri
`.env` dosyasında tanımlanır (bkz. `.env.example`):

| Anahtar | Açıklama |
|---|---|
| `EXPO_PUBLIC_OPENCAGE_API_KEY` | Konum çözümleme |
| `EXPO_PUBLIC_SUPABASE_URL` | Supabase proje URL'si |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon anahtarı |
| `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` | (opsiyonel) harita |

`EXPO_PUBLIC_` ile başlayan değerler uygulama paketinden okunabilir; gizli anahtar koymayın.

## Veritabanı
Supabase SQL Editor'de sırasıyla çalıştırın:
- `database/cloud_sync_schema.sql` — senkron tabloları + RLS
- `database/account_deletion.sql` — hesap silme RPC'si (Play Store zorunluluğu)
- `database/existing_tables_rls.sql` — mevcut tablolar için RLS (önce mevcut durumu kontrol edin)
- `database/ai_usage.sql` — yapay zeka günlük kullanım sayacı

## Yapay Zeka Asistanı (Edge Function)
Uygulama Gemini'yi doğrudan çağırmaz; `supabase/functions/imam-robo` işlevi oturumu
doğrular, günlük sınırı uygular ve anahtarı sunucuda tutar. Kurulum:

1. SQL Editor'de `database/ai_usage.sql` dosyasını çalıştırın.
2. [Google AI Studio](https://aistudio.google.com/api-keys)'da yeni bir anahtar oluşturun ve
   Supabase panelinde **Edge Functions → Secrets** bölümüne `GEMINI_API_KEY` adıyla ekleyin.
3. İşlevi yayınlayın:
   ```bash
   npx supabase login
   npx supabase link --project-ref <proje-kimliği>
   npx supabase functions deploy imam-robo
   ```

İsteğe bağlı gizli değerler:

| Ad | Varsayılan | Açıklama |
|---|---|---|
| `AI_DAILY_LIMIT` | `20` | Kullanıcı başına günlük en fazla soru |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | Asıl model |
| `GEMINI_FALLBACK_MODEL` | `gemini-3.6-flash` | Asıl model yanıt vermezse kullanılan model |

## Derleme (EAS)
```bash
eas build --platform android --profile production
```

## Yasal
Gizlilik politikası ve kullanım koşulları `docs/` altındadır ve uygulama içinde
**Ayarlar → Diğer → Yasal** bölümünden görüntülenebilir.
