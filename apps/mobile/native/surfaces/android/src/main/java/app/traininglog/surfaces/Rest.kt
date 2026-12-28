package app.traininglog.surfaces

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.SystemClock
import android.util.Log
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat

/** One rest between two sets. The end time is the truth; nothing counts down. */
data class Rest(val endsAt: Long, val title: String, val detail: String) {
  /** Counted from boot, so changing the clock or the time zone does not move the alarm. */
  fun elapsedEnd(): Long = SystemClock.elapsedRealtime() + (endsAt - System.currentTimeMillis())

  fun into(intent: Intent): Intent = intent.putExtra(ENDS_AT, endsAt).putExtra(TITLE, title).putExtra(DETAIL, detail)

  companion object {
    private const val ENDS_AT = "endsAt"
    private const val TITLE = "title"
    private const val DETAIL = "detail"

    fun from(intent: Intent?): Rest? {
      val endsAt = intent?.getLongExtra(ENDS_AT, 0) ?: 0
      return if (endsAt == 0L) null else Rest(endsAt, intent?.getStringExtra(TITLE).orEmpty(), intent?.getStringExtra(DETAIL).orEmpty())
    }
  }
}

/**
 * Says once that a rest is over. Two alarms may ask for it: the exact one inside the workout service, and an inexact
 * one from the system in case the app was killed. The end time decides whether it was already said.
 */
object RestAlert {
  const val WORKOUT_CHANNEL = "workout"
  private const val REST_CHANNEL = "rest"
  private const val NOTIFICATION = 2
  private const val TAG = "RestAlert"

  fun createChannels(context: Context) {
    val manager = context.getSystemService(NotificationManager::class.java)
    manager.createNotificationChannel(NotificationChannel(WORKOUT_CHANNEL, context.getString(R.string.surfaces_channel_workout), NotificationManager.IMPORTANCE_LOW))
    manager.createNotificationChannel(
      NotificationChannel(REST_CHANNEL, context.getString(R.string.surfaces_channel_rest), NotificationManager.IMPORTANCE_HIGH).apply {
        enableVibration(true)
        lockscreenVisibility = Notification.VISIBILITY_PUBLIC
      },
    )
  }

  fun expect(context: Context, rest: Rest) {
    prefs(context).edit().putLong(PENDING, rest.endsAt).commit()
    val alarms = context.getSystemService(AlarmManager::class.java)
    alarms.setAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP, rest.elapsedEnd(), backup(context, rest))
  }

  fun isExpected(context: Context, rest: Rest): Boolean = prefs(context).getLong(PENDING, 0) == rest.endsAt

  fun forget(context: Context) {
    prefs(context).edit().remove(PENDING).commit()
    context.getSystemService(AlarmManager::class.java).cancel(backup(context, null))
    NotificationManagerCompat.from(context).cancel(NOTIFICATION)
  }

  @Synchronized
  fun fire(context: Context, rest: Rest, by: String) {
    if (!isExpected(context, rest)) return
    prefs(context).edit().remove(PENDING).commit()
    Log.i(TAG, "rest over, ${System.currentTimeMillis() - rest.endsAt} ms late, by $by")
    context.getSystemService(AlarmManager::class.java).cancel(backup(context, null))
    createChannels(context)
    val notification = NotificationCompat.Builder(context, REST_CHANNEL)
      .setSmallIcon(R.drawable.surfaces_mark)
      .setContentTitle(rest.title)
      .setContentText(rest.detail)
      .setCategory(NotificationCompat.CATEGORY_ALARM)
      .setPriority(NotificationCompat.PRIORITY_HIGH)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setAutoCancel(true)
      .setTimeoutAfter(10 * 60_000)
      .setContentIntent(openApp(context))
      .build()
    val allowed = context.checkSelfPermission("android.permission.POST_NOTIFICATIONS") == PackageManager.PERMISSION_GRANTED
    if (allowed || android.os.Build.VERSION.SDK_INT < 33) NotificationManagerCompat.from(context).notify(NOTIFICATION, notification)
  }

  fun openApp(context: Context): PendingIntent? =
    context.packageManager.getLaunchIntentForPackage(context.packageName)?.let {
      PendingIntent.getActivity(context, 0, it, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    }

  // The same request code and class make it the same alarm, whatever the extras say.
  private fun backup(context: Context, rest: Rest?): PendingIntent {
    val intent = Intent(context, RestReceiver::class.java)
    rest?.into(intent)
    return PendingIntent.getBroadcast(context, 0, intent, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
  }

  private const val PENDING = "endsAt"
  private fun prefs(context: Context) = context.getSharedPreferences("rest", Context.MODE_PRIVATE)
}

class RestReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    Rest.from(intent)?.let { RestAlert.fire(context, it, "backup") }
  }
}
