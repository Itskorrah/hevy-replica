package app.traininglog.surfaces

import android.app.ActivityManager
import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.media.AudioAttributes
import android.net.Uri
import android.os.SystemClock
import android.util.Log
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat

/**
 * One rest between two sets, or the timer the person set by hand: `kind` tells which, and there is one of each at most.
 * The end time is the truth; nothing counts down. `sound` names a file in res/raw, or is empty for none.
 */
data class Rest(val kind: Int, val endsAt: Long, val title: String, val detail: String, val sound: String) {
  /** Counted from boot, so changing the clock or the time zone does not move the alarm. */
  fun elapsedEnd(): Long = SystemClock.elapsedRealtime() + (endsAt - System.currentTimeMillis())

  fun into(intent: Intent): Intent = intent.putExtra(KIND, kind).putExtra(ENDS_AT, endsAt).putExtra(TITLE, title).putExtra(DETAIL, detail).putExtra(SOUND, sound)

  companion object {
    private const val KIND = "kind"
    private const val ENDS_AT = "endsAt"
    private const val TITLE = "title"
    private const val DETAIL = "detail"
    private const val SOUND = "sound"

    fun from(intent: Intent?): Rest? {
      val endsAt = intent?.getLongExtra(ENDS_AT, 0) ?: 0
      if (intent == null || endsAt == 0L) return null
      fun text(name: String) = intent.getStringExtra(name).orEmpty()
      return Rest(intent.getIntExtra(KIND, 0), endsAt, text(TITLE), text(DETAIL), text(SOUND))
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
  private const val SILENT = "none"
  private const val NOTIFICATION = 2 // and 3 for the other kind
  private const val TAG = "RestAlert"

  /** The sound of a channel is fixed once it exists, so each sound has its own and only the one in use is kept. */
  fun createChannels(context: Context, sound: String): String {
    val manager = context.getSystemService(NotificationManager::class.java)
    val id = "$REST_CHANNEL-${sound.ifEmpty { SILENT }}"
    manager.notificationChannels.map { it.id }.filter { it.startsWith(REST_CHANNEL) && it != id }.forEach(manager::deleteNotificationChannel)
    manager.createNotificationChannel(NotificationChannel(WORKOUT_CHANNEL, context.getString(R.string.surfaces_channel_workout), NotificationManager.IMPORTANCE_LOW))
    manager.createNotificationChannel(
      NotificationChannel(id, context.getString(R.string.surfaces_channel_rest), NotificationManager.IMPORTANCE_HIGH).apply {
        enableVibration(true)
        lockscreenVisibility = Notification.VISIBILITY_PUBLIC
        val file = if (sound.isEmpty()) null else Uri.parse("android.resource://${context.packageName}/raw/$sound")
        setSound(file, AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION_EVENT).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build())
      },
    )
    return id
  }

  fun expect(context: Context, rest: Rest) {
    prefs(context).edit().putLong(pending(rest.kind), rest.endsAt).commit()
    val alarms = context.getSystemService(AlarmManager::class.java)
    alarms.setAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP, rest.elapsedEnd(), backup(context, rest.kind, rest))
  }

  fun isExpected(context: Context, rest: Rest): Boolean = prefs(context).getLong(pending(rest.kind), 0) == rest.endsAt

  fun forget(context: Context, kind: Int) {
    prefs(context).edit().remove(pending(kind)).commit()
    context.getSystemService(AlarmManager::class.java).cancel(backup(context, kind, null))
    NotificationManagerCompat.from(context).cancel(NOTIFICATION + kind)
  }

  @Synchronized
  fun fire(context: Context, rest: Rest, by: String) {
    if (!isExpected(context, rest)) return
    prefs(context).edit().remove(pending(rest.kind)).commit()
    val visible = isVisible()
    Log.i(TAG, "rest over, ${System.currentTimeMillis() - rest.endsAt} ms late, by $by, app visible: $visible")
    context.getSystemService(AlarmManager::class.java).cancel(backup(context, rest.kind, null))
    // On screen, the app says it itself, without a banner over the set the person is about to log.
    if (visible) return
    val notification = NotificationCompat.Builder(context, createChannels(context, rest.sound))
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
    if (allowed || android.os.Build.VERSION.SDK_INT < 33) NotificationManagerCompat.from(context).notify(NOTIFICATION + rest.kind, notification)
  }

  /** A service in the foreground alone does not count. */
  private fun isVisible(): Boolean {
    val state = ActivityManager.RunningAppProcessInfo()
    ActivityManager.getMyMemoryState(state)
    return state.importance == ActivityManager.RunningAppProcessInfo.IMPORTANCE_FOREGROUND
  }

  fun openApp(context: Context): PendingIntent? =
    context.packageManager.getLaunchIntentForPackage(context.packageName)?.let {
      PendingIntent.getActivity(context, 0, it, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    }

  // The same request code and class make it the same alarm, whatever the extras say.
  private fun backup(context: Context, kind: Int, rest: Rest?): PendingIntent {
    val intent = Intent(context, RestReceiver::class.java)
    rest?.into(intent)
    return PendingIntent.getBroadcast(context, kind, intent, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
  }

  private fun pending(kind: Int) = "endsAt$kind"
  private fun prefs(context: Context) = context.getSharedPreferences("rest", Context.MODE_PRIVATE)
}

class RestReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    Rest.from(intent)?.let { RestAlert.fire(context, it, "backup") }
  }
}
