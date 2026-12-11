# 새 손그림 정리: 방향 맞추기 → 종이 배경 제거(선만 남김) → 요소별 자르기
import cv2, numpy as np, glob, sys
U = '/root/.claude/uploads/d4fafb0e-6c79-548e-be95-eae5993f6d26/'
INK = (24, 27, 31)  # 먹색 BGR

def load(key): return cv2.imread(glob.glob(U + key + '-*')[0])

def to_alpha(img, lo=110, hi=185):
    """조명 평탄화 후 잉크 농도 → 투명도. hi를 낮게 잡아 뒷면 비침(연한 글씨)은 버림"""
    g = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY).astype(np.float32)
    bg = cv2.GaussianBlur(cv2.dilate(g, np.ones((41, 41), np.uint8)), (0, 0), 30)
    norm = np.clip(g / np.maximum(bg, 1) * 255, 0, 255)
    a = np.clip((hi - norm) / (hi - lo), 0, 1)
    a[a < 0.1] = 0
    a = (a * 255).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats((a > 80).astype(np.uint8), 8)
    a[np.isin(lab, np.where(st[:, cv2.CC_STAT_AREA] < 60)[0])] = 0   # 작은 점 제거
    return a

def ccw(a): return cv2.rotate(a, cv2.ROTATE_90_COUNTERCLOCKWISE)   # 옆으로 누운 사진 세우기

def trim(a, pad=24):
    ys, xs = np.where(a > 40)
    y0, y1, x0, x1 = max(ys.min() - pad, 0), ys.max() + pad, max(xs.min() - pad, 0), xs.max() + pad
    return a[y0:y1, x0:x1]

def save(a, name):
    rgba = np.dstack([np.full((*a.shape, 3), INK, np.uint8), a])
    cv2.imwrite(f'out/{name}.png', rgba)
    white = (255 - (a[..., None] / 255.0) * (255 - np.array(INK))).astype(np.uint8)
    cv2.imwrite(f'out/{name}_white.png', white)
    print(name, a.shape[1], 'x', a.shape[0])

# 1) 전체 배치도 (옆으로 누움 → 세움)
a = to_alpha(load('6359b354'))[:, 40:]
save(ccw(a), 'layout_page1')

# 2) 편지 액자 (누움)
save(trim(ccw(to_alpha(load('ed7f0b37'))[20:1990, 0:1440])), 'icon_letters')

# 3) 손님 + 의자 + 꽃병 (누움)
save(trim(ccw(to_alpha(load('72650f14'))[150:1860, 120:1300])), 'icon_guest')

# 4) LP장 (똑바로)
save(trim(to_alpha(load('2c34436b'))[440:1890, 270:1440]), 'icon_lpshelf')

# 5) 액자 두 개 (똑바로) → 각각
a5 = to_alpha(load('c790d374'))
save(trim(a5[150:860, 260:1340]), 'icon_frame_wide')
save(trim(a5[990:1800, 390:1100]), 'icon_frame_tall')

# 6) 티셔츠 (똑바로)
save(trim(to_alpha(load('74b8661b'))[150:1420, 120:1360]), 'icon_shirt')

# 7) 소파 + 스탠드 (누움). 소파와 랜턴은 기능이 달라서 따로도 자름
a7 = to_alpha(load('8ec12986'))[480:1500, 250:1275]
yy, xx = np.mgrid[0:a7.shape[0], 0:a7.shape[1]]
X, Y = xx + 250, yy + 480                               # 원본 좌표
a7[(X > 1200) & ((Y < 830) | (Y > 1300))] = 0          # 오른쪽 벽선은 지우고, 갓 윗선 길이만큼만 남김
sofa_mask = (X < 795) | ((X < 860) & (Y < 1000))
sofa = np.where(sofa_mask, a7, 0).astype(np.uint8)
lamp = np.where(~sofa_mask, a7, 0).astype(np.uint8)
save(trim(ccw(a7)), 'icon_sofa_lamp')
save(trim(ccw(sofa)), 'icon_sofa')
save(trim(ccw(lamp)), 'icon_lamp')
