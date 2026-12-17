package com.cosroad.app

/**
 * 위치 올리기 한 번(세션)의 값 — **메모리에만** 둔다.
 * ★ 올리기 열쇠(key)는 디스크·로그·인텐트에 남기지 않는다(서비스 인텐트에도 안 싣는다).
 *   앱 프로세스가 죽으면 같이 사라지고, 서버 쪽은 끝 시각(시행일 전 2시간 · 뒤 위치가 30분 안 오면 · 최대 10시간 — 90-W)에 닫힌다.
 */
data class LiveSession(
    val org: String,
    val carId: String,
    val leg: String,
    val key: String,
    val expiresAt: Long,
    val apiUrl: String,
)

object LiveState {
    @Volatile var session: LiveSession? = null

    /** 앱(서비스)이 스스로 끝냈을 때 웹에 알리는 길 — MainActivity 가 붙인다 */
    @Volatile var onEnded: ((String) -> Unit)? = null

    /** ★ 77-G2: 잠시 멈춤 상태 — 알림줄 단추·웹 ⚙ 설정이 바꾼다 · 바뀌면 웹에 알린다(paused|resumed) */
    @Volatile var paused: Boolean = false

    /** ★ 90-W: 끝 시각 — 처음엔 서버가 준 값 · 위치를 올릴 때마다 서버 응답(expiresAt)으로 늘린다(최대 시작 + 10시간) */
    @Volatile var until: Long = 0L
    @Volatile var startAt: Long = 0L
    @Volatile var onPause: ((Boolean) -> Unit)? = null

    /** 출시판 올리기 주소는 **하나로 박혀 있다** — 웹이 주소를 보내지 않는다(다른 곳으로 새지 않게) */
    const val LIVE_API = "https://cosroad.vercel.app/api/live"

    fun clear() { session = null; paused = false; until = 0L; startAt = 0L }
}
