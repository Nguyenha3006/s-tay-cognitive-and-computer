# CÁCH ĐỌC FILE NÀY (dễ hiểu):
# Phần 1 tính "điện thế Nernst": ion muốn chạy từ chỗ đông sang chỗ vắng, điện thế này là lực điện vừa đủ giữ chúng lại.
# Phần 2 coi màng tế bào như cái xô thủng ở bài b3: dòng điện I là vòi nước, điện thế V là mực nước.
# Vòng for là bước Euler y hệt b3; tau = R_m * C_m cho biết V lên xuống nhanh hay chậm.
"""9.40 – PS1 (viết lại bằng Python): Điện thế Nernst và màng tế bào như mạch RC.
Nguồn gốc: MIT OCW 9.40 Introduction to Neural Computation (Spring 2018), CC BY-NC-SA 4.0.
Đây là bản Python tự viết theo chủ đề của bài tập, không phải lời giải chính thức.
"""
import numpy as np
import matplotlib.pyplot as plt

# ---- 1. Điện thế Nernst: E = (RT / zF) * ln([ion]_ngoài / [ion]_trong)
R, F = 8.314, 96485.0          # J/(mol K), C/mol
T = 273.15 + 37                # nhiệt độ cơ thể (K)
ions = {                       # (z, nồng độ ngoài mM, nồng độ trong mM) – số liệu neuron động vật có vú điển hình
    "K+":  (1, 5.0, 140.0),
    "Na+": (1, 145.0, 12.0),
    "Cl-": (-1, 110.0, 10.0),
    "Ca2+": (2, 2.0, 0.0001),
}
for name, (z, out, inn) in ions.items():
    E = (R * T) / (z * F) * np.log(out / inn) * 1000  # mV
    print(f"E_{name:5s} = {E:7.1f} mV")

# ---- 2. Màng như mạch RC: C dV/dt = -(V - E_L)/R_m + I(t)
C_m = 1.0      # nF
R_m = 10.0     # MΩ  -> tau = R*C = 10 ms
E_L = -70.0    # mV
dt, T_end = 0.05, 100.0
t = np.arange(0, T_end, dt)
I = np.where((t > 20) & (t < 70), 1.5, 0.0)   # nA, xung dòng vuông
V = np.empty_like(t); V[0] = E_L
for k in range(1, len(t)):
    dV = (-(V[k-1] - E_L) / R_m + I[k-1]) / C_m
    V[k] = V[k-1] + dt * dV

tau = R_m * C_m
print(f"Hằng số thời gian tau = {tau:.1f} ms; V cực đại lý thuyết = {E_L + I.max()*R_m:.1f} mV")

fig, ax = plt.subplots(2, 1, figsize=(7, 5), sharex=True)
ax[0].plot(t, I, color="#0b4f8a"); ax[0].set_ylabel("I (nA)")
ax[1].plot(t, V, color="#c1121f"); ax[1].set_ylabel("V (mV)"); ax[1].set_xlabel("thời gian (ms)")
ax[1].axhline(E_L + I.max()*R_m, ls="--", color="gray")
fig.suptitle("Màng tế bào như mạch RC")
plt.tight_layout(); plt.show()

# BÀI TẬP: (a) Đổi R_m thành 20 MΩ – tau thay đổi thế nào? (b) Nếu [K+]_ngoài tăng lên 20 mM
# (như khi tổn thương mô), E_K thay đổi bao nhiêu mV và vì sao neuron dễ bị khử cực?
