# BÀI KHỞI ĐỘNG 1: PYTHON CƠ BẢN QUA VÍ DỤ ĐỜI THƯỜNG
# Mục tiêu: làm quen với biến, list, vòng lặp for, hàm và lệnh print.
# Cách học: đọc từ trên xuống, bấm chạy, rồi thử sửa một con số và chạy lại.
import matplotlib.pyplot as plt   # thư viện vẽ đồ thị, ta đặt biệt danh ngắn là plt

# ---- 1. BIẾN: một cái hộp có dán nhãn tên, bên trong cất một giá trị
ten = "Lan"            # chuỗi chữ (string), đặt trong dấu nháy
tuoi = 20              # số nguyên (int)
chieu_cao = 1.58       # số thực (float), Python dùng dấu chấm thay dấu phẩy
print("Xin chào", ten, "năm nay", tuoi, "tuổi, cao", chieu_cao, "m")

# ---- 2. LIST: một dãy giá trị xếp theo thứ tự, đặt trong ngoặc vuông
diem = [7.5, 8.0, 6.5, 9.0, 8.5]                 # điểm 5 bài kiểm tra
print("Bài đầu tiên được", diem[0], "điểm")      # Python đếm vị trí từ 0
print("Bài cuối cùng được", diem[-1], "điểm")    # -1 nghĩa là phần tử cuối
print("Có tất cả", len(diem), "bài")             # len() đếm số phần tử

# ---- 3. VÒNG LẶP FOR: làm cùng một việc cho từng phần tử
tong = 0
for d in diem:          # lần lượt d = 7.5, rồi 8.0, rồi 6.5, ...
    tong = tong + d     # cộng dồn, giống bấm máy tính từng số một
trung_binh = tong / len(diem)
print(f"Điểm trung bình: {trung_binh:.2f}")      # f-string chèn biến vào chữ; .2f = 2 số lẻ

# ---- 4. HÀM: đóng gói một "công thức" để dùng lại nhiều lần
def xep_loai(dtb):
    """Nhận điểm trung bình, trả về xếp loại."""
    if dtb >= 8.0:
        return "Giỏi"
    elif dtb >= 6.5:
        return "Khá"
    else:
        return "Trung bình"

print("Xếp loại:", xep_loai(trung_binh))

# ---- 5. ĐẾM BƯỚC CHÂN TRONG MỘT TUẦN
thu = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"]
buoc = [6200, 8100, 4500, 10300, 7600, 12000, 3900]
muc_tieu = 8000
so_ngay_dat = 0
for i in range(len(buoc)):          # range(7) cho i = 0, 1, ..., 6
    if buoc[i] >= muc_tieu:
        so_ngay_dat += 1            # viết tắt của so_ngay_dat = so_ngay_dat + 1
        print(thu[i], "đạt mục tiêu với", buoc[i], "bước")
print("Số ngày đạt mục tiêu:", so_ngay_dat, "/ 7")

# ---- 6. VẼ ĐỒ THỊ CỘT
# Dòng dưới tạo list màu: xanh nếu ngày đó đạt mục tiêu, cam nếu chưa
mau = ["#2a9d8f" if b >= muc_tieu else "#e76f51" for b in buoc]
plt.figure(figsize=(7, 3.5))                     # mở một khung hình rộng 7, cao 3.5
plt.bar(thu, buoc, color=mau)                    # vẽ cột: trục ngang là thứ, cao là số bước
plt.axhline(muc_tieu, ls="--", color="gray", label=f"mục tiêu {muc_tieu} bước")
plt.ylabel("số bước")
plt.title("Số bước chân mỗi ngày trong tuần")
plt.legend()
plt.tight_layout()
plt.show()                                       # hiện hình
