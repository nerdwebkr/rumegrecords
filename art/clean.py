# 스캔 정리: 선은 그대로, 종이 색·그림자만 제거
import cv2, numpy as np, glob
U = '/root/.claude/uploads/d4fafb0e-6c79-548e-be95-eae5993f6d26/'
for key, name in [('5841eda1', 'bar'), ('105a8a90', 'lounge')]:
    img = cv2.imread(glob.glob(U + key + '-*')[0])
    g = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY).astype(np.float32)
    # 1) 종이 밝기 추정: 선을 지워버릴 만큼 크게 팽창 → 블러 = 조명/그림자 지도
    bg = cv2.dilate(g, np.ones((31, 31), np.uint8))
    bg = cv2.GaussianBlur(bg, (0, 0), 25)
    norm = np.clip(g / bg * 255, 0, 255)             # 조명 평탄화: 종이는 ~255, 선만 어두움
    # 2) 잉크 농도 → 알파 (부드러운 경계 유지)
    lo, hi = 150, 228                                  # lo 이하 = 완전 잉크, hi 이상 = 완전 종이
    a = np.clip((hi - norm) / (hi - lo), 0, 1)
    a[a < 0.08] = 0                                     # 종이 결 잡티 제거
    a = (a * 255).astype(np.uint8)
    # 작은 점 노이즈 제거 (연결 픽셀 30개 미만)
    n, lab, st, _ = cv2.connectedComponentsWithStats((a > 60).astype(np.uint8), 8)
    small = np.isin(lab, np.where(st[:, cv2.CC_STAT_AREA] < 30)[0])
    a[small] = 0
    ink = np.full((*a.shape, 3), (24, 27, 31), np.uint8)   # 먹색 (BGR)
    rgba = np.dstack([ink, a])
    cv2.imwrite(f'clean/rumeg_{name}_sketch_transparent.png', rgba)
    # 흰 배경 버전
    white = (255 - (a[..., None] / 255.0) * (255 - ink)).astype(np.uint8)
    cv2.imwrite(f'clean/rumeg_{name}_sketch_white.png', white)
    # 확인용 축소본
    cv2.imwrite(f'clean/preview_{name}.png', cv2.resize(white, (1600, int(1600 * a.shape[0] / a.shape[1])), interpolation=cv2.INTER_AREA))
    print(name, a.shape)
