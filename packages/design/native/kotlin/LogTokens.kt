// Generated from replica/design/tokens.json by `pnpm generate`. Do not edit.
package app.log.design

/** Colours as ARGB integers, so notifications, Glance widgets and Compose can all use them. */
class LogPalette(
    val bg: Int,
    val surface: Int,
    val surfaceRaised: Int,
    val field: Int,
    val doneRow: Int,
    val border: Int,
    val borderInput: Int,
    val text: Int,
    val textMuted: Int,
    val ink: Int,
    val onInk: Int,
    val pencil: Int,
    val accent: Int,
    val onAccent: Int,
    val accentSoft: Int,
    val focus: Int,
    val rest: Int,
    val restDeep: Int,
    val onRest: Int,
    val restSoft: Int,
    val restText: Int,
    val record: Int,
    val onRecord: Int,
    val recordText: Int,
    val danger: Int,
    val onDanger: Int,
    val dangerSoft: Int,
    val warning: Int,
    val warningSoft: Int,
    val success: Int,
    val data1: Int,
    val data2: Int,
    val data3: Int,
    val data4: Int,
    val bodyBase: Int,
    val bodyLine: Int,
    val muscle1: Int,
    val muscle2: Int,
    val muscle3: Int,
    val muscle4: Int,
    val plateRed: Int,
    val plateBlue: Int,
    val plateYellow: Int,
    val plateGreen: Int,
    val plateWhite: Int,
    val plateBlack: Int,
    val plateSteel: Int,
    val onPlateDark: Int,
    val onPlateLight: Int,
) {
    companion object {
        val light = LogPalette(
            bg = 0xFFEBEEED.toInt(),
            surface = 0xFFFFFFFF.toInt(),
            surfaceRaised = 0xFFFFFFFF.toInt(),
            field = 0xFFEEF1F0.toInt(),
            doneRow = 0xFFDDE4E1.toInt(),
            border = 0xFFCFD5D3.toInt(),
            borderInput = 0xFF6F7976.toInt(),
            text = 0xFF0E1211.toInt(),
            textMuted = 0xFF505A57.toInt(),
            ink = 0xFF0E1211.toInt(),
            onInk = 0xFFFFFFFF.toInt(),
            pencil = 0xFF59635F.toInt(),
            accent = 0xFF1B2220.toInt(),
            onAccent = 0xFFFFFFFF.toInt(),
            accentSoft = 0xFFDDE2E0.toInt(),
            focus = 0xFF0E1211.toInt(),
            rest = 0xFF005E64.toInt(),
            restDeep = 0xFF00474C.toInt(),
            onRest = 0xFFFFFFFF.toInt(),
            restSoft = 0xFFD2E7E7.toInt(),
            restText = 0xFF005E64.toInt(),
            record = 0xFFF2B01E.toInt(),
            onRecord = 0xFF1A1300.toInt(),
            recordText = 0xFF775000.toInt(),
            danger = 0xFFAE2012.toInt(),
            onDanger = 0xFFFFFFFF.toInt(),
            dangerSoft = 0xFFFBE4E0.toInt(),
            warning = 0xFF7D4A00.toInt(),
            warningSoft = 0xFFFCEBCF.toInt(),
            success = 0xFF1A6A3A.toInt(),
            data1 = 0xFFBB1F0E.toInt(),
            data2 = 0xFF2B6FD6.toInt(),
            data3 = 0xFFC0851E.toInt(),
            data4 = 0xFF1E997F.toInt(),
            bodyBase = 0xFFDCE1DF.toInt(),
            bodyLine = 0xFF7C8783.toInt(),
            muscle1 = 0xFFE09A8B.toInt(),
            muscle2 = 0xFFCC6555.toInt(),
            muscle3 = 0xFFA93A2D.toInt(),
            muscle4 = 0xFF731A13.toInt(),
            plateRed = 0xFFC0272D.toInt(),
            plateBlue = 0xFF1F5FBF.toInt(),
            plateYellow = 0xFFF0B90B.toInt(),
            plateGreen = 0xFF1E7F43.toInt(),
            plateWhite = 0xFFF7F9F8.toInt(),
            plateBlack = 0xFF2A302E.toInt(),
            plateSteel = 0xFF8D9995.toInt(),
            onPlateDark = 0xFFFFFFFF.toInt(),
            onPlateLight = 0xFF14110A.toInt(),
        )
        val dark = LogPalette(
            bg = 0xFF000000.toInt(),
            surface = 0xFF161918.toInt(),
            surfaceRaised = 0xFF212625.toInt(),
            field = 0xFF262B2A.toInt(),
            doneRow = 0xFF303937.toInt(),
            border = 0xFF343B39.toInt(),
            borderInput = 0xFF7F8B87.toInt(),
            text = 0xFFF5F7F6.toInt(),
            textMuted = 0xFFA9B3B0.toInt(),
            ink = 0xFFF5F7F6.toInt(),
            onInk = 0xFF0E1211.toInt(),
            pencil = 0xFF9BA6A2.toInt(),
            accent = 0xFFF1F4F3.toInt(),
            onAccent = 0xFF0E1211.toInt(),
            accentSoft = 0xFF2E3533.toInt(),
            focus = 0xFFF5F7F6.toInt(),
            rest = 0xFF6AD4CE.toInt(),
            restDeep = 0xFFA5E8E3.toInt(),
            onRest = 0xFF00201F.toInt(),
            restSoft = 0xFF0E3638.toInt(),
            restText = 0xFF6AD4CE.toInt(),
            record = 0xFFF7BE3B.toInt(),
            onRecord = 0xFF1A1300.toInt(),
            recordText = 0xFFF7BE3B.toInt(),
            danger = 0xFFFF8B7B.toInt(),
            onDanger = 0xFF2A0500.toInt(),
            dangerSoft = 0xFF46160F.toInt(),
            warning = 0xFFF3B562.toInt(),
            warningSoft = 0xFF3D2A0C.toInt(),
            success = 0xFF6FD08F.toInt(),
            data1 = 0xFFC94450.toInt(),
            data2 = 0xFF2F72D2.toInt(),
            data3 = 0xFFCB9011.toInt(),
            data4 = 0xFF12B797.toInt(),
            bodyBase = 0xFF39413F.toInt(),
            bodyLine = 0xFF87928E.toInt(),
            muscle1 = 0xFF8C3C32.toInt(),
            muscle2 = 0xFFB84E41.toInt(),
            muscle3 = 0xFFE07B6C.toInt(),
            muscle4 = 0xFFFFBDB1.toInt(),
            plateRed = 0xFFC0272D.toInt(),
            plateBlue = 0xFF1F5FBF.toInt(),
            plateYellow = 0xFFF0B90B.toInt(),
            plateGreen = 0xFF1E7F43.toInt(),
            plateWhite = 0xFFF7F9F8.toInt(),
            plateBlack = 0xFF4A5450.toInt(),
            plateSteel = 0xFF8D9995.toInt(),
            onPlateDark = 0xFFFFFFFF.toInt(),
            onPlateLight = 0xFF14110A.toInt(),
        )
    }
}

/** Sizes in dp, text sizes in sp. */
object LogMetrics {
    const val touchDp = 44
    const val gutterDp = 16
    const val buttonDp = 52
    const val buttonSmDp = 44
    const val tickDp = 36
    const val rowSetDp = 48
    const val rowListDp = 56
    const val keyDp = 54
    const val restBarDp = 72
    const val miniBarDp = 60
    const val tabBarDp = 56
    const val readableDp = 640
    const val radiusMarkDp = 2
    const val radiusSmDp = 6
    const val radiusMdDp = 10
    const val radiusLgDp = 18
    const val radiusPillDp = 999
    const val captionSp = 13
    const val smallSp = 15
    const val labelSp = 15
    const val bodySp = 17
    const val strongSp = 17
    const val titleSp = 21
    const val headingSp = 28
    const val figureSmSp = 16
    const val figureSp = 22
    const val figurePencilSp = 22
    const val figureNowSp = 34
    const val figureNowPencilSp = 34
    const val figureKeySp = 28
    const val figureRestSp = 46
    const val figureHeroSp = 72
}
