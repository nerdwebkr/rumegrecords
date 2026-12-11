import cv2, numpy as np, sys
sys.path.insert(0,'.')
exec(open('proc2.py').read().split("# 바이닐 플레이어")[0])   # load/to_alpha 등 함수만 가져옴
a = to_alpha(load('19eb531b'))
cv2.imwrite('out2/big_alpha.png', a)
w = (255 - a).astype(np.uint8); w = cv2.cvtColor(w, cv2.COLOR_GRAY2BGR)
for x in range(0, w.shape[1], 100):
    cv2.line(w, (x, 0), (x, w.shape[0]), (0, 160, 255) if x % 500 else (0, 0, 255), 1); cv2.putText(w, str(x), (x+2, 20), 0, .5, (0,0,255), 1)
for y in range(0, w.shape[0], 100):
    cv2.line(w, (0, y), (w.shape[1], y), (0, 160, 255) if y % 500 else (0, 0, 255), 1); cv2.putText(w, str(y), (2, y-2), 0, .5, (0,0,255), 1)
cv2.imwrite('big_grid.png', w)
