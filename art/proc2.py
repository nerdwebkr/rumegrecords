# 페이지2 손그림 정리: 방향 맞추기 → 배경 제거 → 요소별 자르기 (proc.py의 함수 재사용)
import cv2, numpy as np, glob
U = '/root/.claude/uploads/d4fafb0e-6c79-548e-be95-eae5993f6d26/'
INK = (24, 27, 31)
def load(key): return cv2.imread(glob.glob(U + key + '-*')[0])
def to_alpha(img, lo=110, hi=185):
    g = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY).astype(np.float32)
    bg = cv2.GaussianBlur(cv2.dilate(g, np.ones((41, 41), np.uint8)), (0, 0), 30)
    norm = np.clip(g / np.maximum(bg, 1) * 255, 0, 255)
    a = np.clip((hi - norm) / (hi - lo), 0, 1); a[a < 0.1] = 0
    a = (a * 255).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats((a > 80).astype(np.uint8), 8)
    a[np.isin(lab, np.where(st[:, cv2.CC_STAT_AREA] < 60)[0])] = 0
    return a
def ccw(a): return cv2.rotate(a, cv2.ROTATE_90_COUNTERCLOCKWISE)
def trim(a, pad=24):
    ys, xs = np.where(a > 40)
    return a[max(ys.min()-pad,0):ys.max()+pad, max(xs.min()-pad,0):xs.max()+pad]
def S(img, f):  # 미리보기 좌표(2000px 기준) → 실제 해상도
    return img if f == 1 else img

def save(a, name):
    cv2.imwrite(f'out2/{name}.png', np.dstack([np.full((*a.shape, 3), INK, np.uint8), a]))
    white = (255 - (a[..., None] / 255.0) * (255 - np.array(INK))).astype(np.uint8)
    cv2.imwrite(f'out2/{name}_white.png', white); print(name, a.shape[1], 'x', a.shape[0])

# 바이닐 플레이어 부스 (똑바로)
a3 = to_alpha(load('f0d21836'))[360:1625, 528:2456]
a3[0:735, 1146:] = 0          # 오른쪽 위 종이 가장자리 그림자 (부스 없는 자리)
save(trim(a3), 'vinyl')
# 선반 3개 (누움 → 세움)
a4 = to_alpha(load('5826eb48'))
save(trim(ccw(a4[370:840, 895:1260])), 'shelf_a')
save(trim(ccw(a4[795:1375, 475:820])), 'shelf_b')
save(trim(ccw(a4[1290:1910, 900:1280])), 'shelf_c')
# 선반 하나 더 (참고 그림 위쪽, 병 2개)
a2 = to_alpha(load('96525734'))
save(trim(a2[167:477, 927:1410]), 'shelf_d')
# 카운터 선 (참고 그림의 가로선 왼쪽·오른쪽 조각)
save(trim(a2[1481:1591, 277:766], pad=4), 'counter_l')
save(trim(a2[1481:1591, 1617:2061], pad=4), 'counter_r')
# 그라인더 + 원두통 + 받침장 (똑바로)
save(trim(to_alpha(load('2eeed12f'))[280:1760, 430:1330]), 'coffee')
# 케이크 (누움 → 세움)
save(trim(ccw(to_alpha(load('31d21f1f'))[440:1590, 330:1085])), 'cake')
# 컵 (똑바로)
save(trim(to_alpha(load('a80fbf8f'))[710:1420, 280:1250]), 'cup')
# 직원: 마지막 그림에서 사람(머리·어깨)만 (누움 → 세움)
save(trim(ccw(to_alpha(load('938d05ed'))[1030:1670, 770:1330])), 'staff')
