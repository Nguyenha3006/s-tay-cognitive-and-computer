# CÁCH ĐỌC FILE NÀY (dễ hiểu):
# Ta "đọc ý nghĩ": nhìn số spike của 60 neuron để đoán con vật đang xem kích thích nào trong 7 loại.
# Cross-validation: học trên một phần dữ liệu, kiểm tra trên phần còn lại, như ôn đề rồi thi bằng đề mới.
# Đồ thị trái: càng nhiều neuron, đoán càng đúng; đồ thị phải: kích thích nào hay bị nhầm với kích thích nào.
"""RES.9-003 Tutorial 4: Giải mã thần kinh (neural decoding) trên dữ liệu quần thể neuron MÔ PHỎNG.
Ý tưởng giống tutorial gốc: huấn luyện bộ phân loại đoán kích thích từ số spike của nhiều neuron,
đánh giá bằng cross-validation.
"""
import numpy as np
import matplotlib.pyplot as plt
rng = np.random.default_rng(4)

n_neurons, n_stim, n_trials = 60, 7, 40
tuning = 2.0 + rng.gamma(1.0, 0.8, (n_stim, n_neurons))          # tốc độ trung bình mỗi neuron với mỗi kích thích
X = np.vstack([rng.poisson(tuning[s], (n_trials, n_neurons)) for s in range(n_stim)])
y = np.repeat(np.arange(n_stim), n_trials)

def max_corr_decoder(Xtr, ytr, Xte):
    """Bộ giải mã tương quan cực đại (như Neural Decoding Toolbox)."""
    cent = np.array([Xtr[ytr == s].mean(0) for s in range(n_stim)])
    z = lambda M: (M - M.mean(1, keepdims=True)) / (M.std(1, keepdims=True) + 1e-9)
    return np.argmax(z(Xte) @ z(cent).T, axis=1)

def cv_accuracy(X, y, k=5):
    idx = rng.permutation(len(y)); folds = np.array_split(idx, k); acc = []
    conf = np.zeros((n_stim, n_stim))
    for f in folds:
        tr = np.setdiff1d(idx, f); pred = max_corr_decoder(X[tr], y[tr], X[f])
        acc.append(np.mean(pred == y[f]))
        for a, b in zip(y[f], pred): conf[a, b] += 1
    return np.mean(acc), conf

sizes = [1, 2, 5, 10, 20, 40, 60]
accs = [cv_accuracy(X[:, :m], y)[0] for m in sizes]
acc, conf = cv_accuracy(X, y)
print(f"Độ chính xác với {n_neurons} neuron: {acc:.2f} (ngẫu nhiên = {1/n_stim:.2f})")

fig, ax = plt.subplots(1, 2, figsize=(10, 3.8))
ax[0].plot(sizes, accs, "o-", color="#c1121f"); ax[0].axhline(1/n_stim, ls="--", color="gray")
ax[0].set_xlabel("số neuron dùng để giải mã"); ax[0].set_ylabel("độ chính xác"); ax[0].set_title("Càng nhiều neuron, giải mã càng tốt")
ax[1].imshow(conf, cmap="Blues"); ax[1].set_xlabel("dự đoán"); ax[1].set_ylabel("thật"); ax[1].set_title("Ma trận nhầm lẫn")
plt.tight_layout(); plt.show()
# BÀI TẬP: thêm nhiễu bằng cách giảm tuning (nhân 0.3) – độ chính xác giảm thế nào?
