# 페이지1 합성: 배치도에서 방 선만 남기고, 개별 아이콘을 지정 위치에 올림
import cv2, numpy as np, json, sys
sys.path.insert(0, '.')
from proc import load, to_alpha, ccw, INK

def bbox(a):
    ys, xs = np.where(a > 40); return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1

# ── 소파/스탠드: 같은 그림에서 나왔으니 서로 위치 관계(오프셋)를 다시 계산 ──
a7 = to_alpha(load('8ec12986'))[480:1500, 250:1275]
yy, xx = np.mgrid[0:a7.shape[0], 0:a7.shape[1]]; X, Y = xx + 250, yy + 480
a7[(X > 1200) & ((Y < 830) | (Y > 1300))] = 0
m = (X < 795) | ((X < 860) & (Y < 1000))
both = ccw(a7); sofa = ccw(np.where(m, a7, 0).astype(np.uint8)); lamp = ccw(np.where(~m, a7, 0).astype(np.uint8))
bx0, by0, bx1, by1 = bbox(both)
def crop_rel(a):
    x0, y0, x1, y1 = bbox(a); return a[y0:y1, x0:x1], (x0 - bx0, y0 - by0)
sofa_c, sofa_off = crop_rel(sofa); lamp_c, lamp_off = crop_rel(lamp); both_w = bx1 - bx0

# ── 나머지 아이콘 (이미 잘라둔 투명 PNG) ──
def icon(n):
    a = cv2.imread(f'out/{n}.png', cv2.IMREAD_UNCHANGED)[..., 3]
    x0, y0, x1, y1 = bbox(a); return a[y0:y1, x0:x1]

# ── 방 선: 배치도에서 물건 자리를 지움 (좌표는 1400px 미리보기 기준 → 원본 배율 S) ──
room = cv2.imread('out/layout_page1.png', cv2.IMREAD_UNCHANGED)[..., 3].copy()
H, W = room.shape; S = W / 1400
def erase(x0, y0, x1, y1): room[int(y0*S):int(y1*S), int(x0*S):int(x1*S)] = 0
erase(0, 0, 1400, 80)          # 빗금 장식 줄 (무시)
erase(280, 0, 350, 150)        # 장식 줄에 붙은 짧은 세로선
erase(80, 325, 480, 862)       # 스탠드 + 소파
erase(425, 230, 1015, 900)     # 편지·꽃병·테이블·의자
erase(835, 220, 1085, 480)     # 티셔츠
erase(1030, 420, 1400, 940)    # LP장
erase(1150, 165, 1245, 250)    # 오른쪽 위 대각선 한 획
erase(255, 68, 700, 122)       # 천장선에 남은 장식 조각
erase(985, 66, 1025, 98)
room[:] = 0                    # 남은 방 선(왼쪽 위·아래, 오른쪽 위 ㄱ자 모서리)도 전부 지움 — 사장님 요청

# ── 배치표: [id, 이미지, x, y, 폭] (1400px 기준) ──
lay = [
  ['lamp',   'icon_lamp',      None, None, None],
  ['sofa',   'icon_sofa',      None, None, None],
  ['letters','icon_letters',   345, 215, 324],   # 편지: 1.2배 키우고 왼쪽·위로 (스탠드와 안 겹치게)
  ['frame_main','icon_frame_wide', 678, 288, 178],  # 액자: 테이블 위, 편지와 옷 사이 (1.2배)
  ['frame_sub', 'icon_frame_tall', 708, 418, 100],
  ['guest',  'icon_guest',     520, 536, 485],
  ['shirt',  'icon_shirt',     862, 222, 205],   # 커진 액자와 안 겹치게 10px 오른쪽
  ['lpshelf','icon_lpshelf',   None, 432, None],
]
# 소파+스탠드 묶음: 소파 왼쪽 x=90, 바닥 y=842, 묶음 폭 380
SL_X, SL_W, SOFA_BOTTOM = 90, 380, 842
k = SL_W / both_w
sofa_h = sofa_c.shape[0] * k
SL_Y = SOFA_BOTTOM - sofa_off[1] * k - sofa_h
canvas = room.astype(np.float32)
spots = []
for idn, name, x, y, w in lay:
    if idn == 'lamp':  a, x, y, w = lamp_c, SL_X + lamp_off[0]*k, SL_Y + lamp_off[1]*k, lamp_c.shape[1]*k
    elif idn == 'sofa': a, x, y, w = sofa_c, SL_X + sofa_off[0]*k, SL_Y + sofa_off[1]*k, sofa_c.shape[1]*k
    else:
        a = icon(name)
        if idn == 'lpshelf':          # LP장은 높이 기준 452, 오른쪽 끝 1398에 맞춤
            h = 452; w = h * a.shape[1] / a.shape[0]; x = 1398 - w
    h = w * a.shape[0] / a.shape[1]
    X0, Y0, Wp, Hp = int(x*S), int(y*S), max(int(w*S), 1), max(int(h*S), 1)
    r = cv2.resize(a, (Wp, Hp), interpolation=cv2.INTER_AREA).astype(np.float32)
    sub = canvas[Y0:Y0+Hp, X0:X0+Wp]; canvas[Y0:Y0+Hp, X0:X0+Wp] = np.maximum(sub, r[:sub.shape[0], :sub.shape[1]])
    cv2.imwrite(f'page1/{idn}.png', np.dstack([np.full((Hp, Wp, 3), INK, np.uint8), r.astype(np.uint8)]))
    spots.append({'id': idn, 'img': f'{idn}.png', 'left': round(X0 / W * 100, 2), 'top': round(Y0 / H * 100, 2),
                  'width': round(Wp / W * 100, 2), 'height': round(Hp / H * 100, 2)})

cv2.imwrite('page1/room.png', np.dstack([np.full((H, W, 3), INK, np.uint8), room]))
full = canvas.clip(0, 255).astype(np.uint8)
white = (246 - (full[..., None] / 255.0) * (246 - np.array(INK))).astype(np.uint8)
cv2.imwrite('page1/page1_full_preview.png', cv2.resize(white, (1600, int(1600 * H / W)), interpolation=cv2.INTER_AREA))
json.dump({'width': W, 'height': H, 'spots': spots}, open('page1/spots.json', 'w'), ensure_ascii=False, indent=1)
print(W, H); [print(s) for s in spots]
