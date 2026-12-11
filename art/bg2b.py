# 페이지2 배경: 큰 그림에서 방·카운터·창문 선만 남기고, 아이콘으로 대체할 물건 자리는 지움
import cv2, numpy as np
a = cv2.imread('out2/big_alpha.png', 0).copy()
H, W = a.shape
def E(x0, y0, x1, y1): a[max(y0,0):y1, max(x0,0):x1] = 0
# 종이 바깥(사진 배경) 제거
E(0, 0, W, 128); E(1988, 0, W, H); E(0, 0, 62, H); E(0, 1430, W, H)
# 선반 4개 + 액자
E(415, 360, 720, 712); E(895, 300, 1205, 475); E(925, 470, 1205, 645)
# 그라인더·받침장 (왼쪽)
E(62, 600, 300, 1275); E(270, 690, 425, 800)
# 카운터 위 작은 접시들
E(455, 722, 775, 797)
# 예전 직원 얼굴
E(805, 630, 1045, 940)
# 오른쪽 바이닐 부스 블록 (창문·벽선은 위쪽이라 남음)
E(1256, 548, 1935, 1135); E(1520, 1100, 1620, 1160)
# 아래 케이크 낙서
E(520, 1255, 1020, 1400)
# 연필로 흐리게 그린 뒷모습 손님: 얇은 선만 지움 (굵은 펜 선은 유지)
reg = a[700:1180, 1018:1214].copy()
thick = cv2.morphologyEx((reg > 90).astype(np.uint8), cv2.MORPH_OPEN, np.ones((7, 7), np.uint8))
thick = cv2.dilate(thick, np.ones((5, 5), np.uint8))
a[700:1180, 1018:1214] = reg * thick
cv2.imwrite('out2/bg_alpha.png', a)
w = cv2.cvtColor((255 - a).astype(np.uint8), cv2.COLOR_GRAY2BGR)
for x in range(0, W, 100): cv2.line(w, (x, 0), (x, H), (0, 160, 255), 1); cv2.putText(w, str(x), (x+2, 140), 0, .5, (0,0,255), 1)
for y in range(0, H, 100): cv2.line(w, (0, y), (W, y), (0, 160, 255), 1); cv2.putText(w, str(y), (64, y-2), 0, .5, (0,0,255), 1)
cv2.imwrite('bg_grid.png', w)
