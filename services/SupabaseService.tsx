// Kullanıcının tüm favorilerini getir
import { supabase } from "../database/supabase"; // Supabase bağlantı dosyan

// Favori ekle/çıkar (Toggle)
export const toggleFavorite = async (
  userId: string,
  itemType: string,
  itemId: string,
  contentData: unknown,
) => {
  try {
    // Önce bu favori veritabanında var mı diye bak
    const { data: existing } = await supabase
      .from("favorites")
      .select("id")
      .eq("user_id", userId)
      .eq("item_type", itemType)
      .eq("item_id", itemId)
      .single();

    if (existing) {
      // Varsa sil (Favoriden çıkar)
      await supabase.from("favorites").delete().eq("id", existing.id);
      return false; // Artık favori değil
    } else {
      // Yoksa ekle
      await supabase.from("favorites").insert([
        {
          user_id: userId,
          item_type: itemType,
          item_id: itemId,
          content: contentData,
        },
      ]);
      return true; // Artık favori
    }
  } catch (error) {
    console.error("Favori işlemi hatası:", error);
    return null;
  }
};
export const getAllFavorites = async (userId: string, itemType = "ayah") => {
  try {
    const { data, error } = await supabase
      .from("favorites")
      .select("*")
      .eq("user_id", userId)
      .eq("item_type", itemType)
      .order("created_at", { ascending: false }); // En yeniler en üstte

    if (error) {
      console.error("Favorileri getirme hatası:", error);
      return [];
    }
    return data;
  } catch (error) {
    return [];
  }
};

// Kullanıcının belirli bir suredeki favori ayetlerini getir
export const getFavoritedAyahs = async (userId: string, suraIndex: number) => {
  try {
    const { data, error } = await supabase
      .from("favorites")
      .select("item_id")
      .eq("user_id", userId)
      .eq("item_type", "ayah")
      // Sadece bu sureye ait olanları filtrele (örn: "1-5", "1-7")
      .like("item_id", `${suraIndex}-%`);

    if (error) {
      console.error("Favori çekme hatası:", error);
      return [];
    }

    // Sadece ID'leri içeren bir dizi döndür (["1-1", "1-5"] gibi)
    return data.map((fav) => fav.item_id);
  } catch (error) {
    return [];
  }
};
