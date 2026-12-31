package com.cosroad.app

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.app.AlertDialog
import android.app.DownloadManager
import android.content.ActivityNotFoundException
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.os.Handler
import android.os.Looper
import android.print.PrintManager
import android.provider.MediaStore
import android.util.Base64
import android.graphics.Color
import android.util.Log
import android.view.MotionEvent
import android.view.ViewGroup
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.view.WindowManager
import android.webkit.CookieManager
import android.webkit.GeolocationPermissions
import android.webkit.JavascriptInterface
import android.webkit.PermissionRequest
import android.webkit.URLUtil
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import android.window.OnBackInvokedDispatcher
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL

/**
 * 코스로드 기사용 앱 — 화면은 웹앱(https://cosroad.com/?app=android) 그대로, 위치만 앱이 올린다(77-E).
 * ★ 위치 깃발은 **웹(LIVE_APP_ON)·서버(LIVE_ON)** 에 있다 — 앱은 웹이 다리로 부를 때만 위치를 올린다.
 */
class MainActivity : Activity() {

    private lateinit var web: WebView
    private lateinit var swipe: SwipeRefreshLayout
    private val main = Handler(Looper.getMainLooper())
    @Volatile private var pageHost: String = ""
    @Volatile private var scrollUp = false
    private var fileCb: ValueCallback<Array<Uri>>? = null
    private var geoCb: (() -> Unit)? = null
    private var permAfter: ((Boolean) -> Unit)? = null
    private var camReq: PermissionRequest? = null
    private var pendingSave: Triple<String, String, ByteArray>? = null
    private var lastBack = 0L

    private val startUrl: String by lazy {
        val x = intent?.getStringExtra("startUrl") ?: ""
        if (BuildConfig.DEBUG && x.startsWith("http://10.0.2.2:")) x else START_URL
    }
    private val liveApi: String by lazy {
        val x = intent?.getStringExtra("liveApi") ?: ""
        if (BuildConfig.DEBUG && x.startsWith("http://10.0.2.2:")) x else LiveState.LIVE_API
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        web = WebView(this)
        swipe = SwipeRefreshLayout(this)
        /* ★★ 90-Y(사장님 12-16 11:01 APK 실운행): WebView 를 **화면 크기로**(MATCH_PARENT) 넣는다.
           전에는 기본 LayoutParams(WRAP_CONTENT)라 크롬 WebView 가 **vh·dvh·svh 를 0 으로** 셈했다(에뮬레이터 API 36 실측 —
           `100vh` = 0 · `100%` = 915) → `max-height:90vh` 인 출발 알림 시트·모달이 높이 0 으로 줄어 **맨 윗줄만 화면 끝에** 보였다. */
        swipe.addView(web, ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
        setContentView(swipe)
        applySystemBars()

        val st = web.settings
        st.javaScriptEnabled = true
        st.domStorageEnabled = true                 // 로그인 유지(localStorage) — IndexedDB 는 기본으로 켜져 있다
        st.setGeolocationEnabled(true)
        st.javaScriptCanOpenWindowsAutomatically = true
        st.setSupportMultipleWindows(true)          // window.open → onCreateWindow → 바깥 브라우저
        st.mediaPlaybackRequiresUserGesture = true
        st.allowFileAccess = false
        st.allowContentAccess = false
        st.mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
        st.userAgentString = st.userAgentString + " CosroadAndroid/" + BuildConfig.VERSION_CODE
        applyTextZoom()
        /* ★★ 101-A(사장님 12-31): 두 손가락 확대 — 웹에서 viewport 의 maximum-scale 을 풀어도 WebView 는 기본이 확대 꺼짐이라 막혀 있었다.
           확대 단추(+/-)는 안 보인다. 막을 곳은 웹이 viewport 로 정한다(출석 기기·아이폰은 maximum-scale=1 그대로 → 확대 안 됨). */
        st.setSupportZoom(true)
        st.builtInZoomControls = true
        st.displayZoomControls = false
        CookieManager.getInstance().setAcceptCookie(true)

        web.addJavascriptInterface(Bridge(), "CosroadNative")
        web.webViewClient = Client()
        web.webChromeClient = Chrome()
        web.setDownloadListener { url, _, cd, mime, _ -> downloadHttp(url, cd, mime) }

        swipe.setOnChildScrollUpCallback { _, _ -> scrollUp || multiTouch || web.scrollY > 0 }
        swipe.setOnRefreshListener { web.reload() }

        LiveState.onEnded = { why -> main.post { liveEnded(why) } }
        LiveState.onPause = { on -> main.post { notifyWeb(if (on) "paused" else "resumed") } }   // ★ 77-G2

        if (Build.VERSION.SDK_INT >= 33) {
            onBackInvokedDispatcher.registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT) { handleBack() }
        }
        if (savedInstanceState != null) web.restoreState(savedInstanceState) else web.loadUrl(startUrl)
    }

    /** ★★ 101-A: 두 손가락으로 확대하는 동안은 끌어서 새로고침을 안 한다 — 맨 위에서 손가락을 벌리면 한 손가락이 아래로 움직여
        새로고침이 시작될 수 있다. 화면(뷰)보다 먼저 받는 자리라 새로고침 판정(움직임) 전에 손가락 수가 적힌다 · 손을 다 떼면 풂 */
    @Volatile private var multiTouch = false
    override fun dispatchTouchEvent(ev: MotionEvent): Boolean {
        when (ev.actionMasked) {
            MotionEvent.ACTION_DOWN -> multiTouch = false
            MotionEvent.ACTION_POINTER_DOWN -> multiTouch = true
            MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> multiTouch = false
        }
        return super.dispatchTouchEvent(ev)
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        web.saveState(outState)
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        applyTextZoom()
    }

    /** 글자 크기 — 폰 설정의 글꼴 크기를 따르되 ★ 90-Y: **상한 115%**(85~115) — 큰 글씨를 원하는 분도 어느 정도 커지되 화면이 깨지지 않게
        (전에는 200% 까지 따라가 크롬보다 통째로 커지고 머리줄이 밀렸다) */
    private fun applyTextZoom() {
        web.settings.textZoom = (resources.configuration.fontScale * 100).toInt().coerceIn(85, 115)
    }

    /** ★★ 90-Y: 맨 위 상태바·맨 아래 내비(제스처) 막대·키보드만큼 안쪽 여백 — targetSdk 36 은 Android 15+ 에서 화면 끝까지 그리기가 강제라
        WebView 가 상태바·내비 막대 밑에 깔렸다(머리 글자 겹침 · 아래 단추 줄 가림). 웹은 손대지 않고 바깥 틀(swipe)에 여백을 준다 —
        웹에는 `env(safe-area-inset-*)` 가 없어 두 번 띄워지지 않는다. API 30~34 도 같은 길(decorFitsSystemWindows false)로 맞춘다.
        여백 자리는 흰 바탕 · 상태바·내비 막대 아이콘은 어둡게(흰 머리와 어울리게). API 26~29 는 종전대로(창이 막대를 비켜 그린다). */
    private fun applySystemBars() {
        if (Build.VERSION.SDK_INT < 30) return
        window.setDecorFitsSystemWindows(false)
        swipe.setBackgroundColor(Color.WHITE)
        window.insetsController?.setSystemBarsAppearance(
            WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS or WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS,
            WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS or WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS)
        swipe.setOnApplyWindowInsetsListener { v, ins ->
            val bars = ins.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout())
            val ime = ins.getInsets(WindowInsets.Type.ime())
            v.setPadding(bars.left, bars.top, bars.right, maxOf(bars.bottom, ime.bottom))
            WindowInsets.CONSUMED
        }
        swipe.requestApplyInsets()
    }

    // ── 뒤로 ── 창 닫기(웹의 뒤로) → 화면 뒤로 → 끝에서 두 번 누르면 나감
    @Deprecated("Android 13 이상은 OnBackInvokedCallback")
    override fun onBackPressed() { handleBack() }

    private fun handleBack() {
        if (web.canGoBack()) { web.goBack(); return }
        val now = System.currentTimeMillis()
        if (now - lastBack < 2000) { finish(); return }
        lastBack = now
        Toast.makeText(this, R.string.back_again, Toast.LENGTH_SHORT).show()
    }

    override fun onDestroy() {
        LiveState.onEnded = null
        LiveState.onPause = null
        /* 앱을 닫으면(뒤로 두 번) 위치도 끈다 — 공개 창에 「앱이 꺼져 있을 때는 모으지 않아요」 */
        if (isFinishing) stopLiveNow(send = "pause")      // ★ 90-W: 끝이 아니라 잠시 멈춤 — 다시 열면 「이어 갈까요?」
        web.destroy()
        super.onDestroy()
    }

    // ── 주소 ──
    private fun hostOf(url: String?): String = try { Uri.parse(url ?: "").host ?: "" } catch (_: Exception) { "" }
    private fun trusted(host: String): Boolean =
        host in TRUSTED || (BuildConfig.DEBUG && host == "10.0.2.2")

    private fun openOutside(url: String) {
        try {
            startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)).addCategory(Intent.CATEGORY_BROWSABLE))
        } catch (_: ActivityNotFoundException) {
            Toast.makeText(this, R.string.no_app, Toast.LENGTH_SHORT).show()
        }
    }

    /** ★★ 90-Y2: T맵 열기 한 벌 — 웹 다리 `openTmap` 과 WebView 의 tmap: 주소가 같이 쓴다.
        ① 보기(VIEW)+BROWSABLE ② BROWSABLE 없이(그 범주를 안 단 앱 대비) ③ T맵 패키지를 콕 집어 ④ 없으면 스토어(market: → 플레이 웹).
        확인 창 0 · 돌려주는 값 "app"|"store"|"none" 은 로그에만(주소·좌표는 안 적는다). */
    private fun openTmapUrl(url: String): String {
        val uri = Uri.parse(url)
        val tries = listOf(
            Intent(Intent.ACTION_VIEW, uri).addCategory(Intent.CATEGORY_BROWSABLE),
            Intent(Intent.ACTION_VIEW, uri),
            Intent(Intent.ACTION_VIEW, uri).setPackage(TMAP_PKG))
        for (it in tries) {
            try { startActivity(it); Log.i(TAG, "tmap app"); return "app" } catch (_: ActivityNotFoundException) {} catch (_: SecurityException) {}
        }
        for (s in listOf("market://details?id=$TMAP_PKG", "https://play.google.com/store/apps/details?id=$TMAP_PKG")) {
            try { startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(s))); toast(getString(R.string.tmap_install)); Log.i(TAG, "tmap store"); return "store" } catch (_: ActivityNotFoundException) {}
        }
        Log.i(TAG, "tmap none"); toast(getString(R.string.no_app)); return "none"
    }

    /** intent:// — 카톡 공유·T맵·네이버 지도 등. 못 열면 fallback 주소 → 스토어 */
    private fun openIntentUrl(url: String) {
        try {
            val it = Intent.parseUri(url, Intent.URI_INTENT_SCHEME)
            it.addCategory(Intent.CATEGORY_BROWSABLE)
            it.component = null
            it.selector = null
            try { startActivity(it); return } catch (_: ActivityNotFoundException) {}
            val fb = it.getStringExtra("browser_fallback_url")
            if (!fb.isNullOrEmpty() && (fb.startsWith("https://") || fb.startsWith("http://"))) { openOutside(fb); return }
            val pkg = it.`package`
            if (!pkg.isNullOrEmpty()) { openOutside("market://details?id=$pkg"); return }
        } catch (_: Exception) {}
        Toast.makeText(this, R.string.no_app, Toast.LENGTH_SHORT).show()
    }

    private inner class Client : WebViewClient() {
        override fun shouldOverrideUrlLoading(view: WebView, req: WebResourceRequest): Boolean {
            val url = req.url.toString()
            val scheme = (req.url.scheme ?: "").lowercase()
            return when (scheme) {
                "http", "https" -> if (trusted(req.url.host ?: "")) false else { openOutside(url); true }
                "intent" -> { openIntentUrl(url); true }
                "about", "javascript", "blob", "data" -> false
                "tmap" -> { openTmapUrl(url); true }      // ★ 90-Y2: 옛 화면(iframe·주소 이동)도 같은 한 벌
                else -> { openOutside(url); true }       // tel: sms: mailto: tmap: nmap: kakao… → 그 앱으로
            }
        }

        override fun onPageStarted(view: WebView, url: String?, favicon: android.graphics.Bitmap?) {
            pageHost = hostOf(url)
            /* 새로 받기·로그아웃 새로 받기 — 웹의 위치 상태가 사라지므로 앱 쪽도 끈다(웹과 같은 셈) */
            if (LiveState.session != null) stopLiveNow(send = "pause")   // ★ 90-W: 새로 받은 웹이 「이어 갈까요?」를 묻는다(그만이면 웹이 끝낸다)
        }

        override fun doUpdateVisitedHistory(view: WebView, url: String?, isReload: Boolean) {
            pageHost = hostOf(url)
        }

        override fun onPageFinished(view: WebView, url: String?) {
            swipe.isRefreshing = false
            if (trusted(hostOf(url))) view.evaluateJavascript(SHIM, null)
        }
    }

    private inner class Chrome : WebChromeClient() {
        override fun onShowFileChooser(view: WebView, cb: ValueCallback<Array<Uri>>, p: FileChooserParams): Boolean {
            fileCb?.onReceiveValue(null)
            fileCb = cb
            return try {
                startActivityForResult(p.createIntent(), REQ_FILE); true
            } catch (_: ActivityNotFoundException) {
                fileCb = null; false
            }
        }

        override fun onPermissionRequest(request: PermissionRequest) {
            main.post {
                if (!trusted(hostOf(request.origin.toString()))) { request.deny(); return@post }
                val wantsCam = request.resources.contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE)
                if (!wantsCam) { request.deny(); return@post }
                if (has(Manifest.permission.CAMERA)) { request.grant(arrayOf(PermissionRequest.RESOURCE_VIDEO_CAPTURE)); return@post }
                camReq = request
                requestPermissions(arrayOf(Manifest.permission.CAMERA), REQ_CAM)
            }
        }

        override fun onGeolocationPermissionsShowPrompt(origin: String, callback: GeolocationPermissions.Callback) {
            if (!trusted(hostOf(origin))) { callback.invoke(origin, false, false); return }
            if (hasLocation()) { callback.invoke(origin, true, false); return }
            /* 출퇴근 위치 한 번 — 웹은 5초 안에 답이 없으면 「위치 없음」으로 넘어간다(로그인을 막지 않는다) */
            withLocationPermission { ok -> callback.invoke(origin, ok, false) }
        }

        /** window.open — 바깥 브라우저로 */
        override fun onCreateWindow(view: WebView, isDialog: Boolean, isUserGesture: Boolean, resultMsg: android.os.Message): Boolean {
            val tmp = WebView(this@MainActivity)
            tmp.webViewClient = object : WebViewClient() {
                override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest): Boolean {
                    val u = r.url.toString()
                    if (u.startsWith("intent:")) openIntentUrl(u) else openOutside(u)
                    v.destroy(); return true
                }
            }
            val tr = resultMsg.obj as WebView.WebViewTransport
            tr.webView = tmp
            resultMsg.sendToTarget()
            return true
        }
    }

    @Deprecated("단순 화면 하나 — 결과 API 대신 종전 방식")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        if (requestCode == REQ_FILE) {
            fileCb?.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode, data))
            fileCb = null
            return
        }
        super.onActivityResult(requestCode, resultCode, data)
    }

    // ── 권한 ──
    private fun has(p: String) = checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED
    private fun hasLocation() = has(Manifest.permission.ACCESS_FINE_LOCATION) || has(Manifest.permission.ACCESS_COARSE_LOCATION)

    /** ★ 눈에 띄는 공개 → 동의해야 권한을 묻는다(Play 규정). 이미 있으면 묻지 않는다. 배경 위치는 묻지 않는다. */
    private fun withLocationPermission(done: (Boolean) -> Unit) {
        if (hasLocation()) { done(true); return }
        AlertDialog.Builder(this)
            .setTitle(R.string.disclosure_title)
            .setMessage(R.string.disclosure_body)
            .setCancelable(false)
            .setPositiveButton(R.string.disclosure_ok) { _, _ ->
                permAfter = done
                val ps = mutableListOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION)
                if (Build.VERSION.SDK_INT >= 33) ps.add(Manifest.permission.POST_NOTIFICATIONS)
                requestPermissions(ps.toTypedArray(), REQ_LOC)
            }
            .setNegativeButton(R.string.disclosure_no) { _, _ -> done(false) }
            .show()
    }

    /** ★ 90-Z: 로그인 때 위치 동의 모달(웹 · 눈에 띄는 공개)을 지난 뒤 — 시스템 권한 창만 차례로(위치 사용 중 · 13+ 알림) · 이미 있으면 바로 ok */
    private fun askLivePermsNow() {
        val ps = mutableListOf<String>()
        if (!hasLocation()) { ps.add(Manifest.permission.ACCESS_FINE_LOCATION); ps.add(Manifest.permission.ACCESS_COARSE_LOCATION) }
        if (Build.VERSION.SDK_INT >= 33 && !has(Manifest.permission.POST_NOTIFICATIONS)) ps.add(Manifest.permission.POST_NOTIFICATIONS)
        if (ps.isEmpty()) { notifyPerm(true); return }
        permAfter = { ok -> notifyPerm(ok) }
        requestPermissions(ps.toTypedArray(), REQ_LOC)
    }
    private fun notifyPerm(ok: Boolean) {
        web.evaluateJavascript("window.__cosNativePerm && window.__cosNativePerm(" + (if (ok) "true" else "false") + ")", null)
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        when (requestCode) {
            REQ_LOC -> { val cb = permAfter; permAfter = null; cb?.invoke(hasLocation()) }
            REQ_CAM -> {
                val r = camReq; camReq = null
                if (r != null) { if (has(Manifest.permission.CAMERA)) r.grant(arrayOf(PermissionRequest.RESOURCE_VIDEO_CAPTURE)) else r.deny() }
            }
            REQ_STORE -> {
                val p = pendingSave; pendingSave = null
                if (p != null) { if (has(Manifest.permission.WRITE_EXTERNAL_STORAGE)) writeDownload(p.first, p.second, p.third) else toast(getString(R.string.save_failed)) }
            }
        }
    }

    // ── 위치 올리기 ──
    private fun startLiveNow(s: LiveSession) {
        withLocationPermission { ok ->
            if (!ok) { notifyWeb("denied"); return@withLocationPermission }
            LiveState.session = s
            startForegroundService(Intent(this, LiveLocationService::class.java))
            window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)   // 웹의 Wake Lock 대신
        }
    }

    /** 앱 쪽에서 끈다 — send="stop" 이면 서버에도 끝을, "pause" 면 잠시 멈춤을 알린다(★ 90-W: 새로 받기·앱 닫기는 pause — 다시 열면 이어 가기) · null 이면 알리지 않는다(웹이 알린다) */
    private fun stopLiveNow(send: String?) {
        val s = LiveState.session
        LiveState.clear()                                       // ★ 열쇠 지움(메모리)
        stopService(Intent(this, LiveLocationService::class.java))
        window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        if (send != null && s != null) {
            Thread {
                try {
                    val c = URL(s.apiUrl).openConnection() as HttpURLConnection
                    c.requestMethod = "POST"; c.doOutput = true
                    c.connectTimeout = 8000; c.readTimeout = 8000
                    c.setRequestProperty("Content-Type", "application/json")
                    val b = (if (send == "pause") JSONObject().put("action", "pause").put("paused", true) else JSONObject().put("action", "stop"))
                        .put("org", s.org).put("carId", s.carId).put("key", s.key).toString()
                    c.outputStream.use { it.write(b.toByteArray(Charsets.UTF_8)) }
                    c.responseCode; c.disconnect()
                } catch (_: Exception) {}
            }.start()
        }
    }

    private fun liveEnded(why: String) {
        window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        notifyWeb(why)
    }

    private fun notifyWeb(why: String) {
        val w = if (why in listOf("denied", "stopped", "server", "paused", "resumed")) why else "stopped"
        web.evaluateJavascript("window.__cosNativeEvent && window.__cosNativeEvent('$w')", null)
    }

    // ── 내려받기 ──
    private fun downloadHttp(url: String, cd: String?, mime: String?) {
        if (!(url.startsWith("https://") || url.startsWith("http://"))) return
        try {
            val name = URLUtil.guessFileName(url, cd, mime)
            val r = DownloadManager.Request(Uri.parse(url))
                .setMimeType(mime)
                .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                .setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, name)
            (getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager).enqueue(r)
            toast(getString(R.string.saved_file, name))
        } catch (_: Exception) { toast(getString(R.string.save_failed)) }
    }

    private fun safeName(n: String): String {
        val x = n.replace(Regex("[\\\\/:*?\"<>|\\p{Cntrl}]"), "_").trim()
        return if (x.isEmpty()) "cosroad_" + System.currentTimeMillis() else x.take(120)
    }

    private fun writeDownload(name0: String, mime: String, bytes: ByteArray) {
        val name = safeName(name0)
        try {
            if (Build.VERSION.SDK_INT >= 29) {
                val cv = ContentValues().apply {
                    put(MediaStore.MediaColumns.DISPLAY_NAME, name)
                    put(MediaStore.MediaColumns.MIME_TYPE, mime.ifEmpty { "application/octet-stream" })
                    put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS)
                }
                val uri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv) ?: throw IllegalStateException()
                contentResolver.openOutputStream(uri)!!.use { it.write(bytes) }
            } else {
                @Suppress("DEPRECATION")
                val dir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
                dir.mkdirs()
                File(dir, name).outputStream().use { it.write(bytes) }
            }
            toast(getString(R.string.saved_file, name))
        } catch (_: Exception) { toast(getString(R.string.save_failed)) }
    }

    private fun toast(s: String) = Toast.makeText(this, s, Toast.LENGTH_SHORT).show()

    /** 웹 → 앱 다리. ★ 코스로드 주소에서 연 쪽만 받는다(바깥 페이지는 다리를 써도 아무 일 없음). */
    private inner class Bridge {
        private fun ok() = trusted(pageHost)

        @JavascriptInterface
        fun startLive(json: String): String {
            if (!ok()) return "no"
            val j = try { JSONObject(json) } catch (_: Exception) { return "bad" }
            val key = j.optString("key"); val org = j.optString("org"); val car = j.optString("carId")
            if (key.length < 16 || org.isEmpty() || car.isEmpty()) return "bad"
            val s = LiveSession(org, car, j.optString("leg"), key, j.optLong("expiresAt", 0L), liveApi)
            main.post { startLiveNow(s) }
            return "pending"
        }

        @JavascriptInterface
        fun stopLive(): String {
            if (!ok()) return "no"
            main.post { stopLiveNow(send = null) }              // 웹이 서버에 stop 을 보낸다
            return "ok"
        }

        /** ★ 77-G2: 웹 ⚙ 설정의 「잠시 멈춤 / 다시 켜기」 — 웹이 서버에 먼저 알린 뒤 부른다(앱은 위치 요청만 떼고 붙인다) */
        @JavascriptInterface
        fun pauseLive(on: Boolean): String {
            if (!ok()) return "no"
            if (LiveState.session == null) return "none"
            main.post {
                startService(Intent(this@MainActivity, LiveLocationService::class.java)
                    .setAction(if (on) LiveLocationService.ACT_PAUSE else LiveLocationService.ACT_RESUME).putExtra("web", true))
            }
            return "ok"
        }

        /** ★ 90-Z: 웹 동의 모달 뒤 폰 권한 — "ok"(이미 있음) · "pending"(시스템 창 · 답은 __cosNativePerm) */
        @JavascriptInterface
        fun askLivePerms(): String {
            if (!ok()) return "no"
            val need = !hasLocation() || (Build.VERSION.SDK_INT >= 33 && !has(Manifest.permission.POST_NOTIFICATIONS))
            if (!need) return "ok"
            main.post { askLivePermsNow() }
            return "pending"
        }

        @JavascriptInterface
        fun liveStatus(): String =
            JSONObject().put("running", LiveState.session != null).put("paused", LiveState.paused).put("perm", hasLocation()).toString()

        @JavascriptInterface
        fun saveFile(name: String, mime: String, b64: String) {
            if (!ok()) return
            val bytes = try { Base64.decode(b64, Base64.DEFAULT) } catch (_: Exception) { null }
            main.post {
                if (bytes == null || bytes.isEmpty()) { toast(getString(R.string.save_failed)); return@post }
                if (Build.VERSION.SDK_INT < 29 && !has(Manifest.permission.WRITE_EXTERNAL_STORAGE)) {
                    pendingSave = Triple(name, mime, bytes)
                    requestPermissions(arrayOf(Manifest.permission.WRITE_EXTERNAL_STORAGE), REQ_STORE)
                } else writeDownload(name, mime, bytes)
            }
        }

        @JavascriptInterface
        fun print(title: String) {
            if (!ok()) return
            main.post {
                val pm = getSystemService(Context.PRINT_SERVICE) as PrintManager
                val t = title.ifEmpty { getString(R.string.app_name) }
                pm.print(t, web.createPrintDocumentAdapter(t), null)
            }
        }

        @JavascriptInterface
        fun share(title: String, text: String, url: String) {
            if (!ok()) return
            main.post {
                val body = listOf(text, url).filter { it.isNotEmpty() }.joinToString("\n")
                val it = Intent(Intent.ACTION_SEND).setType("text/plain")
                    .putExtra(Intent.EXTRA_SUBJECT, title).putExtra(Intent.EXTRA_TEXT, body)
                startActivity(Intent.createChooser(it, title.ifEmpty { getString(R.string.app_name) }))
            }
        }

        @JavascriptInterface
        fun setScrollUp(up: Boolean) { scrollUp = up }

        /** ★★ 90-Y2: 웹이 만든 tmap:// 주소를 앱이 바로 연다(숨은 iframe·확인 창 대신) — tmap: 만 받는다 */
        @JavascriptInterface
        fun openTmap(url: String): String {
            if (!ok()) return "no"
            if (!url.startsWith("tmap://")) return "bad"
            main.post { openTmapUrl(url) }
            return "pending"
        }
    }

    companion object {
        const val START_URL = "https://cosroad.com/?app=android"
        val TRUSTED = setOf("cosroad.com", "www.cosroad.com", "cosroad.vercel.app")
        const val TAG = "CosroadApp"
        const val TMAP_PKG = "com.skt.tmap.ku"       // ★ 90-Y2: T맵 플레이 패키지(play.google.com/store/apps/details?id=com.skt.tmap.ku 「티맵」 200 확인)
        const val REQ_FILE = 11
        const val REQ_LOC = 12
        const val REQ_CAM = 13
        const val REQ_STORE = 14

        /** 페이지마다 넣는 작은 받침 — 내려받기(blob)·인쇄·공유·당겨서 새로고침 판정 */
        val SHIM = """
(function(){
  if(window.__cosShim) return; window.__cosShim=1;
  var N=window.CosroadNative; if(!N) return;
  function save(href,name){
    fetch(href).then(function(r){ return r.blob(); }).then(function(b){
      var fr=new FileReader();
      fr.onload=function(){ var s=String(fr.result), i=s.indexOf(','); N.saveFile(String(name||''), b.type||'application/octet-stream', s.slice(i+1)); };
      fr.readAsDataURL(b);
    }).catch(function(){ N.saveFile('', '', ''); });
  }
  var oc=HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click=function(){
    var h=String(this.href||'');
    if(this.hasAttribute('download') && /^(blob|data):/.test(h)){ save(h, this.getAttribute('download')); return; }
    return oc.apply(this, arguments);
  };
  document.addEventListener('click', function(e){
    var a=e.target && e.target.closest && e.target.closest('a[download]');
    if(a && /^(blob|data):/.test(String(a.href||''))){ e.preventDefault(); save(a.href, a.getAttribute('download')); }
  }, true);
  window.print=function(){ N.print(String(document.title||'')); };
  if(!navigator.share){ navigator.share=function(d){ d=d||{}; N.share(String(d.title||''), String(d.text||''), String(d.url||'')); return Promise.resolve(); }; }
  document.addEventListener('touchstart', function(e){
    var up=false, el=e.target;
    if(document.querySelector('.modal-overlay.show')) up=true;
    /* 91-Q: 입력창 안에서 시작한 끌기(번호 글자 끌기·선택)는 당겨서 새로고침으로 넘기지 않는다 — 입력창 밖 맨 위에서 당기면 종전 그대로 새로고침 */
    var t0=e.target, tn=t0 && t0.tagName ? String(t0.tagName).toUpperCase() : '';
    if(t0 && (t0.isContentEditable || tn==='TEXTAREA' || tn==='SELECT' || (tn==='INPUT' && ['button','submit','reset','checkbox','radio','range','file','image','color','hidden'].indexOf(String(t0.type||'text').toLowerCase())<0))) up=true;
    while(!up && el && el!==document.documentElement){
      if(el.scrollTop>0){ var oy=getComputedStyle(el).overflowY; if(oy==='auto'||oy==='scroll') up=true; }
      el=el.parentElement;
    }
    var se=document.scrollingElement||document.documentElement;
    if(se && se.scrollTop>0) up=true;
    N.setScrollUp(up);
  }, {passive:true, capture:true});
})();
""".trimIndent()
    }
}
