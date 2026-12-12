# CÁCH ĐỌC FILE NÀY (dễ hiểu):
# Perceptron: tìm một đường thẳng chia hai nhóm điểm, mỗi lần chia sai thì xoay đường một chút (giống tập ném rổ, sai đâu sửa đó).
# PCA: dữ liệu 10 chiều nhưng thật ra chỉ do 2 "nguyên nhân ẩn" sinh ra; PCA tìm ra những hướng thay đổi nhiều nhất.
# Giống chụp ảnh bóng một vật: chọn góc chiếu để cái bóng giữ được nhiều thông tin nhất.
"""9.40 – PS6 (viết lại bằng Python): Perceptron và phân tích thành phần chính (PCA).
"""
import numpy as np
import matplotlib.pyplot as plt
rng = np.random.default_rng(2)

# ---- Perceptron trên 2 cụm điểm
n = 100
A = rng.normal([2, 2], 0.8, (n, 2)); B = rng.normal([-1, -1.5], 0.8, (n, 2))
X = np.vstack([A, B]); y = np.r_[np.ones(n), -np.ones(n)]
w = np.zeros(2); b = 0.0; errors = []
for epoch in range(20):
    e = 0
    for i in rng.permutation(len(X)):
        if y[i] * (X[i] @ w + b) <= 0:      # phân loại sai -> cập nhật
            w += y[i] * X[i]; b += y[i]; e += 1
    errors.append(e)
    if e == 0: break
print("w =", w.round(2), "b =", round(b, 2), "| số lỗi theo epoch:", errors)

# ---- PCA trên dữ liệu "hoạt động neuron" 10 chiều sinh từ 2 biến ẩn
latent = rng.standard_normal((500, 2)) * [3, 1]
W = rng.standard_normal((2, 10))
R = latent @ W + 0.3 * rng.standard_normal((500, 10))
Rc = R - R.mean(0)
C = Rc.T @ Rc / (len(Rc) - 1)
evals, evecs = np.linalg.eigh(C); order = evals.argsort()[::-1]
evals, evecs = evals[order], evecs[:, order]
Z = Rc @ evecs[:, :2]
print("Tỉ lệ phương sai giải thích:", (evals / evals.sum()).round(3)[:4])

fig, ax = plt.subplots(1, 3, figsize=(12, 3.6))
ax[0].scatter(*A.T, s=10, label="+1"); ax[0].scatter(*B.T, s=10, color="#c1121f", label="−1")
xs = np.linspace(-4, 5, 2); ax[0].plot(xs, -(w[0]*xs + b)/w[1], "k"); ax[0].set_title("Perceptron"); ax[0].legend()
ax[1].bar(range(1, 11), evals / evals.sum(), color="#0b4f8a"); ax[1].set_title("Scree plot")
ax[2].scatter(*Z.T, s=6, c=latent[:, 0], cmap="coolwarm"); ax[2].set_title("Dữ liệu chiếu lên PC1–PC2")
plt.tight_layout(); plt.show()
# BÀI TẬP: dịch tâm cụm B lại gần A cho chồng lấn – perceptron còn hội tụ không? Vì sao?
