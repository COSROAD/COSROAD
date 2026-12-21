package com.cosroad.app

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.content.pm.ServiceInfo
import android.location.Location
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import com.google.android.gms.location.FusedLocationProviderClient
import com.google.android.gms.location.LocationCallback
import com.google.android.gms.location.LocationRequest
import com.google.android.gms.location.LocationResult
import com.google.android.gms.location.LocationServices
import com.google.android.gms.location.Priority
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors

/**
 * 운행 중 위치 올리기 — 구글 Fused Location Provider · 포그라운드 서비스(type=location).
 *  · ★ 77-G2: 움직일 때 5초 · 같은 자리(20m 안)면 30초에 한 번(웹 77-C·서버 PUSH_EVERY/PUSH_STILL_MS 와 같은 셈) · 정확도 높음
 *  · ★ 77-G2: 알림줄 작업 단추 「잠시 멈춤 / 다시 켜기」(위치정보법 제24조② 일시 중지) — 멈추면 위치를 **모으지도 보내지도 않는다**
 *    (Fused 요청을 떼고 서버에 pause → 보호자 화면 「잠시 위치를 볼 수 없어요」) · 웹 ⚙ 설정도 같은 길(pauseLive 다리)
 *  · 망이 끊기면 **마지막 점만** 다음에 보낸다(쌓아 두지 않는다 · 이력 0)
 *  · 끝: 웹 stopLive(여섯 갈래) → stopLive 다리 · 서버가 403/404/410 · 만료(서버 끝 시각 · 최대 10시간 — 90-W) · 권한 회수
 *  · ★ 90-W: 최근 앱에서 밀어 닫으면 「잠시 멈춤」만 알린다(운행은 열어 둠 → 다시 열면 「이어 갈까요?」 · 안 열면 서버가 30분 뒤 닫음)
 */
class LiveLocationService : Service() {

    private lateinit var fused: FusedLocationProviderClient
    private val main = Handler(Looper.getMainLooper())
    private val net = Executors.newSingleThreadExecutor()
    private var lastSent: Location? = null
    private var lastSentAt = 0L
    @Volatile private var pending: Location? = null
    private var started = false

    private val callback = object : LocationCallback() {
        override fun onLocationResult(r: LocationResult) {
            val loc = r.lastLocation ?: return
            val now = System.currentTimeMillis()
            val prev = lastSent
            if (prev != null) {
                if (now - lastSentAt < PUSH_MS - 500) return
                if (prev.distanceTo(loc) < STILL_M && now - lastSentAt < FORCE_MS) return
            }
            pending = loc
            push()
        }
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        fused = LocationServices.getFusedLocationProviderClient(this)
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val s = LiveState.session
        if (s == null) { stopSelf(); return START_NOT_STICKY }
        when (intent?.action) {
            ACT_PAUSE -> { setPaused(true, fromWeb = intent.getBooleanExtra("web", false)); return START_NOT_STICKY }
            ACT_RESUME -> { setPaused(false, fromWeb = intent.getBooleanExtra("web", false)); return START_NOT_STICKY }
        }
        startAsForeground()
        if (!started) {
            started = true
            if (!requestUpdates()) { endBy("denied"); return START_NOT_STICKY }
            /* 끝 시각 — 서버가 준 만료와 최대 10시간 가운데 이른 것 · ★ 90-W: 위치를 올릴 때마다 서버 응답으로 늘린다 */
            val now = System.currentTimeMillis()
            LiveState.startAt = now
            LiveState.until = minOf(if (s.expiresAt > now) s.expiresAt else now + MAX_MS, now + MAX_MS)
            scheduleEnd()
        }
        return START_NOT_STICKY        // 프로세스가 죽으면 되살리지 않는다(열쇠가 메모리에만 있다)
    }

    /** ★ 90-W: 끝 시각 확인 — 늘었으면 다시 걸고, 지났으면 끝낸다(한 개만 걸린다) */
    private val endCheck = Runnable {
        if (LiveState.session == null) return@Runnable
        if (System.currentTimeMillis() >= LiveState.until) endBy("stopped") else scheduleEnd()
    }
    private fun scheduleEnd() {
        main.removeCallbacks(endCheck)
        main.postDelayed(endCheck, maxOf(1000L, LiveState.until - System.currentTimeMillis()))
    }

    private fun requestUpdates(): Boolean {
        val req = LocationRequest.Builder(Priority.PRIORITY_HIGH_ACCURACY, PUSH_MS)
            .setMinUpdateIntervalMillis(PUSH_MS)
            .build()
        return try { fused.requestLocationUpdates(req, callback, Looper.getMainLooper()); true } catch (e: SecurityException) { false }
    }

    /** ★ 77-G2: 잠시 멈춤 / 다시 켜기 — 위치 요청을 떼고(붙이고) 서버에 알린 뒤 알림줄·웹을 바꾼다 */
    private fun setPaused(on: Boolean, fromWeb: Boolean) {
        val s = LiveState.session ?: return
        if (LiveState.paused == on) { startAsForeground(); return }
        LiveState.paused = on
        if (on) {
            try { fused.removeLocationUpdates(callback) } catch (_: Exception) {}
            pending = null; lastSent = null; lastSentAt = 0L
        } else if (!requestUpdates()) { endBy("denied"); return }
        startAsForeground()
        /* 웹이 부른 것이면 웹이 이미 서버에 알렸다 — 알림줄 단추로 바꾼 것만 여기서 서버에 알린다 */
        if (!fromWeb) net.execute {
            try {
                val c = URL(s.apiUrl).openConnection() as HttpURLConnection
                c.requestMethod = "POST"; c.doOutput = true
                c.connectTimeout = 8000; c.readTimeout = 8000
                c.setRequestProperty("Content-Type", "application/json")
                val b = JSONObject().put("action", "pause").put("org", s.org).put("carId", s.carId).put("key", s.key).put("paused", on).toString()
                c.outputStream.use { it.write(b.toByteArray(Charsets.UTF_8)) }
                c.responseCode; c.disconnect()
            } catch (_: Exception) {}
        }
        LiveState.onPause?.invoke(on)
    }

    private fun startAsForeground() {
        val nm = getSystemService(NotificationManager::class.java)
        if (nm.getNotificationChannel(CH) == null) {
            nm.createNotificationChannel(NotificationChannel(CH, getString(R.string.live_channel), NotificationManager.IMPORTANCE_LOW))
        }
        val open = PendingIntent.getActivity(
            this, 0, Intent(this, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )
        /* ★ 77-G2: 작업 단추 하나 — 멈춤 중이면 「다시 켜기」, 아니면 「잠시 멈춤」 */
        val paused = LiveState.paused
        val act = PendingIntent.getService(
            this, 1, Intent(this, LiveLocationService::class.java).setAction(if (paused) ACT_RESUME else ACT_PAUSE),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )
        val n: Notification = Notification.Builder(this, CH)
            .setSmallIcon(android.R.drawable.ic_menu_mylocation)
            .setContentTitle(getString(R.string.app_name))
            .setContentText(getString(if (paused) R.string.live_paused else R.string.live_notice))
            .setOngoing(true)
            .setContentIntent(open)
            .addAction(Notification.Action.Builder(null, getString(if (paused) R.string.live_act_resume else R.string.live_act_pause), act).build())
            .build()
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(NOTI_ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION)
        } else {
            startForeground(NOTI_ID, n)
        }
    }

    private fun push() {
        val loc = pending ?: return
        val s = LiveState.session ?: return
        net.execute {
            val body = JSONObject()
                .put("action", "push").put("org", s.org).put("carId", s.carId).put("key", s.key)
                .put("lat", loc.latitude).put("lon", loc.longitude).put("acc", loc.accuracy.toDouble())
                .toString()
            var code = 0
            var exp = 0L
            var ended = false
            try {
                val c = URL(s.apiUrl).openConnection() as HttpURLConnection
                c.requestMethod = "POST"
                c.connectTimeout = 10000; c.readTimeout = 10000
                c.doOutput = true
                c.setRequestProperty("Content-Type", "application/json")
                c.outputStream.use { it.write(body.toByteArray(Charsets.UTF_8)) }
                code = c.responseCode
                /* ★ 90-W: 응답의 끝 시각(위치가 오는 동안 서버가 30분씩 민다) */
                try { val jo = JSONObject(c.inputStream.bufferedReader().use { it.readText() }); exp = jo.optLong("expiresAt", 0L); ended = jo.optString("ended", "").isNotEmpty() } catch (_: Exception) {}   // ★ 90-W 덧붙임 2: 남은 곳 0 → 서버가 닫음
                c.disconnect()
            } catch (_: Exception) { code = 0 }
            main.post {
                if (LiveState.session !== s) return@post
                when (code) {
                    in 200..299 -> {
                        if (pending === loc) pending = null
                        lastSent = loc; lastSentAt = System.currentTimeMillis()
                        if (ended) { endBy("server"); return@post }   // ★ 90-W 덧붙임 2: 마지막 곳 완료 — 서버가 이미 닫았다(stop 안 보냄)
                        val cap = LiveState.startAt + MAX_MS
                        if (exp > LiveState.until) { LiveState.until = minOf(exp, cap); scheduleEnd() }
                    }
                    403, 404, 410 -> endBy("server")
                    else -> { /* 망 끊김 등 — 마지막 점만 남겨 다음 차례에 다시 보낸다(쌓지 않음) */ }
                }
            }
        }
    }

    /** 서비스가 **스스로** 끝낼 때 — 서버에 stop 을 보내고 웹에 알린다 */
    private fun endBy(why: String) {
        val s = LiveState.session
        LiveState.clear()
        /* ★ 90-W: 「closed」(최근 앱에서 밀어 닫음)는 서버에 잠시 멈춤만 — 다시 열면 이어 갈 수 있게 · 그 밖(시간·권한)은 끝 */
        if (s != null && why != "server") {
            net.execute {
                try {
                    val c = URL(s.apiUrl).openConnection() as HttpURLConnection
                    c.requestMethod = "POST"; c.doOutput = true
                    c.connectTimeout = 8000; c.readTimeout = 8000
                    c.setRequestProperty("Content-Type", "application/json")
                    /* ★ 91-O 보정: 까닭을 같이 — 끝 시각이 지나 스스로 끝낸 것(stopped)은 「time」(그 구간 30분 끝 · 서버가 그날 같은 운행을 다시 열 수 있게 둔다) */
                    val b = (if (why == "closed") JSONObject().put("action", "pause").put("paused", true) else JSONObject().put("action", "stop").put("why", if (why == "stopped") "time" else why))
                        .put("org", s.org).put("carId", s.carId).put("key", s.key).toString()
                    c.outputStream.use { it.write(b.toByteArray(Charsets.UTF_8)) }
                    c.responseCode; c.disconnect()
                } catch (_: Exception) {}
            }
        }
        LiveState.onEnded?.invoke(why)
        stopSelf()
    }

    /** 최근 앱 목록에서 밀어 닫으면 끈다 — 공개 창 「앱이 꺼져 있을 때는 모으지 않아요」 */
    override fun onTaskRemoved(rootIntent: Intent?) {
        if (LiveState.session != null) endBy("closed")      // ★ 90-W: 끝이 아니라 잠시 멈춤(다시 열면 이어 가기)
        super.onTaskRemoved(rootIntent)
    }

    override fun onDestroy() {
        try { fused.removeLocationUpdates(callback) } catch (_: Exception) {}
        main.removeCallbacksAndMessages(null)
        pending = null; lastSent = null
        net.shutdown()
        super.onDestroy()
    }

    companion object {
        const val CH = "live"
        const val NOTI_ID = 77
        const val PUSH_MS = 5_000L        // ★ 77-G2: 움직일 때 5초
        const val FORCE_MS = 30_000L      // ★ 77-G2: 멈춰 있을 때(20m 안) 30초
        const val ACT_PAUSE = "com.cosroad.app.LIVE_PAUSE"
        const val ACT_RESUME = "com.cosroad.app.LIVE_RESUME"
        const val STILL_M = 20f
        const val MAX_MS = 24 * 3600 * 1000L   // ★ 91-O 보정: 끝은 서버가 정한다(그 구간 시작 + 30분 · 완료 때 다시 30분 · 응답 expiresAt 을 따름) · 이 값은 안전망
    }
}
