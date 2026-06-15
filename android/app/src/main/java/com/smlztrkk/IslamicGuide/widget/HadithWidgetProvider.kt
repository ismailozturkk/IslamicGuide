package com.smlztrkk.IslamicGuide.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews
import com.smlztrkk.IslamicGuide.MainActivity
import com.smlztrkk.IslamicGuide.R
import org.json.JSONArray
import java.util.Calendar

class HadithWidgetProvider : AppWidgetProvider() {

    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        for (appWidgetId in appWidgetIds) {
            render(context, appWidgetManager, appWidgetId)
        }
    }

    companion object {
        fun updateAllWidgets(context: Context) {
            val manager = AppWidgetManager.getInstance(context)
            val ids = manager.getAppWidgetIds(
                ComponentName(context, HadithWidgetProvider::class.java)
            )
            for (id in ids) render(context, manager, id)
        }

        private fun render(
            context: Context,
            appWidgetManager: AppWidgetManager,
            appWidgetId: Int
        ) {
            try {
                // Calculate Day of Year
                val calendar = Calendar.getInstance()
                val dayOfYear = calendar.get(Calendar.DAY_OF_YEAR)

                // Read hadiths.json from assets
                val inputStream = context.assets.open("hadiths.json")
                val size = inputStream.available()
                val buffer = ByteArray(size)
                inputStream.read(buffer)
                inputStream.close()
                val jsonString = String(buffer, Charsets.UTF_8)

                // Parse JSON and find hadith
                val jsonArray = JSONArray(jsonString)
                var targetHadithText = ""
                var targetSource = ""
                var targetRumor = ""
                var targetCategory = ""
                var targetId = 1

                for (i in 0 until jsonArray.length()) {
                    val obj = jsonArray.getJSONObject(i)
                    if (obj.getInt("id") == dayOfYear) {
                        targetId = obj.getInt("id")
                        targetCategory = obj.getString("category")
                        targetSource = obj.getString("source")
                        targetRumor = obj.getString("rumor")
                        targetHadithText = "\"" + obj.getString("hadith_text") + "\""
                        break
                    }
                }

                // Fallback if not found
                if (targetHadithText.isEmpty() && jsonArray.length() > 0) {
                    val obj = jsonArray.getJSONObject(0)
                    targetId = obj.getInt("id")
                    targetCategory = obj.getString("category")
                    targetSource = obj.getString("source")
                    targetRumor = obj.getString("rumor")
                    targetHadithText = "\"" + obj.getString("hadith_text") + "\""
                }

                val views = RemoteViews(context.packageName, R.layout.hadith_widget)
                views.setTextViewText(R.id.hadith_id_text, targetId.toString())
                views.setTextViewText(R.id.hadith_category_text, targetCategory)
                views.setTextViewText(R.id.hadith_body_text, targetHadithText)
                views.setTextViewText(R.id.hadith_source_text, targetSource)
                views.setTextViewText(R.id.hadith_rumor_text, targetRumor)

                applyTheme(context, views)

                // Open app on click
                val intent = Intent(context, MainActivity::class.java)
                val pendingIntent = PendingIntent.getActivity(
                    context,
                    0,
                    intent,
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
                )
                views.setOnClickPendingIntent(R.id.hadith_body_text, pendingIntent)

                appWidgetManager.updateAppWidget(appWidgetId, views)
            } catch (e: Exception) {
                e.printStackTrace()
            }
        }

        private fun applyTheme(context: Context, views: RemoteViews) {
            views.tintBackground(R.id.hadith_root, WidgetTheme.surface(context))
            views.setTextColor(R.id.hadith_body_text, WidgetTheme.textPrimary(context))
            views.setTextColor(R.id.hadith_source_text, WidgetTheme.textSecondary(context))
            views.setTextColor(R.id.hadith_rumor_text, WidgetTheme.textMuted(context))
            views.setTextColor(R.id.hadith_category_text, WidgetTheme.accent(context))
            views.setTextColor(R.id.hadith_id_text, WidgetTheme.accent(context))
        }
    }
}
