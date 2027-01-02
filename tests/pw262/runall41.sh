# 크롬(Playwright) 묶음 전수 — 41에서 다시 셈. 네 크기(폰·작은폰·태블릿·데스크톱)는 묶음 안에서 돈다.
# ★ 묶음이 아닌 둘은 여기서 안 돈다 — `run268_seed.js`(**씨앗 자료**, 다른 묶음이 require 한다)와
#   `run262.js`(**측정 도구**: 화면 글자를 떠서 `res_262.json` 에 남긴다 · 통과·실패를 내지 않는다).
#   41에서 run262 를 묶음으로 세었다가 「문제 1건」으로 잡혔다 — **통과 문구가 없는 것은 묶음이 아니다.**
# ★ 맨 끝에 「돈 묶음 수」를 찍는다. 기대: 112 · 112 · 0.
# ★ 12-31-2: 「X 실패 1 / 18」·「✘ 실패 5」 처럼 「건」 없는 실패 줄도 실패로 읽는다(전에는 「출력 없음」으로 보였다).
N=0; OK=0; BAD=0
one(){
  N=$((N+1)); printf "%-12s " "$1"
  line=$(node $1 2>&1 | grep -E "(전부 통과|전부 확인|실패 [0-9]+건|실패 [0-9]+|문제 [0-9]+건|Error|error:)" | tail -1)
  if printf '%s' "$line" | grep -qE "(전부 통과|전부 확인)"; then OK=$((OK+1)); echo "$line"
  elif [ -z "$line" ]; then BAD=$((BAD+1)); echo "⚠ 안 돌았다 (출력 없음)"
  else BAD=$((BAD+1)); echo "$line"; fi
}
for f in run263.js run264.js run265.js run266.js run267.js run268.js run269.js run270.js run271.js run271b.js run272.js run273.js run273b.js run274.js run275.js run276.js run277.js run278.js run279.js run280.js run281.js run282.js run283.js run284.js run285.js run287.js run292.js run293.js run294.js run295.js run297.js run298.js run299.js run301.js run302.js run63.js run64.js run65.js run66.js run67.js run68.js run311.js run313.js run314.js run315.js run317.js run318.js run319.js run320.js run322.js run323.js run324.js run325.js run326.js run327.js run328.js run329.js run80a.js run80b.js run80c.js run80d.js run80d2.js run80e.js run80e2.js run77c.js run77d.js run81a.js run77e.js run82a.js run82b.js run83a.js run84a.js run83b.js run85a.js run85b.js run86a.js run86b.js run86c.js run77g.js run89b.js run89c.js run90a.js run90c.js run90b.js run77h.mjs run90d.js run90e.js run90f.js run90g.js run90h.js run90i.js run89d.js run89d2.js run90k.js run89e.js run90l.js run90m.js run90n.js run90s.js run90u.js run90v.js run90y2.js run91a.js run91b.js run90x.js run91c.js run91d.js run90v2.js run90w.js run90z.js run91f.js run91e.js run91g.js run91h.js run91i.js run91j.js run91k.js day91m.js run91o.js run91q.js run91r.js run91u.js run91v.js run91w.js run91x.js run91y.js run92a.js run92b.js run92e.js run92f.js run92g.js run92h.js run92i.js run92j.js run92k.js run92l.js run92m.js run92nb.js run92na.js run92o.js run92p.js run92q.js run92r.js run92s.js run92s2.js run92q2.js run92t.js run92u.js run92v.js run94a.js run94c.js run93b.js run94d.js run94b.js run95c.js run95e.js run97a.js run96a.js run96b.js run96c.js run97b.js run97c.js run99a.js run99a2.js run99b.js run99c.js run99d.js run99e.js run99f.js run100a.js run100b.js run100c.js run104a.js run100d.js run100e.js run100f.js run484.js; do one $f; done
# ★ 12-31-2: 무거워서 여럿 사이에서 흔들리던 묶음 — 맨 끝에 하나씩 따로 돈다.
#   기다리는 시간을 늘려 가리지 않는다 · 여기서도 실패하면 그대로 실패로 센다(묶음 수에 같이 든다).
echo "──── 따로 도는 칸 (하나씩) ────"
for f in run77c2.js run77g2.js run77g3.js run89a.js run90j.js run95a.js run95b.js run91t.js; do one $f; done
echo "────────────────────────────────────────"
echo "돈 묶음 $N 개 · 통과 $OK · 문제 $BAD   (기대: 185 · 185 · 0)"
