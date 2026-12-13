<div align="center">

# 🧠 Sổ học Computation and Cognition

**A self-study platform for MIT Course 6-9 (Computation and Cognition), built from MIT OpenCourseWare and written in plain Vietnamese.**

Web tự học ngành **Computation and Cognition (MIT 6-9)**: lộ trình theo ngày, bài giảng dễ hiểu, kho bài tập, code Python chạy ngay trên trình duyệt và lab thực hành.

[![Live site](https://img.shields.io/badge/Live_site-GitHub_Pages-2ea44f?style=for-the-badge&logo=github)](https://nguyenha3006.github.io/s-tay-cognitive-and-computer/)
[![Python](https://img.shields.io/badge/Python-NumPy_·_Matplotlib-3776AB?style=for-the-badge&logo=python&logoColor=white)](code-python/)
[![Source](https://img.shields.io/badge/Content-MIT_OpenCourseWare-A31F34?style=for-the-badge)](https://ocw.mit.edu/)
[![License](https://img.shields.io/badge/License-CC_BY--NC--SA_4.0-lightgrey?style=for-the-badge)](LICENSE)

[**Mở web học »**](https://nguyenha3006.github.io/s-tay-cognitive-and-computer/) · [Code Python](code-python/) · [Hướng dẫn ngành 6-9](huong-dan-hoc-6-9.md)

</div>

---

## Vì sao có dự án này

MIT 6-9 kết hợp khoa học thần kinh, tâm lý học nhận thức và khoa học máy tính. Tài liệu MIT OCW rất tốt nhưng khá hàn lâm và bằng tiếng Anh. Dự án này sắp xếp lại các khóa OCW thành **một lộ trình học từng ngày**, giải thích bằng tiếng Việt đơn giản, đi từ dễ đến khó, và biến bài tập lý thuyết thành **code Python có thể chạy, sửa và quan sát kết quả**.

## Tính năng chính

| | Tính năng | Mô tả |
|---|---|---|
| 📅 | **Lộ trình theo ngày** | Lịch học theo nhịp học kỳ MIT, mỗi buổi có mục tiêu, phần "Hiểu nhanh" và bài cần làm |
| 🧪 | **Thí nghiệm tương tác** | Kéo thanh trượt để điều khiển mô phỏng neuron, rồi trả lời câu hỏi và nhận phản hồi ngay |
| 🐍 | **Code chạy trên trình duyệt** | Bài thực hành Python tự chấm, chạy bằng [Pyodide](https://pyodide.org/), không cần cài đặt |
| 📚 | **Kho bài tập** | Câu hỏi ôn tập có gợi ý, lọc theo mức độ "Dễ → khó" |
| 🔬 | **Lab thực hành** | Các nhiệm vụ nhỏ quanh mô phỏng neuron, EEG và suy luận Bayes |
| 🎓 | **Chứng chỉ & portfolio** | Kế hoạch chứng chỉ MITx và các mốc portfolio GitHub |
| 🔔 | **Nhắc học** | Streak, XP, huy hiệu và nhắc nhở hằng ngày |

## Code Python (viết lại từ bài tập MIT)

Mỗi bài có bản `.py` và notebook `.ipynb`. Bấm badge để mở thẳng trên Google Colab.

| Bài | Chủ đề | Khóa MIT | Mở |
|---|---|---|---|
| `b1` – `b3` | Python cơ bản, NumPy, mô phỏng từng bước (Euler) | Khởi động | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/Nguyenha3006/s-tay-cognitive-and-computer/blob/main/code-python/b3_mo_phong_tung_buoc.ipynb) |
| `ps1_nernst_rc` | Điện thế Nernst, màng tế bào như mạch RC | 9.40 | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/Nguyenha3006/s-tay-cognitive-and-computer/blob/main/code-python/ps1_nernst_rc.ipynb) |
| `ps2_lif_hh` | Neuron integrate-and-fire và Hodgkin–Huxley | 9.40 | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/Nguyenha3006/s-tay-cognitive-and-computer/blob/main/code-python/ps2_lif_hh.ipynb) |
| `ps4_sta` | Spike-triggered average, receptive field | 9.40 | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/Nguyenha3006/s-tay-cognitive-and-computer/blob/main/code-python/ps4_sta.ipynb) |
| `ps5_eeg_spectrum` | Phổ EEG, FFT, spectrogram, sóng alpha | 9.40 | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/Nguyenha3006/s-tay-cognitive-and-computer/blob/main/code-python/ps5_eeg_spectrum.ipynb) |
| `ps6_perceptron_pca` | Perceptron và PCA | 9.40 | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/Nguyenha3006/s-tay-cognitive-and-computer/blob/main/code-python/ps6_perceptron_pca.ipynb) |
| `ps7_hopfield` | Mạng Hopfield, bộ nhớ liên kết | 9.40 / 9.641J | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/Nguyenha3006/s-tay-cognitive-and-computer/blob/main/code-python/ps7_hopfield.ipynb) |
| `neural_decoding` | Giải mã thần kinh, cross-validation | RES.9-003 | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/Nguyenha3006/s-tay-cognitive-and-computer/blob/main/code-python/neural_decoding.ipynb) |
| `psychometric_fit` | Hàm tâm trắc, PSE, ảo giác Müller-Lyer | 9.35 | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/Nguyenha3006/s-tay-cognitive-and-computer/blob/main/code-python/psychometric_fit.ipynb) |
| `bayes_number_game` | Suy luận Bayes, "number game" của Tenenbaum | 9.66J | [![Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/Nguyenha3006/s-tay-cognitive-and-computer/blob/main/code-python/bayes_number_game.ipynb) |

Chạy trên máy:

```bash
pip install numpy matplotlib
python code-python/ps2_lif_hh.py
```

## Cấu trúc repo

```text
.
├── docs/                    # Web học (GitHub Pages), HTML + JS thuần, không cần build
│   ├── index.html, app.js   # Giao diện và logic
│   ├── levels.js            # Các thí nghiệm tương tác
│   └── *.json               # Bài học, kho câu hỏi, bài code, bậc thang bài tập
├── code-python/             # Bài tập viết lại bằng Python (.py + .ipynb)
├── huong-dan-hoc-6-9.md     # Hướng dẫn ngành và danh sách khóa OCW đã kiểm tra
└── lich-hoc-mac-dinh.json   # Lịch học mặc định theo nhịp học kỳ MIT
```

## Công nghệ

`HTML` · `CSS` · `JavaScript (vanilla)` · `Pyodide` · `Python` · `NumPy` · `Matplotlib` · `Jupyter` · `GitHub Pages`

## Lộ trình phát triển

- [x] Lộ trình học theo ngày và bài giảng tiếng Việt
- [x] Kho bài tập, thí nghiệm tương tác, code chạy trên trình duyệt
- [x] Bài tập 9.40 viết lại bằng Python + notebook Colab
- [ ] Thêm thí nghiệm tương tác cho các chương sau
- [ ] Ảnh chụp màn hình và video demo trong README

## Ghi chú và giấy phép

- Trên GitHub Pages, tiến độ học được lưu trong trình duyệt (localStorage).
- Nội dung khóa học dựa trên **MIT OpenCourseWare**, giấy phép [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Code Python là bản viết lại theo chủ đề bài tập, **không phải lời giải chính thức của MIT**. Dự án dùng cho mục đích tự học, phi thương mại, và không liên kết với MIT.
