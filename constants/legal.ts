// Uygulama içi yasal metinler. Aynı içerik docs/privacy-policy.md ve docs/terms.md
// dosyalarında da bulunur; Google Play Console'un istediği herkese açık URL için
// o markdown dosyalarını (örn. GitHub Pages) yayınlayın.

export const LEGAL_CONTACT_EMAIL = "islamicguideapp@gmail.com";
export const LEGAL_LAST_UPDATED = "21 Haziran 2026";

export const PRIVACY_POLICY = `Gizlilik Politikası

Son güncelleme: ${LEGAL_LAST_UPDATED}

İslami Rehber ("Uygulama") gizliliğinize önem verir. Bu politika, hangi verileri
neden işlediğimizi ve haklarınızı açıklar.

1) İşlenen Veriler
• Konum: Namaz vakitlerini, kıble yönünü ve en yakın camileri hesaplamak için
  konumunuz cihazınızda kullanılır. Konum verisi sunucularımızda saklanmaz.
• Hesap bilgileri: E-posta adresiniz ile hesap oluşturursunuz. Kimlik doğrulama
  Supabase altyapısı üzerinden yürütülür.
• Kullanıcı içeriği: Dua istekleri, notlar, favoriler, hatırlatıcılar ve ibadet
  takip kayıtları hesabınıza bağlı olarak saklanır.
• Yapay zeka soruları: "İmam Robo" özelliğine yazdığınız mesajlar cevap üretmek
  için Google Gemini servisine iletilir.

2) Verilerin Kullanım Amacı
Verileriniz yalnızca uygulamanın işlevlerini sağlamak (namaz vakti, kıble,
topluluk duaları, senkronizasyon, yapay zeka cevapları) için kullanılır.
Reklam amaçlı kullanılmaz ve satılmaz.

3) Üçüncü Taraf Servisler
• Supabase (kimlik doğrulama ve veri saklama)
• Google Gemini (yapay zeka cevapları)
• Aladhan API (namaz vakitleri), alquran.cloud (Kur'an verileri),
  OpenCage (konum çözümleme), OpenStreetMap (harita)
Bu servislerin kendi gizlilik politikaları geçerlidir.

4) Veri Saklama ve Silme
Hesabınızı ve tüm verilerinizi uygulama içinden
"Ayarlar → Diğer → Hesabı Sil" yolundan kalıcı olarak silebilirsiniz.
Silme işlemi geri alınamaz.

5) Çocukların Gizliliği
Uygulama 13 yaşından küçük çocuklara yönelik değildir ve bilerek bu yaş
grubundan veri toplamaz.

6) Güvenlik
Veriler şifreli bağlantılar (HTTPS) üzerinden iletilir ve erişim, satır
düzeyinde güvenlik (RLS) kurallarıyla yalnızca ilgili kullanıcıyla sınırlandırılır.

7) Değişiklikler
Bu politika zaman zaman güncellenebilir. Önemli değişiklikler uygulama
üzerinden duyurulur.

8) İletişim
Sorularınız için: ${LEGAL_CONTACT_EMAIL}`;

export const TERMS_OF_SERVICE = `Kullanım Koşulları

Son güncelleme: ${LEGAL_LAST_UPDATED}

1) Hizmetin Amacı
İslami Rehber; namaz vakitleri, kıble, Kur'an, dua topluluğu ve bilgilendirme
amaçlı yapay zeka asistanı sunar. İçerikler yalnızca bilgilendirme amaçlıdır ve
fetva niteliği taşımaz. Dini konularda kesin hüküm için yetkili kaynaklara
başvurunuz.

2) Hesap Sorumluluğu
Hesabınızın güvenliğinden ve hesabınızla yapılan işlemlerden siz sorumlusunuz.

3) Topluluk Kuralları (Dua Topluluğu)
• Hakaret, nefret söylemi, reklam, spam veya uygunsuz içerik paylaşılamaz.
• Uygunsuz içerikleri "Şikayet Et" ile bildirebilir, rahatsız olduğunuz
  kullanıcıları "Engelle" ile gizleyebilirsiniz.
• Kurallara aykırı içerik ve hesaplar kaldırılabilir.

4) Yapay Zeka İçeriği
Yapay zeka cevapları hatalı olabilir; kritik konularda doğruluğu teyit ediniz.

5) Sorumluluğun Sınırlandırılması
Uygulama "olduğu gibi" sunulur. Vakit hesaplamaları cihaz konumu ve seçilen
yönteme bağlıdır; oluşabilecek sapmalardan dolayı sorumluluk kabul edilmez.

6) Değişiklikler
Koşullar güncellenebilir. Uygulamayı kullanmaya devam etmeniz güncel koşulları
kabul ettiğiniz anlamına gelir.

7) İletişim
${LEGAL_CONTACT_EMAIL}`;
