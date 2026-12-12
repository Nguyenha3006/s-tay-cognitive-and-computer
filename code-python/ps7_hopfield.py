# CÁCH ĐỌC FILE NÀY (dễ hiểu):
# Mạng Hopfield là một bộ nhớ: lưu vài "bức ảnh" đen trắng 10x10 vào ma trận trọng số W bằng quy tắc Hebb.
# Đưa vào ảnh bị nhiễu, mỗi neuron lần lượt nghe theo số đông hàng xóm, và mạng tự trượt về ảnh gốc.
# Giống nghe vài nốt đầu của một bài hát quen là bạn nhớ ra cả bài; "năng lượng" giảm dần như bi lăn xuống đáy thung lũng.
"""9.40 – PS7 / 9.641J: Mạng hồi quy Hopfield – bộ nhớ liên kết.
"""
import numpy as np
import matplotlib.pyplot as plt
rng = np.random.default_rng(3)

N = 100                                   # 10x10 neuron ±1
P = 3                                     # số mẫu cần nhớ
patterns = np.sign(rng.standard_normal((P, N)))
W = (patterns.T @ patterns) / N           # quy tắc Hebb
np.fill_diagonal(W, 0)

def recall(s, steps=5):
    s = s.copy(); energy = []
    for _ in range(steps):
        for i in rng.permutation(N):       # cập nhật bất đồng bộ
            s[i] = 1 if W[i] @ s >= 0 else -1
        energy.append(-0.5 * s @ W @ s)
    return s, energy

cue = patterns[0].copy(); flip = rng.choice(N, 30, replace=False); cue[flip] *= -1
out, E = recall(cue)
print("Độ trùng khớp với mẫu gốc:", (out @ patterns[0]) / N, "| năng lượng:", np.round(E, 1))

fig, ax = plt.subplots(1, 4, figsize=(10, 3))
for a, img, title in zip(ax[:3], [patterns[0], cue, out], ["mẫu đã nhớ", "gợi ý bị nhiễu 30%", "kết quả nhớ lại"]):
    a.imshow(img.reshape(10, 10), cmap="gray"); a.set_title(title); a.axis("off")
ax[3].plot(E, "o-", color="#c1121f"); ax[3].set_title("Năng lượng giảm dần")
plt.tight_layout(); plt.show()
# BÀI TẬP: tăng P dần đến 20 – từ khoảng P/N bao nhiêu mạng bắt đầu nhớ sai? (gợi ý: ~0.138N)
