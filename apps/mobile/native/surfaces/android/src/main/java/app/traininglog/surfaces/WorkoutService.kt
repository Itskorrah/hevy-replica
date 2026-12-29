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
import android.util.Log
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat

/**
 * Keeps the app alive while a rest runs, so the exact alarm for its end can stay inside it. Such an alarm
 * needs no special permission. The notification counts down by itself; no code runs in between.
 */
class WorkoutService : Service() {
  private val alarms by lazy { getSystemService(AlarmManager::class.java) }
  private val listeners = mutableMapOf<Int, AlarmManager.OnAlarmListener>()

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    val rest = Rest.from(intent)
    if (rest == null) {
      if (listeners.isEmpty()) stopSelf()
      return START_REDELIVER_INTENT
    }
    current = this
    RestAlert.createChannels(this, rest.sound)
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
    try {
      ServiceCompat.startForeground(this, NOTIFICATION, notification, type)
    } catch (error: IllegalStateException) {
      // After killing the app the system may start this again without letting it be in the foreground. The backup alarm still rings.
      Log.w("RestAlert", "no foreground service", error)
      if (listeners.isEmpty()) stopSelf()
      return START_NOT_STICKY
    }
    // It was stopped before it began, or the backup alarm rang while the app was dead.
    if (!RestAlert.isExpected(this, rest)) {
      if (listeners.isEmpty()) stopSelf()
      return START_REDELIVER_INTENT
    }

    listeners.remove(rest.kind)?.let(alarms::cancel)
    val next = AlarmManager.OnAlarmListener {
      RestAlert.fire(this, rest, "service")
      drop(rest.kind)
    }
    listeners[rest.kind] = next
    alarms.setExact(AlarmManager.ELAPSED_REALTIME_WAKEUP, rest.elapsedEnd(), "rest", next, Handler(Looper.getMainLooper()))
    return START_REDELIVER_INTENT
  }

  /** Stops waiting for one of them, and stops altogether when it was the last. */
  private fun drop(kind: Int) {
    listeners.remove(kind)?.let(alarms::cancel)
    if (listeners.isEmpty()) stopSelf()
  }

  override fun onDestroy() {
    current = null
    listeners.values.forEach(alarms::cancel)
    super.onDestroy()
  }

  companion object {
    private const val NOTIFICATION = 1
    private var current: WorkoutService? = null

    fun start(context: Context, rest: Rest) {
      RestAlert.expect(context, rest)
      ContextCompat.startForegroundService(context, rest.into(Intent(context, WorkoutService::class.java)))
    }

    fun stop(context: Context, kind: Int) {
      RestAlert.forget(context, kind)
      current?.drop(kind)
    }
  }
}
