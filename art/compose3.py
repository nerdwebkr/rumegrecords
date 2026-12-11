# 페이지2 v2: 큰 그림의 방 선(천장·벽 모서리·창문·바닥) + 손그림 느낌으로 다시 그린 3D 카운터 + 아이콘 배치
import cv2, numpy as np, json
INK = (24, 27, 31)
rng = np.random.default_rng(7)

bg = cv2.imread('out2/bg_alpha.png', 0).copy()
H0, W0 = bg.shape                      # 큰 그림 좌표계 (2016×1512)
def E(x0, y0, x1, y1): bg[max(y0,0):y1, max(x0,0):x1] = 0
E(62, 600, 472, 1300)                  # 왼쪽 받침장·카운터 왼쪽 낙서 (커피 아이콘으로 대체)
E(440, 690, 1262, 1148)                # 엉킨 카운터 선 (아래에서 다시 그림)
E(1915, 960, 1975, 1075); E(180, 1255, 215, 1285); E(725, 1212, 850, 1252)
E(430, 120, 910, 168); E(1930, 120, 1995, 165); E(1185, 420, 1215, 500)
E(1185, 540, 1262, 700)                # 스피커 빗금 잔선
E(1665, 120, 1748, 287); E(1700, 321, 1748, 420)   # 창문 위 세로선(조명 줄) 제거
for _y in range(280, 330):                             # 천장선 사이로 삐져나온 줄 토막만 지움 (천장선은 유지)
    _row = bg[_y, 1690:1770] > 60
    _x = 1726 - 1690
    if _row[_x]:
        l = _x
        while l > 0 and _row[l-1]: l -= 1
        r = _x
        while r < len(_row)-1 and _row[r+1]: r += 1
        if r - l < 18: bg[_y, 1690+l:1690+r+1] = 0
E(1030, 625, 1205, 668)                # 원래 선반 판 잔선
E(0, 0, 78, H0); E(1880, 1280, W0, H0)   # 종이 가장자리 잡티
E(560, 1238, 870, 1268); E(895, 115, 960, 145)   # 짧은 토막·점

# ── 손으로 그은 듯한 선: 점들을 부드럽게 잇고 살짝 흔들림 ──
def stroke(canvas, pts, w=10, wobble=1.6):
    pts = np.array(pts, float); out = []
    for i in range(len(pts) - 1):            # 캣멀롬 곡선
        p0 = pts[max(i-1, 0)]; p1 = pts[i]; p2 = pts[i+1]; p3 = pts[min(i+2, len(pts)-1)]
        n = max(int(np.linalg.norm(p2 - p1) / 4), 2)
        for t in np.linspace(0, 1, n, endpoint=False):
            t2, t3 = t*t, t*t*t
            out.append(0.5*((2*p1) + (-p0+p2)*t + (2*p0-5*p1+4*p2-p3)*t2 + (-p0+3*p1-3*p2+p3)*t3))
    out.append(pts[-1]); out = np.array(out)
    noise = np.cumsum(rng.normal(0, wobble * 0.25, (len(out), 2)), axis=0)
    noise -= np.linspace(noise[0], noise[-1], len(out))          # 끝점은 그대로
    out = out + np.clip(noise, -wobble*2, wobble*2)
    S = 4                                                        # 4배로 그려서 줄이면 부드러운 테두리
    big = np.zeros((canvas.shape[0]*S, canvas.shape[1]*S), np.uint8)
    cv2.polylines(big, [np.round(out*S).astype(np.int32)], False, 255, int(w*S), cv2.LINE_AA)
    small = cv2.resize(big, (canvas.shape[1], canvas.shape[0]), interpolation=cv2.INTER_AREA)
    np.maximum(canvas, small, out=canvas)

# ── 카운터 (위에서 내려다본 넓은 윗면: 뒤쪽 모서리 아래 공백이 손님 응대 바테이블, 오른쪽으로 이어져 LP 플레이어가 얹힘) ──
counter = np.zeros_like(bg)
BL, BR = (478, 806), (1232, 794)                          # 윗면 뒤쪽 모서리 (직원이 이 선 위에 붙어 서 있음)
stroke(counter, [BL, (850, 799), BR])
stroke(counter, [BL, (370, 1010), (262, 1228)])           # 왼쪽 윗면 모서리 (앞으로 벌어짐)
stroke(counter, [(452, 812), (342, 1030), (232, 1246)], w=9)   # 왼쪽 상판 두께
stroke(counter, [BR, (1420, 966), (1612, 1140)])          # 오른쪽: 대각선으로 이어져 LP 플레이어 쪽으로
stroke(counter, [(1254, 790), (1440, 958), (1640, 1130)], w=9) # 오른쪽 상판 두께
stroke(counter, [(262, 1228), (380, 1230), (490, 1226)], w=9)   # 왼쪽 앞 모서리를 원래 앞선에 연결
def back_y(x): return BL[1] + (x - BL[0]) * (BR[1] - BL[1]) / (BR[0] - BL[0])
# 앞선(바 테이블 모서리) 높이: 그림에서 열마다 앞선의 위쪽 끝을 찾아 씀
_front = np.maximum(bg, counter)
def front_y(x):
    col = _front[1140:1270, int(min(max(x, 0), _front.shape[1]-1))]
    ys = np.where(col > 90)[0]
    return 1140 + ys[0] if len(ys) else 1200

# ── 직원: 원래 그림(머리·목·어깨) + 원래 어깨선이 내려가던 방향 그대로 이어 내린 몸통 옆선 ──
st = cv2.imread('out2/staff.png', cv2.IMREAD_UNCHANGED)[..., 3][:522]
PADX, EXT = 60, 560
staff = np.zeros((st.shape[0] + EXT, st.shape[1] + 2*PADX), np.uint8)
staff[:st.shape[0], PADX:PADX+st.shape[1]] = st
P = PADX
# 원래 어깨선 위쪽(y≈470)부터 겹쳐 그리기 시작 → 이음새 없이 같은 곡선으로 이어지며 점점 세로로
stroke(staff, [(P+79, 470), (P+74, 500), (P+71, 522), (P+67, 560), (P+63, 620), (P+61, 700), (P+60, 860), (P+60, 1075)], w=21, wobble=1.2)
stroke(staff, [(P+460, 470), (P+469, 500), (P+478, 522), (P+485, 560), (P+489, 620), (P+491, 700), (P+492, 860), (P+492, 1075)], w=21, wobble=1.2)
# 선 굵기: 얼굴·목·몸통은 가늘게(다른 그림과 맞춤), 머리카락은 원래 굵기 유지
thin = cv2.erode(staff, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11)))
mid = cv2.erode(staff, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))   # 몸통(목 아래·어깨·옆선)은 조금 더 굵게
yy, xx = np.mgrid[0:staff.shape[0], 0:staff.shape[1]]
hair = (yy < 205) | ((yy < 335) & ((xx < P + 128) | (xx > P + 405)))
body = yy >= 380
staff = np.where(hair, staff, np.where(body, mid, thin)).astype(np.uint8)
ys, xs = np.where(staff > 40); staff = staff[:ys.max()+1, xs.min():xs.max()+1]

def icon(n):
    a = cv2.imread(f'out2/{n}.png', cv2.IMREAD_UNCHANGED)[..., 3]
    ys, xs = np.where(a > 40); return a[ys.min():ys.max()+1, xs.min():xs.max()+1]

def vinyl_icon():
    a = icon('vinyl').copy()
    a[:, 1890:] = 0                                       # 오른쪽 끝 종이 가장자리 잡티
    n, lab, st, _ = cv2.connectedComponentsWithStats((a > 40).astype(np.uint8), 8)
    for i in range(1, n):
        if st[i, cv2.CC_STAT_AREA] < 400: a[lab == i] = 0
    # 턴테이블 앞 모서리 기울기 0.63 → 카운터 오른쪽 대각선 기울기 0.91 로 맞춤 (세로선은 그대로 세로)
    K = 0.28
    h, w = a.shape
    M = np.float32([[1, 0, 0], [K, 1, 0]])
    return cv2.warpAffine(a, M, (w, int(h + K * w) + 2))

canvas = bg.astype(np.float32).copy()
layers = {}
def place(idn, a, x, w, bottom=None, top=None, clip_y=None):
    h = w * a.shape[0] / a.shape[1]
    y = top if top is not None else bottom - h
    r = cv2.resize(a, (int(w), int(h)), interpolation=cv2.INTER_AREA).astype(np.float32)
    X0, Y0 = int(x), int(y)
    if clip_y is not None:                       # 카운터 뒤쪽 모서리 아래는 가려짐
        for cx in range(r.shape[1]):
            cut = int(clip_y(X0 + cx) - Y0) - 8
            if cut < r.shape[0]: r[max(cut, 0):, cx] = 0
    layers[idn] = (r, X0, Y0)

place('shelf_1', icon('shelf_a'), 425, 270, bottom=488)     # 선반 = 큰 그림 위치 그대로
place('shelf_2', icon('shelf_b'), 430, 285, bottom=708)
place('shelf_3', icon('shelf_c'), 905, 300, bottom=470)
place('shelf_4', icon('shelf_d'), 870, 255, bottom=650)     # 커진 커피머신과 안 겹치게 왼쪽으로
place('coffee',  icon('coffee'),   60, 372, bottom=1272)   # 그라인더 받침장: 크게, 바닥에 서 있음
place('staff',   staff,           786, 232, top=805, clip_y=front_y)   # 서 있는 키: 머리는 위로, 몸통은 바 테이블 앞선에서 가려짐
place('cake',    icon('cake'),    585, 290, bottom=1372)    # 앞선 바로 아래 = 손님 쪽 바 테이블 위
place('cup',     icon('cup'),     960, 200, bottom=1362)
place('vinyl',   vinyl_icon(),   1100, 920, top=518)        # 커피머신+턴테이블: 더 크게, 턴테이블 앞 모서리를 카운터 대각선에 맞춤

vr, vX, vY = layers['vinyl']
def machine_top(x):                                   # 그 열에서 커피머신 맨 윗선 높이
    c = x - vX
    if not (0 <= c < vr.shape[1]): return None
    ys = np.where(vr[:, c] > 60)[0]; return vY + ys[0] if len(ys) else None
for x0, dxdy in ((1277, 0.02), (1298, 0.02), (1421, 0.28)):   # y=538 에서 끊긴 선들
    y1 = None
    for y in range(540, 1000):
        x = int(round(x0 + dxdy * (y - 538)))
        t = machine_top(x)
        if t is not None and y >= t - 6: y1 = y; break
    if y1: stroke(counter, [(x0, 534), (x0 + dxdy * (y1 - 538), y1)], w=9, wobble=1.0)

def silhouette(r):                              # 선 그림의 바깥 윤곽을 꽉 채운 마스크 (가리는 영역)
    m = cv2.morphologyEx((r > 40).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((25, 25), np.uint8))
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    f = np.zeros_like(m); cv2.drawContours(f, cs, -1, 1, -1); return f
def hull(r):                                     # 볼록 외곽 (받침장처럼 상자 모양일 때)
    ys, xs = np.where(r > 40); h = cv2.convexHull(np.stack([xs, ys], 1).astype(np.int32))
    f = np.zeros(r.shape, np.uint8); cv2.fillConvexPoly(f, h, 1); return f
for k in ('coffee', 'vinyl', 'cake', 'cup', 'staff'):
    r, X0, Y0 = layers[k]; f = hull(r) if k in ('coffee', 'staff') else silhouette(r)
    sub = counter[Y0:Y0+f.shape[0], X0:X0+f.shape[1]]; sub[f[:sub.shape[0], :sub.shape[1]] > 0] = 0
    sub = bg[Y0:Y0+f.shape[0], X0:X0+f.shape[1]]; sub[f[:sub.shape[0], :sub.shape[1]] > 0] = 0
sr, sX, sY = layers['staff']                      # 직원은 케이크·컵 뒤에 있음
for k in ('cake', 'cup'):
    r, X0, Y0 = layers[k]; f = silhouette(r)
    y0, x0 = Y0 - sY, X0 - sX
    for yy in range(f.shape[0]):
        for xx in np.where(f[yy] > 0)[0]:
            if 0 <= y0+yy < sr.shape[0] and 0 <= x0+xx < sr.shape[1]: sr[y0+yy, x0+xx] = 0
canvas = bg.astype(np.float32).copy()
np.maximum(canvas, counter.astype(np.float32), out=canvas)
for idn, (r, X0, Y0) in layers.items():
    sub = canvas[Y0:Y0+r.shape[0], X0:X0+r.shape[1]]
    np.maximum(sub, r[:sub.shape[0], :sub.shape[1]], out=sub)

# ── 최종 캔버스: 페이지1과 같은 2016×1472 비율로 잘라서 맞춤 ──
CX0, CY0, CW, CH = 40, 70, 1966, 1435
k = 2016 / CW
def out_img(a): return cv2.resize(a[CY0:CY0+CH, CX0:CX0+CW], (2016, 1472), interpolation=cv2.INTER_AREA)
def save_layer(name, a):
    a = np.clip(a, 0, 255).astype(np.uint8)
    cv2.imwrite(f'page2v2/{name}.png', np.dstack([np.full((*a.shape, 3), INK, np.uint8), a]))

room = np.maximum(bg, counter); save_layer('room', out_img(room.astype(np.float32)))
spots = []
for idn, (r, X0, Y0) in layers.items():
    x0, y0 = (X0 - CX0) * k, (Y0 - CY0) * k
    w, h = r.shape[1] * k, r.shape[0] * k
    save_layer(idn, cv2.resize(r, (int(w), int(h)), interpolation=cv2.INTER_AREA))
    spots.append({'id': idn, 'left': round(x0/2016*100, 2), 'top': round(y0/1472*100, 2), 'width': round(w/2016*100, 2), 'height': round(h/1472*100, 2)})
full = out_img(canvas).clip(0, 255).astype(np.uint8)
white = (246 - (full[..., None] / 255.0) * (246 - np.array(INK))).astype(np.uint8)
cv2.imwrite('page2v2/preview.png', cv2.resize(white, (1600, int(1600*1472/2016)), interpolation=cv2.INTER_AREA))
json.dump({'width': 2016, 'height': 1472, 'spots': spots}, open('page2v2/spots.json', 'w'), indent=1)
for s in spots: print(s)
