# BÀI KHỞI ĐỘNG 3: MÔ PHỎNG TỪNG BƯỚC THỜI GIAN (phương pháp Euler)
# Câu chuyện: một cái xô bị thủng đáy. Vòi đổ nước vào, lỗ thủng làm nước rò ra.
# Nước càng nhiều thì áp lực càng lớn, rò càng nhanh: tốc độ rò = nuoc / tau.
# Ta không giải phương trình, chỉ đi từng bước nhỏ dt:
#     nước mới = nước cũ + dt * (nước vào - nước rò ra)
# Đây CHÍNH LÀ cách các file sau mô phỏng màng tế bào (RC) và neuron LIF:
#   nước <-> điện thế V,  vòi <-> dòng điện I,  tau <-> R*C.
import numpy as np
import matplotlib.pyplot as plt

dt = 0.1                          # mỗi bước dài 0.1 phút
T = 30.0                          # mô phỏng 30 phút
t = np.arange(0, T, dt)           # các mốc thời gian 0, 0.1, 0.2, ...
tau = 4.0                         # "hằng số thời gian" của xô (phút)

# Vòi chỉ mở từ phút 5 đến phút 20, mỗi phút đổ 2 lít.
# np.where(điều kiện, a, b): chỗ nào đúng lấy a, sai lấy b.
vao = np.where((t >= 5) & (t < 20), 2.0, 0.0)

nuoc = np.zeros(len(t))           # mảng chứa lượng nước ở mỗi mốc, ban đầu xô rỗng
for k in range(1, len(t)):        # đi từng bước, bắt đầu từ bước 1
    ro_ra = nuoc[k-1] / tau                   # nước rò ra mỗi phút lúc này
    thay_doi = vao[k-1] - ro_ra               # tốc độ thay đổi (lít/phút)
    nuoc[k] = nuoc[k-1] + dt * thay_doi       # bước Euler: cộng thêm một chút

can_bang = vao.max() * tau        # khi vào = ra thì mực nước đứng yên: nuoc = vao * tau
print(f"Mực cân bằng lý thuyết: {can_bang:.1f} lít")
print(f"Mực cao nhất mô phỏng được: {nuoc.max():.2f} lít")
print(f"Sau 1 tau (phút {5 + tau:.0f}) đạt {nuoc[int((5 + tau) / dt)] / can_bang:.0%} mức cân bằng")

fig, ax = plt.subplots(2, 1, figsize=(7, 5), sharex=True)   # 2 hình chồng lên nhau
ax[0].plot(t, vao, color="#0b4f8a")
ax[0].set_ylabel("nước vào (lít/phút)")
ax[1].plot(t, nuoc, color="#c1121f", label="lượng nước trong xô")
ax[1].axhline(can_bang, ls="--", color="gray", label="mức cân bằng")
ax[1].set_ylabel("nước (lít)")
ax[1].set_xlabel("thời gian (phút)")
ax[1].legend()
fig.suptitle("Xô thủng: mô phỏng từng bước dt")
plt.tight_layout()
plt.show()
