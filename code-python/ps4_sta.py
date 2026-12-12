# CÁCH ĐỌC FILE NÀY (dễ hiểu):
# Ta cho neuron xem nhiễu ngẫu nhiên, ghi lại lúc nó phát spike, rồi lấy trung bình đoạn kích thích ngay TRƯỚC mỗi spike.
# Kết quả (STA) cho biết neuron "thích" kiểu kích thích nào, tức receptive field của nó.
# Giống đoán món khoái khẩu của một người bằng cách xem trung bình họ đã ăn gì ngay trước mỗi lần mỉm cười.
"""9.40 – PS4 (viết lại bằng Python): Spike-triggered average (STA) và receptive field.
Dữ liệu ở đây là MÔ PHỎNG (bộ .mat gốc tải từ trang Assignments của 9.40 trên OCW).
"""
import numpy as np
import matplotlib.pyplot as plt
rng = np.random.default_rng(0)

dt = 0.002                                  # 2 ms
T = 200_000                                 # số bước
stim = rng.standard_normal(T)               # kích thích nhiễu trắng
lags = np.arange(60)                        # 120 ms bộ lọc
true_k = np.exp(-lags/8) * np.sin(lags/5)   # receptive field "thật" (ẩn với người phân tích)
true_k /= np.linalg.norm(true_k)
drive = np.convolve(stim, true_k)[:T]       # mô hình tuyến tính – phi tuyến – Poisson (LNP)
rate = 20 * np.exp(1.2 * drive)             # Hz
spikes = rng.random(T) < rate * dt
idx = np.nonzero(spikes)[0]; idx = idx[idx >= len(lags)]
print(f"{len(idx)} spike, tốc độ trung bình {len(idx)/(T*dt):.1f} Hz")

sta = np.mean([stim[i - lags] for i in idx], axis=0)

fig, ax = plt.subplots(1, 2, figsize=(9, 3.5))
ax[0].plot(lags*dt*1000, sta/np.linalg.norm(sta), label="STA ước lượng", color="#c1121f")
ax[0].plot(lags*dt*1000, true_k, "--", label="bộ lọc thật", color="#0b4f8a")
ax[0].set_xlabel("thời gian trước spike (ms)"); ax[0].legend(); ax[0].set_title("Spike-triggered average")
# phi tuyến: tốc độ theo mức chiếu của kích thích lên STA
proj = np.convolve(stim, sta/np.linalg.norm(sta))[:T]
bins = np.linspace(-3, 3, 25); which = np.digitize(proj, bins)
nl = [spikes[which == b].mean()/dt if np.any(which == b) else np.nan for b in range(1, len(bins))]
ax[1].plot(bins[:-1], nl, "o-", color="#0b4f8a"); ax[1].set_xlabel("kích thích chiếu lên STA"); ax[1].set_ylabel("Hz")
ax[1].set_title("Phi tuyến của mô hình LNP")
plt.tight_layout(); plt.show()
# BÀI TẬP: giảm T xuống 20_000 – STA nhiễu hơn bao nhiêu? Vì sao số spike quyết định chất lượng ước lượng?
