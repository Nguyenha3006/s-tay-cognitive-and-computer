# BÀI KHỞI ĐỘNG 2: NUMPY VÀ VẼ ĐỒ THỊ
# numpy giúp tính toán trên cả một dãy số cùng lúc (gọi là "mảng"),
# còn matplotlib vẽ các dãy số đó thành đường. Ví dụ: nhiệt độ một ngày hè ở Hà Nội.
import numpy as np                 # biệt danh quen thuộc: np
import matplotlib.pyplot as plt

# ---- 1. np.array: biến list thành mảng để tính toán
gio_do = np.array([0, 3, 6, 9, 12, 15, 18, 21])          # giờ đo trong ngày
nhiet_do = np.array([24, 23, 24, 28, 32, 33, 30, 26])    # °C (số liệu minh họa)
print("Cao nhất:", nhiet_do.max(), "°C lúc", gio_do[nhiet_do.argmax()], "giờ")
print("Trung bình:", nhiet_do.mean(), "°C")              # .mean() = cộng hết rồi chia

# ---- 2. Phép toán trên CẢ MẢNG, không cần vòng lặp for
do_F = nhiet_do * 9 / 5 + 32       # đổi sang độ F cho từng phần tử một lúc
print("Đổi sang độ F:", do_F)
nong = nhiet_do > nhiet_do.mean()  # so sánh cả mảng, được mảng True/False
print("Những giờ nóng hơn trung bình:", gio_do[nong])   # dùng True/False để lọc

# ---- 3. np.arange: tạo dãy số cách đều (bắt đầu, kết thúc, bước)
t = np.arange(0, 24, 0.5)          # 0, 0.5, 1.0, ..., 23.5 giờ (không gồm 24)
print("Số điểm thời gian:", len(t))

# Mô hình "mượt": nhiệt độ dao động quanh mức trung bình theo hình sin,
# nóng nhất lúc gio_nong_nhat. np.cos tính cos cho từng phần tử của t.
trung_binh = 28.0                  # °C
bien_do = 5.0                      # dao động lên xuống bao nhiêu độ
gio_nong_nhat = 14.0
mo_hinh = trung_binh + bien_do * np.cos(2 * np.pi * (t - gio_nong_nhat) / 24)

# ---- 4. Vẽ: plt.plot(x, y) nối các điểm (x, y) thành đường
plt.figure(figsize=(7, 3.8))
plt.plot(gio_do, nhiet_do, "o", color="#c1121f", label="số đo")         # "o" = chỉ vẽ chấm
plt.plot(t, mo_hinh, "-", color="#0b4f8a", label="mô hình hình sin")    # "-" = vẽ đường
plt.axhline(nhiet_do.mean(), ls="--", color="gray", label="trung bình số đo")
plt.xlabel("giờ trong ngày")
plt.ylabel("nhiệt độ (°C)")
plt.title("Nhiệt độ một ngày hè ở Hà Nội")
plt.legend()
plt.tight_layout()
plt.show()
