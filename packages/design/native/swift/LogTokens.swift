// Generated from replica/design/tokens.json by `pnpm generate`. Do not edit.
import SwiftUI

/// Colours for light and dark. Live Activities and watch faces are always on black: use `.dark`.
public struct LogPalette: Sendable {
    public let bg: Color
    public let surface: Color
    public let surfaceRaised: Color
    public let field: Color
    public let doneRow: Color
    public let border: Color
    public let borderInput: Color
    public let text: Color
    public let textMuted: Color
    public let ink: Color
    public let onInk: Color
    public let pencil: Color
    public let accent: Color
    public let onAccent: Color
    public let accentSoft: Color
    public let focus: Color
    public let rest: Color
    public let restDeep: Color
    public let onRest: Color
    public let restSoft: Color
    public let restText: Color
    public let record: Color
    public let onRecord: Color
    public let recordText: Color
    public let danger: Color
    public let onDanger: Color
    public let dangerSoft: Color
    public let warning: Color
    public let warningSoft: Color
    public let success: Color
    public let data1: Color
    public let data2: Color
    public let data3: Color
    public let data4: Color
    public let bodyBase: Color
    public let bodyLine: Color
    public let muscle1: Color
    public let muscle2: Color
    public let muscle3: Color
    public let muscle4: Color
    public let plateRed: Color
    public let plateBlue: Color
    public let plateYellow: Color
    public let plateGreen: Color
    public let plateWhite: Color
    public let plateBlack: Color
    public let plateSteel: Color
    public let onPlateDark: Color
    public let onPlateLight: Color

    public static let light = LogPalette(
        bg: Color(hex: 0xEBEEED),
        surface: Color(hex: 0xFFFFFF),
        surfaceRaised: Color(hex: 0xFFFFFF),
        field: Color(hex: 0xEEF1F0),
        doneRow: Color(hex: 0xDDE4E1),
        border: Color(hex: 0xCFD5D3),
        borderInput: Color(hex: 0x6F7976),
        text: Color(hex: 0x0E1211),
        textMuted: Color(hex: 0x505A57),
        ink: Color(hex: 0x0E1211),
        onInk: Color(hex: 0xFFFFFF),
        pencil: Color(hex: 0x59635F),
        accent: Color(hex: 0x1B2220),
        onAccent: Color(hex: 0xFFFFFF),
        accentSoft: Color(hex: 0xDDE2E0),
        focus: Color(hex: 0x0E1211),
        rest: Color(hex: 0x005E64),
        restDeep: Color(hex: 0x00474C),
        onRest: Color(hex: 0xFFFFFF),
        restSoft: Color(hex: 0xD2E7E7),
        restText: Color(hex: 0x005E64),
        record: Color(hex: 0xF2B01E),
        onRecord: Color(hex: 0x1A1300),
        recordText: Color(hex: 0x775000),
        danger: Color(hex: 0xAE2012),
        onDanger: Color(hex: 0xFFFFFF),
        dangerSoft: Color(hex: 0xFBE4E0),
        warning: Color(hex: 0x7D4A00),
        warningSoft: Color(hex: 0xFCEBCF),
        success: Color(hex: 0x1A6A3A),
        data1: Color(hex: 0xBB1F0E),
        data2: Color(hex: 0x2B6FD6),
        data3: Color(hex: 0xC0851E),
        data4: Color(hex: 0x1E997F),
        bodyBase: Color(hex: 0xDCE1DF),
        bodyLine: Color(hex: 0x7C8783),
        muscle1: Color(hex: 0xE09A8B),
        muscle2: Color(hex: 0xCC6555),
        muscle3: Color(hex: 0xA93A2D),
        muscle4: Color(hex: 0x731A13),
        plateRed: Color(hex: 0xC0272D),
        plateBlue: Color(hex: 0x1F5FBF),
        plateYellow: Color(hex: 0xF0B90B),
        plateGreen: Color(hex: 0x1E7F43),
        plateWhite: Color(hex: 0xF7F9F8),
        plateBlack: Color(hex: 0x2A302E),
        plateSteel: Color(hex: 0x8D9995),
        onPlateDark: Color(hex: 0xFFFFFF),
        onPlateLight: Color(hex: 0x14110A)
    )
    public static let dark = LogPalette(
        bg: Color(hex: 0x000000),
        surface: Color(hex: 0x161918),
        surfaceRaised: Color(hex: 0x212625),
        field: Color(hex: 0x262B2A),
        doneRow: Color(hex: 0x303937),
        border: Color(hex: 0x343B39),
        borderInput: Color(hex: 0x7F8B87),
        text: Color(hex: 0xF5F7F6),
        textMuted: Color(hex: 0xA9B3B0),
        ink: Color(hex: 0xF5F7F6),
        onInk: Color(hex: 0x0E1211),
        pencil: Color(hex: 0x9BA6A2),
        accent: Color(hex: 0xF1F4F3),
        onAccent: Color(hex: 0x0E1211),
        accentSoft: Color(hex: 0x2E3533),
        focus: Color(hex: 0xF5F7F6),
        rest: Color(hex: 0x6AD4CE),
        restDeep: Color(hex: 0xA5E8E3),
        onRest: Color(hex: 0x00201F),
        restSoft: Color(hex: 0x0E3638),
        restText: Color(hex: 0x6AD4CE),
        record: Color(hex: 0xF7BE3B),
        onRecord: Color(hex: 0x1A1300),
        recordText: Color(hex: 0xF7BE3B),
        danger: Color(hex: 0xFF8B7B),
        onDanger: Color(hex: 0x2A0500),
        dangerSoft: Color(hex: 0x46160F),
        warning: Color(hex: 0xF3B562),
        warningSoft: Color(hex: 0x3D2A0C),
        success: Color(hex: 0x6FD08F),
        data1: Color(hex: 0xC94450),
        data2: Color(hex: 0x2F72D2),
        data3: Color(hex: 0xCB9011),
        data4: Color(hex: 0x12B797),
        bodyBase: Color(hex: 0x39413F),
        bodyLine: Color(hex: 0x87928E),
        muscle1: Color(hex: 0x8C3C32),
        muscle2: Color(hex: 0xB84E41),
        muscle3: Color(hex: 0xE07B6C),
        muscle4: Color(hex: 0xFFBDB1),
        plateRed: Color(hex: 0xC0272D),
        plateBlue: Color(hex: 0x1F5FBF),
        plateYellow: Color(hex: 0xF0B90B),
        plateGreen: Color(hex: 0x1E7F43),
        plateWhite: Color(hex: 0xF7F9F8),
        plateBlack: Color(hex: 0x4A5450),
        plateSteel: Color(hex: 0x8D9995),
        onPlateDark: Color(hex: 0xFFFFFF),
        onPlateLight: Color(hex: 0x14110A)
    )
    public static func current(_ scheme: ColorScheme) -> LogPalette { scheme == .dark ? .dark : .light }
}

public enum LogMetrics {
    public static let touch: CGFloat = 44
    public static let gutter: CGFloat = 16
    public static let button: CGFloat = 52
    public static let buttonSm: CGFloat = 44
    public static let tick: CGFloat = 36
    public static let rowSet: CGFloat = 48
    public static let rowList: CGFloat = 56
    public static let key: CGFloat = 54
    public static let restBar: CGFloat = 72
    public static let miniBar: CGFloat = 60
    public static let tabBar: CGFloat = 56
    public static let readable: CGFloat = 640
    public static let radiusMark: CGFloat = 2
    public static let radiusSm: CGFloat = 6
    public static let radiusMd: CGFloat = 10
    public static let radiusLg: CGFloat = 18
    public static let radiusPill: CGFloat = 999
}

/// Font files must be listed under UIAppFonts in each target. Sizes scale with Dynamic Type.
public enum LogFont {
    public static let caption = Font.custom("SofiaSans-Regular", size: 13, relativeTo: .footnote)
    public static let small = Font.custom("SofiaSans-Regular", size: 15, relativeTo: .footnote)
    public static let label = Font.custom("SofiaSans-SemiBold", size: 15, relativeTo: .footnote)
    public static let body = Font.custom("SofiaSans-Regular", size: 17, relativeTo: .body)
    public static let strong = Font.custom("SofiaSans-SemiBold", size: 17, relativeTo: .body)
    public static let title = Font.custom("SofiaSans-Bold", size: 21, relativeTo: .title3)
    public static let heading = Font.custom("SofiaSans-ExtraBold", size: 28, relativeTo: .title)
    public static let figureSm = Font.custom("SofiaSansSemiCondensed-Regular", size: 16, relativeTo: .footnote)
    public static let figure = Font.custom("SofiaSansSemiCondensed-Bold", size: 22, relativeTo: .title3)
    public static let figurePencil = Font.custom("SofiaSansSemiCondensed-Regular", size: 22, relativeTo: .title3)
    public static let figureNow = Font.custom("SofiaSansSemiCondensed-Bold", size: 34, relativeTo: .title)
    public static let figureNowPencil = Font.custom("SofiaSansSemiCondensed-Regular", size: 34, relativeTo: .title)
    public static let figureKey = Font.custom("SofiaSans-Regular", size: 28, relativeTo: .title)
    public static let figureRest = Font.custom("SofiaSansSemiCondensed-Bold", size: 46, relativeTo: .title)
    public static let figureHero = Font.custom("SofiaSans-ExtraBold", size: 72, relativeTo: .title)
}

extension Color {
    init(hex: UInt32) {
        self.init(.sRGB, red: Double((hex >> 16) & 0xFF) / 255, green: Double((hex >> 8) & 0xFF) / 255, blue: Double(hex & 0xFF) / 255, opacity: 1)
    }
}
