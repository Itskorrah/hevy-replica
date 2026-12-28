import Foundation

/// What a button outside the app asks for. Surfaces never touch the database: the app applies
/// these when it next runs. One file per command, so two writers cannot damage each other's.
enum SurfaceCommands {
  static var directory: URL {
    URL.documentsDirectory.appending(path: "commands", directoryHint: .isDirectory)
  }

  static func write(type: String, setId: String) throws {
    try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
    let id = UUID().uuidString.lowercased()
    let command: [String: Any] = ["id": id, "type": type, "setId": setId, "at": Int(Date().timeIntervalSince1970 * 1000)]
    let data = try JSONSerialization.data(withJSONObject: command)
    try data.write(to: directory.appending(path: "\(id).json"), options: .atomic)
  }
}
