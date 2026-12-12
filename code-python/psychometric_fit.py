# CÁCH ĐỌC FILE NÀY (dễ hiểu):
# Thí nghiệm ảo giác Müller-Lyer: người xem so hai đoạn thẳng và trả lời "dài hơn" hay không.
# Ta tìm đường cong chữ S khớp nhất với tỉ lệ trả lời, bằng cách thử mọi cặp (mu, sd) trên một lưới và giữ cặp tốt nhất.
# PSE (mu) là độ dài mà người xem đoán bừa 50/50, giống điểm "hòa" khi cân hai món đồ bằng tay.
"""9.35: Khớp hàm tâm trắc (psychometric function) và tìm PSE/ngưỡng phân biệt.
Dán dữ liệu từ lab Ảo giác trên web vào biến `data` (độ dài so sánh, có chọn "dài hơn" hay không).
"""
import numpy as np
import matplotlib.pyplot as plt
rng = np.random.default_rng(5)

# dữ liệu mẫu MÔ PHỎNG: người quan sát thấy đường có mũi tên mở dài hơn ~12%
levels = np.linspace(0.8, 1.4, 7)
true_pse, true_sd = 1.12, 0.08
data = [(L, rng.random() < 0.5*(1+np.tanh((L-true_pse)/(true_sd*1.2)))) for L in levels for _ in range(20)]

L = np.array([d[0] for d in data]); r = np.array([d[1] for d in data], float)
def nll(mu, sd):
    p = 1/(1+np.exp(-(L-mu)/sd)); p = np.clip(p, 1e-6, 1-1e-6)
    return -np.sum(r*np.log(p) + (1-r)*np.log(1-p))
mus = np.linspace(0.8, 1.4, 121); sds = np.linspace(0.01, 0.3, 60)
grid = np.array([[nll(m, s) for s in sds] for m in mus])
i, j = np.unravel_index(grid.argmin(), grid.shape); mu, sd = mus[i], sds[j]
print(f"PSE ≈ {mu:.3f} (ảo giác ≈ {100*(mu-1):.0f}%), độ dốc sd ≈ {sd:.3f}")

xs = np.linspace(0.75, 1.45, 200)
lv = np.unique(L); prop = [r[L == v].mean() for v in lv]
plt.figure(figsize=(6, 3.8))
plt.plot(lv, prop, "o", color="#0b4f8a", label="dữ liệu")
plt.plot(xs, 1/(1+np.exp(-(xs-mu)/sd)), color="#c1121f", label="logistic khớp ML")
plt.axvline(mu, ls="--", color="gray"); plt.axhline(0.5, ls=":", color="gray")
plt.xlabel("độ dài so sánh / chuẩn"); plt.ylabel('tỉ lệ trả lời "dài hơn"'); plt.legend(); plt.tight_layout(); plt.show()
