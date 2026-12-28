import ExpoModulesCore

/// The ActivityKit types live in the app target (targets/widget/_shared), which a pod cannot
/// import, so the bridge class is found by name.
public class SurfacesModule: Module {
  private var bridge: NSObject.Type? { NSClassFromString("LogSurfaces") as? NSObject.Type }

  public func definition() -> ModuleDefinition {
    Name("Surfaces")

    Function("showWorkout") { (json: String) -> Bool in
      let result = self.bridge?.perform(NSSelectorFromString("showWorkout:"), with: json)
      return (result?.takeUnretainedValue() as? NSNumber)?.boolValue ?? false
    }

    Function("endWorkout") {
      _ = self.bridge?.perform(NSSelectorFromString("endWorkout"))
    }
  }
}
