@file:OptIn(kotlin.js.ExperimentalJsExport::class)

package com.nafs.core

import kotlin.js.JsExport

@JsExport
fun parseIndianBoardMinutes(timeStr: String, prayerKey: String): Int {
    val clean = timeStr.trim()
    val sepIdx = clean.indexOfFirst { it == ':' || it == '.' }
    if (sepIdx <= 0 || sepIdx >= clean.length - 1) return -1

    val hRaw = clean.substring(0, sepIdx).filter { it.isDigit() }.toIntOrNull() ?: return -1
    val mRaw = clean.substring(sepIdx + 1).take(2).filter { it.isDigit() }.toIntOrNull() ?: return -1
    if (hRaw !in 0..23 || mRaw !in 0..59) return -1

    // Indian mosque boards display 12-hour times (e.g. 1:30 for Zuhr, 4:45 for Asr, 8:15 for Isha)
    val h24 = if (prayerKey != "FAJR" && hRaw < 12) hRaw + 12 else hRaw
    return h24 * 60 + mRaw
}

@JsExport
fun computeNextJamaatIndex(
    currentMinutesOfDay: Int,
    fajrJamaat: String,
    zuhrJamaat: String,
    asrJamaat: String,
    maghribJamaat: String,
    ishaJamaat: String
): Int {
    val schedule = listOf(
        "FAJR" to parseIndianBoardMinutes(fajrJamaat, "FAJR"),
        "DHUHR" to parseIndianBoardMinutes(zuhrJamaat, "DHUHR"),
        "ASR" to parseIndianBoardMinutes(asrJamaat, "ASR"),
        "MAGHRIB" to parseIndianBoardMinutes(maghribJamaat, "MAGHRIB"),
        "ISHA" to parseIndianBoardMinutes(ishaJamaat, "ISHA")
    )
    for (idx in schedule.indices) {
        val mins = schedule[idx].second
        if (mins >= 0 && mins > currentMinutesOfDay) {
            return idx
        }
    }
    return -1
}

@JsExport
fun formatMinutesFromMidnight(totalMinutes: Int): String {
    if (totalMinutes < 0) return "--:--"
    val normalized = ((totalMinutes % 1440) + 1440) % 1440
    val h = normalized / 60
    val m = normalized % 60
    val hStr = if (h < 10) "0$h" else "$h"
    val mStr = if (m < 10) "0$m" else "$m"
    return "$hStr:$mStr"
}

@JsExport
fun totalMoakkedaUnitsCount(): Int = 6