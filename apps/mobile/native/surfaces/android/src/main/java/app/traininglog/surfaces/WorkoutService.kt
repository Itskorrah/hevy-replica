package app.traininglog.surfaces

import android.app.AlarmManager
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat

/**
 * Keeps the app alive while a workout runs, so the exact alarm for the end of a rest can stay inside it. Such an alarm
 * needs no special permission. The notification counts down by itself; no code runs in between.
 */
class WorkoutService : Service() {
  private val alarms by lazy { getSystemService(AlarmManager::class.java) }
  private var listener: AlarmManager.OnAlarmListener? = null

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    val rest = Rest.from(intent)
    // The system starts the service again after killing it. If the backup alarm rang meanwhile, there is nothing left to do.
    val rang = flags and START_FLAG_REDELIVERY != 0 && rest != null && !RestAlert.isExpected(this, rest)
    if (rest == null || rang) {
      stopSelf()
      return START_NOT_STICKY
    }
    RestAlert.createChannels(this)
    val notification = NotificationCompat.Builder(this, RestAlert.WORKOUT_CHANNEL)
      .setSmallIcon(R.drawable.surfaces_mark)
      .setContentTitle(rest.detail)
      .setOngoing(true)
      .setCategory(NotificationCompat.CATEGORY_WORKOUT)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setWhen(rest.endsAt)
      .setUsesChronometer(true)
      .setChronometerCountDown(true)
      .setContentIntent(RestAlert.openApp(this))
      .build()
    val type = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) ServiceInfo.FOREGROUND_SERVICE_TYPE_HEALTH else 0
    ServiceCompat.startForeground(this, NOTIFICATION, notification, type)

    listener?.let(alarms::cancel)
    val next = AlarmManager.OnAlarmListener {
      listener = null
      RestAlert.fire(this, rest, "service")
    }
    listener = next
    RestAlert.expect(this, rest)
    alarms.setExact(AlarmManager.ELAPSED_REALTIME_WAKEUP, rest.elapsedEnd(), "rest", next, Handler(Looper.getMainLooper()))
    return START_REDELIVER_INTENT
  }

  override fun onDestroy() {
    listener?.let(alarms::cancel)
    super.onDestroy()
  }

  companion object {
    private const val NOTIFICATION = 1

    fun start(context: Context, rest: Rest) {
      ContextCompat.startForegroundService(context, rest.into(Intent(context, WorkoutService::class.java)))
    }

    fun stop(context: Context) {
      RestAlert.forget(context)
      context.stopService(Intent(context, WorkoutService::class.java))
    }
  }
}
