# CÁCH ĐỌC FILE NÀY (dễ hiểu):
# Trò chơi đoán quy luật: thấy vài con số (ví dụ 16, 8, 2, 64), bạn đoán "quy luật" sinh ra chúng là gì.
# Mỗi giả thuyết là một tập số; tập càng nhỏ mà vẫn chứa hết dữ liệu thì càng đáng tin (size principle).
# Giống khi bạn của bạn chỉ mua toàn áo xanh: "thích áo xanh" hợp lý hơn "thích quần áo" dù cả hai đều đúng.
"""9.66J: "Number game" của Tenenbaum – suy luận Bayes về khái niệm từ vài ví dụ.
Giả thuyết: các tập số trong 1..100. Likelihood theo "size principle": p(x|h) = 1/|h|.
"""
import numpy as np
import matplotlib.pyplot as plt

N = 100
H = {}
for k in range(2, 11): H[f"bội của {k}"] = {x for x in range(1, N+1) if x % k == 0}
H["số chẵn"] = {x for x in range(1, N+1) if x % 2 == 0}
H["số lẻ"] = {x for x in range(1, N+1) if x % 2 == 1}
H["lũy thừa của 2"] = {2**i for i in range(1, 7)}
H["số chính phương"] = {i*i for i in range(1, 11)}
H["tận cùng là 3"] = {x for x in range(1, N+1) if x % 10 == 3}
for a in range(1, N+1, 10):
    H[f"khoảng {a}–{a+19}"] = set(range(a, min(a+20, N+1)))
H["mọi số"] = set(range(1, N+1))
names = list(H)
prior = np.array([0.5 if n.startswith("khoảng") else 1.0 for n in names]); prior /= prior.sum()

def posterior(data):
    like = np.array([(1/len(H[n]))**len(data) if set(data) <= H[n] else 0 for n in names])
    p = prior * like; return p / p.sum()

for data in ([16], [16, 8, 2, 64], [16, 23, 19, 20]):
    p = posterior(data)
    gen = [sum(p[i] for i, n in enumerate(names) if y in H[n]) for y in range(1, N+1)]
    top = sorted(zip(p, names), reverse=True)[:3]
    print(f"Dữ liệu {data}: giả thuyết hàng đầu", [(n, round(float(q), 3)) for q, n in top])
    plt.figure(figsize=(9, 2)); plt.bar(range(1, N+1), gen, color="#0b4f8a")
    plt.title(f"Xác suất số y thuộc khái niệm, biết dữ liệu {data}"); plt.ylim(0, 1); plt.tight_layout(); plt.show()
# BÀI TẬP: thêm giả thuyết "số nguyên tố" và chạy với dữ liệu [3, 7, 13]. Vì sao càng nhiều ví dụ
# nhất quán, mô hình càng tin vào giả thuyết NHỎ nhất phù hợp (size principle)?
