# CÁCH ĐỌC FILE NÀY (dễ hiểu):
# Phần LIF: neuron như cái xô thủng ở b3, nhưng hễ nước chạm vạch ngưỡng Vth thì "xả" (phát spike) và đặt lại về Vreset.
# Đường f-I cho biết dòng vào càng mạnh thì neuron bắn càng nhanh.
# Phần Hodgkin-Huxley chi tiết hơn: thêm 3 "cánh cửa" n, m, h đóng mở kênh ion Na+ và K+, cũng tính bằng bước Euler.
"""9.40 – PS2 (viết lại bằng Python): Neuron integrate-and-fire và mô hình Hodgkin–Huxley.
Nguồn chủ đề: MIT OCW 9.40 (Spring 2018), CC BY-NC-SA 4.0. Bản Python tự viết, không phải lời giải chính thức.
"""
import numpy as np
import matplotlib.pyplot as plt

# ---------- Leaky integrate-and-fire ----------
def lif(I, T=500.0, dt=0.1, tau=10.0, R=10.0, EL=-70.0, Vth=-54.0, Vreset=-80.0):
    t = np.arange(0, T, dt); V = np.full_like(t, EL); spikes = []
    for k in range(1, len(t)):
        V[k] = V[k-1] + dt / tau * (-(V[k-1] - EL) + R * I)
        if V[k] >= Vth:
            V[k-1] = 30.0; V[k] = Vreset; spikes.append(t[k])
    return t, V, spikes

currents = np.linspace(0, 4, 41)
rates = [len(lif(I)[2]) / 0.5 for I in currents]   # Hz (T = 0.5 s)
t, V, _ = lif(2.5)

# ---------- Hodgkin–Huxley (đơn vị: mV, ms, µA/cm², mS/cm²) ----------
def hh(I_amp=10.0, T=60.0, dt=0.01):
    gNa, gK, gL = 120.0, 36.0, 0.3
    ENa, EK, EL = 50.0, -77.0, -54.4
    an = lambda V: 0.01*(V+55)/(1-np.exp(-(V+55)/10)); bn = lambda V: 0.125*np.exp(-(V+65)/80)
    am = lambda V: 0.1*(V+40)/(1-np.exp(-(V+40)/10));  bm = lambda V: 4*np.exp(-(V+65)/18)
    ah = lambda V: 0.07*np.exp(-(V+65)/20);             bh = lambda V: 1/(1+np.exp(-(V+35)/10))
    t = np.arange(0, T, dt); V = np.empty_like(t); V[0] = -65.0
    n, m, h = 0.317, 0.053, 0.596
    gates = np.zeros((len(t), 3))
    for k in range(1, len(t)):
        v = V[k-1]; I = I_amp if 5 <= t[k] <= 45 else 0.0
        INa = gNa*m**3*h*(v-ENa); IK = gK*n**4*(v-EK); IL = gL*(v-EL)
        V[k] = v + dt*(I - INa - IK - IL)
        n += dt*(an(v)*(1-n) - bn(v)*n); m += dt*(am(v)*(1-m) - bm(v)*m); h += dt*(ah(v)*(1-h) - bh(v)*h)
        gates[k] = (n, m, h)
    return t, V, gates

th, Vh, g = hh()
fig, ax = plt.subplots(2, 2, figsize=(9, 6))
ax[0,0].plot(t, V, color="#c1121f"); ax[0,0].set_title("LIF, I = 2.5 nA"); ax[0,0].set_xlabel("ms")
ax[0,1].plot(currents, rates, "o-", color="#0b4f8a"); ax[0,1].set_title("Đường cong f–I của LIF"); ax[0,1].set_xlabel("I (nA)"); ax[0,1].set_ylabel("Hz")
ax[1,0].plot(th, Vh, color="#c1121f"); ax[1,0].set_title("Hodgkin–Huxley, I = 10 µA/cm²"); ax[1,0].set_xlabel("ms")
for i, lab in enumerate("nmh"): ax[1,1].plot(th, g[:, i], label=lab)
ax[1,1].legend(); ax[1,1].set_title("Cổng ion n, m, h")
plt.tight_layout(); plt.show()
print("Số spike HH:", int(np.sum((Vh[1:] > 0) & (Vh[:-1] <= 0))))
# BÀI TẬP: Tìm dòng ngưỡng (rheobase) của LIF bằng công thức và so với đồ thị f–I.
# Giảm gNa xuống 60 rồi chạy lại HH – điều gì xảy ra với điện thế hoạt động?
