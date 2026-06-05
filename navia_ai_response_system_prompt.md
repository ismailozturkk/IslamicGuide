# Navia AI Yapılandırılmış Cevap Sistemi — Analiz & Yeniden Kullanılabilir Prompt

## 📋 Navia'daki Mevcut Yapının Analizi

### Mimari Özet

Navia'da AI cevapları **düz metin** yerine **yapılandırılmış JSON** olarak döner ve her JSON tipi için ayrı bir **görsel kart bileşeni** (React Native) render edilir. Sistem 3 katmandan oluşur:

```mermaid
flowchart LR
    A["Kullanıcı Mesajı"] --> B["System Prompt\n(JSON Schema'ları içerir)"]
    B --> C["Gemini API"]
    C --> D["JSON Response\n(type alanına göre)"]
    D --> E{"type?"}
    E -->|trip_plan| F["AITripPlanCard"]
    E -->|recommendations| G["AIRecommendationsCard"]
    E -->|cost_estimate| H["CostEstimateCard"]
    E -->|comparison| I["ComparisonCard"]
    E -->|packing_list| J["PackingListCard"]
    E -->|general| K["AIGeneralCard"]
```

### 6 Farklı Response Tipi ve Kartları

| Tip | Tetikleyici Anahtar Kelimeler | Kart İçeriği |
|-----|-------------------------------|--------------|
| `trip_plan` | Gezi planla, itinerary | Hero header + Bütçe kartı + Maliyet bilgileri + Tarih önerileri + Aylık kılavuz (yatay scroll) + Günlük program (accordion) + Harita rotası + Tavsiyeler |
| `recommendations` | Yer öner, restoran, otel | Hero header + Yer kartları (isim, kategori badge, açıklama, süre, en iyi zaman) + Tavsiyeler |
| `cost_estimate` | Bütçe hesapla, maliyet | Hero (Lottie animasyon) + Meta chip'ler + Kategori bazlı bar grafik + Toplam kutusu + Vize bilgisi + Tavsiyeler |
| `comparison` | Karşılaştır, X mi Y mi | Hero + Metrik tablosu (★ puanlama) + Artı/Eksi kartları (yan yana) + Sonuç kutusu + Tavsiyeler |
| `packing_list` | Bavul, ne götüreyim | Hero + Kategori bölümleri + Checkbox'lı itemlar (zorunlu badge) + Tavsiyeler |
| `general` | Genel sorular, ne zaman | Header + İçerik metni + Aylık kılavuz (opsiyonel) + Tavsiyeler |

### Görselleştirme Teknikleri

- **LinearGradient Hero Header**: Her kartta üst kısımda gradient arka planlı başlık alanı
- **Lottie Animasyonlar**: Loading, fiyat, dünya haritası, seyahat animasyonları
- **Renk Kodlaması**: Kategorilere göre renk atanması (`CAT_COLORS` map)
- **Accordion Kartlar**: Günlük program açılır/kapanır yapıda
- **Yatay Scroll Kartlar**: Aylık kılavuz yatay kaydırılabilir
- **Progress Bar'lar**: Bütçe kalemlerinde görsel bar grafik
- **★ Puanlama Sistemi**: Karşılaştırma tablosunda 5 yıldız üzerinden
- **Checkbox Etkileşimi**: Bavul listesinde tıklanabilir checklist
- **Badge'ler**: Kategori, kalabalık seviyesi, vize durumu badge'leri
- **Gradient Butonlar**: Harita rotası ve gönder butonları
- **Tema Desteği**: Tüm renkler tema context'inden alınır (dark/light)

### System Prompt Stratejisi

1. **Strict JSON-only** kuralı — markdown veya metin dışı output yok
2. **Type selection logic** — anahtar kelimeye göre hangi schema seçilecek
3. **Tam JSON schema örnekleri** her tip için inline verilmiş
4. **Kullanıcı profili** (milliyet, bütçe stili, para birimi) dinamik olarak eklenir
5. **Yerel veri entegrasyonu** — bilinen şehirler için dataset'ten gerçek yerler enjekte edilir

---

## 🚀 Claude Opus 4.6 İçin Hazır Prompt

> [!IMPORTANT]
> Aşağıdaki prompt'taki `[UYGULAMA_TÜRÜ]`, `[UYGULAMA_ADI]`, `[KONU_ALANI]` gibi placeholder'ları kendi uygulamanıza göre doldurun. Prompt, Navia'daki aynı mimariyi farklı bir uygulama türüne uyarlar.

---

### Prompt Başlangıcı

````
Sen bir React Native (Expo) mobil uygulama geliştiricisisin. Navia adlı bir seyahat uygulamasında kullanılan "AI Yapılandırılmış Cevap ve Görselleştirme Sistemi"ni referans alarak, [UYGULAMA_ADI] adlı bir [UYGULAMA_TÜRÜ] uygulamasında aynı mimariyi kurmanı istiyorum.

## Referans Mimari (Navia'dan)

Navia'da şu sistem çalışıyor:
1. Kullanıcı sohbet ekranında mesaj yazar
2. System prompt'ta JSON schema'lar tanımlanmış — AI sadece JSON döner, düz metin dönmez
3. Her JSON'ın `type` alanı var (trip_plan, recommendations, cost_estimate, comparison, packing_list, general)
4. Her `type` için ayrı bir React Native kart bileşeni var (AITripPlanCard, CostEstimateCard, ComparisonCard vb.)
5. Kartlar gradient hero header, Lottie animasyonlar, renk kodlu badge'ler, accordion açılır bölümler, yatay scroll paneller, progress bar'lar, checkbox listeler, ★ puanlama tabloları gibi zengin görsel bileşenler içeriyor
6. `ChatBubble` bileşeni `msg.aiResponse.type` alanına bakarak doğru kartı render ediyor

## Senin Görevin

[UYGULAMA_ADI] uygulaması bir [UYGULAMA_TÜRÜ] uygulaması. Konu alanı: [KONU_ALANI].

Bu uygulama için Navia'daki yapının birebir aynısını kur ama [KONU_ALANI]'na özel olarak. Şunları oluştur:

### 1. TypeScript Interface'ler (AI Response Tipleri)
Navia'daki `AITripPlan`, `AIRecommendations`, `AICostEstimate`, `AIComparison`, `AIPackingList`, `AIGeneral` gibi en az 5-6 farklı response tipi tanımla. Bu tipler [KONU_ALANI]'na özel olmalı. Her birinin `type` alanı olmalı.

Örnek yapı:
```typescript
interface AI[Tip1] { type: "[tip1_key]"; title: string; summary: string; ... }
interface AI[Tip2] { type: "[tip2_key]"; title: string; summary: string; ... }
// ...
type AIResponse = AI[Tip1] | AI[Tip2] | AI[Tip3] | ...;
```

### 2. System Prompt (Gemini/AI API için)
Navia'daki `PROMPT_BASE` gibi bir system prompt yaz:
- "SADECE geçerli JSON döndür — markdown yok, JSON dışında metin yok" kuralı olmalı
- RESPONSE TYPE SELECTION bölümü olmalı (hangi anahtar kelime → hangi type)
- Her type için tam JSON schema örneği olmalı
- Kullanıcının diline göre cevap ver kuralı olmalı
- Kullanıcı profili enjekte edilebilir olmalı

### 3. React Native Kart Bileşenleri (Her type için)
Her response tipi için ayrı bir görsel kart bileşeni oluştur. Navia'daki görselleştirme seviyesini yakala:

**Mutlaka kullan:**
- `expo-linear-gradient` ile gradient hero header'lar
- `@expo/vector-icons` (Ionicons) ile ikonlar
- Renk kodlu badge'ler ve kategori chip'leri
- Accordion (açılır/kapanır) bölümler
- Progress bar'lar veya görsel metrik göstergeleri
- Karşılaştırma tabloları (★ puanlama ile)
- Checkbox'lı interaktif listeler
- Yatay scroll kartlar
- `useTheme()` ile tam dark/light tema desteği

**Her kart şu yapıda olsun:**
```
┌─────────────────────────────┐
│ Gradient Hero Header        │  ← LinearGradient, ikon + başlık + alt başlık
│  📍 [Başlık]               │
│  [Özet metin]              │
├─────────────────────────────┤
│ İçerik Alanı               │  ← Tip'e özel kartlar, listeler, tablolar
│  • Alt kartlar              │
│  • Metrik göstergeleri      │
│  • Etkileşimli elemanlar   │
├─────────────────────────────┤
│ 💡 Tavsiyeler              │  ← Her tipte tips[] array'i
└─────────────────────────────┘
```

**Renk paleti:** `#6C63FF` (mor), `#00C9A7` (turkuaz), `#FF6584` (pembe), `#4FC3F7` (açık mavi), `#FFB347` (turuncu), `#9B94FF` (lavanta), `#FF5370` (kırmızı), `#5CDB95` (yeşil), `#FFD700` (altın) — Navia'nın paleti.

### 4. ChatBubble Bileşeni
`type` alanına göre doğru kartı render eden merkezi bileşen:
```tsx
function ChatBubble({ msg }: { msg: Message }) {
  if (msg.role === "user") return <UserBubble text={msg.text} />;
  if (msg.isError) return <ErrorBubble text={msg.text} />;
  if (!msg.aiResponse) return null;
  return (
    <>
      {msg.aiResponse.type === "[tip1_key]" && <Tip1Card data={msg.aiResponse} />}
      {msg.aiResponse.type === "[tip2_key]" && <Tip2Card data={msg.aiResponse} />}
      {/* ... diğer tipler */}
    </>
  );
}
```

### 5. Tab ve Kategori Sistemi
Navia'daki 3 tab (Keşfet | Planla | Asistan) gibi, [KONU_ALANI]'na uygun 3 tab oluştur. Her tab'ın altında hazır prompt chip'leri olsun (emoji + label + tetikleyici prompt).

### 6. Helper Fonksiyonlar
- `toStr()` — Gemini bazen nesne döndürür, güvenli string dönüşümü
- `safeArr()` — Null/undefined/tek eleman → güvenli dizi
- `safeNum()` — Güvenli sayı dönüşümü
- `extractJSON()` — Gemini çıktısından JSON çıkarma
- `friendlyError()` — HTTP hatalarını kullanıcı dostu mesaja çevirme

### 7. Tam Dosya Çıktısı
Tüm bu yapıyı TEK BİR DOSYADA (`AIChatScreen.tsx`) oluştur. Navia'daki gibi ~1200 satırlık, production-ready, tam çalışır bir dosya olsun.

## Önemli Kurallar
- Dosyanın başında import'lar, sonra config, sonra interface'ler, sonra system prompt, sonra helper'lar, sonra kart bileşenleri, sonra ana ekran bileşeni olsun
- StyleSheet.create() ile her bileşenin kendi style objesi olsun (Navia'daki `pmS`, `buS`, `ciS`, `drS`, `mgS`, `ceS`, `cpS`, `pkS`, `tpS`, `rcS`, `gcS`, `ldS`, `cbS`, `scS` gibi kısa isimlerle)
- Lottie animasyonlar için placeholder require() path'leri koy
- Gemini API key için placeholder koy
- useTheme() hook'u kullan (tema renklerini `t.bg.lvl1-5`, `t.text.primary/secondary/tertiary/muted`, `t.accent.main/light/dark/dim`, `t.border.subtle/default/strong`, `t.status.error/errorBg`, `t.tertiary.main` şeklinde referansla)
- Her kart bileşeni kendi içinde tam bağımsız olsun
````

### Prompt Sonu

---

## 📝 Kullanım Örnekleri

Aşağıda farklı uygulama türleri için placeholder'ların nasıl doldurulacağına dair örnekler var:

### Örnek 1 — Fitness Uygulaması
| Placeholder | Değer |
|-------------|-------|
| `[UYGULAMA_ADI]` | FitCoach |
| `[UYGULAMA_TÜRÜ]` | fitness ve egzersiz |
| `[KONU_ALANI]` | Egzersiz programları, beslenme planları, kalori hesabı, vücut analizi, supplement karşılaştırma |

Beklenen response tipleri: `workout_plan`, `nutrition_plan`, `calorie_estimate`, `supplement_comparison`, `exercise_list`, `body_analysis`

### Örnek 2 — Yemek Tarifi Uygulaması
| Placeholder | Değer |
|-------------|-------|
| `[UYGULAMA_ADI]` | ChefAI |
| `[UYGULAMA_TÜRÜ]` | yemek tarifi ve mutfak |
| `[KONU_ALANI]` | Yemek tarifleri, besin değerleri, malzeme listesi, mutfak karşılaştırma, diyet planı |

Beklenen response tipleri: `recipe`, `meal_plan`, `nutrition_info`, `cuisine_comparison`, `shopping_list`, `cooking_tips`

### Örnek 3 — Eğitim / Ders Çalışma Uygulaması
| Placeholder | Değer |
|-------------|-------|
| `[UYGULAMA_ADI]` | StudyBuddy |
| `[UYGULAMA_TÜRÜ]` | eğitim ve ders çalışma |
| `[KONU_ALANI]` | Ders programı, konu anlatımı, sınav hazırlık, kaynak karşılaştırma, çalışma planı |

Beklenen response tipleri: `study_plan`, `topic_explanation`, `quiz`, `resource_comparison`, `study_checklist`, `exam_analysis`

### Örnek 4 — İslami Rehber Uygulaması (IslamicGuide)
| Placeholder | Değer |
|-------------|-------|
| `[UYGULAMA_ADI]` | IslamicGuide |
| `[UYGULAMA_TÜRÜ]` | İslami bilgi ve rehberlik |
| `[KONU_ALANI]` | Namaz vakitleri, dua ve sure önerileri, Hac/Umre rehberi, İslami takvim, fıkhi karşılaştırma |

Beklenen response tipleri: `prayer_guide`, `dua_collection`, `hajj_plan`, `islamic_comparison`, `checklist`, `knowledge`

---

> [!TIP]
> Prompt'u Claude'a verirken, kendi uygulamanızın türüne göre placeholder'ları doldurun. Eğer Navia kodunun tamamını da referans olarak eklemek isterseniz, `AIChatScreen.tsx` dosyasının tamamını prompt'a yapıştırabilirsiniz — bu Claude'un mimariyi birebir taklit etmesini kolaylaştırır.
