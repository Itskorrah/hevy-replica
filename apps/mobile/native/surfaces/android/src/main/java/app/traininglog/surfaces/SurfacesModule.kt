package app.traininglog.surfaces

import android.content.Context
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class SurfacesModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("Surfaces")

    // `endsAt` is milliseconds since 1970, the same number the workout stores. A second call moves the rest.
    Function("startRest") { kind: Int, endsAt: Double, title: String, detail: String, sound: String ->
      WorkoutService.start(context, Rest(kind, endsAt.toLong(), title, detail, sound))
    }

    Function("stopRest") { kind: Int ->
      WorkoutService.stop(context, kind)
    }
  }
}
