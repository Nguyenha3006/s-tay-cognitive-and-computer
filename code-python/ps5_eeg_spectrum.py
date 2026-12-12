# CÁCH ĐỌC FILE NÀY (dễ hiểu):
# EEG là sóng điện não đo trên da đầu; ta tách nó thành các "nốt nhạc" tần số bằng FFT.
# Khi nhắm mắt, sóng alpha 10 Hz mạnh lên, giống một nốt nhạc đột nhiên to hơn trong bản nhạc.
# Bên trái là phổ (nốt nào to), bên phải là spectrogram (nốt nào to ở thời điểm nào).
"""9.40 – PS5 (viết lại bằng Python): Phân tích phổ tín hiệu EEG.
Tín hiệu ở đây là MÔ PHỎNG: nền nhiễu 1/f + sóng alpha 10 Hz xuất hiện khi "nhắm mắt".
"""
import numpy as np
import matplotlib.pyplot as plt
rng = np.random.default_rng(1)

fs = 250.0                       # Hz
t = np.arange(0, 20, 1/fs)
# nhiễu hồng (1/f) tạo bằng lọc trong miền tần số
white = rng.standard_normal(len(t))
f = np.fft.rfftfreq(len(t), 1/fs); spec = np.fft.rfft(white); spec[1:] /= np.sqrt(f[1:]); spec[0] = 0
pink = np.fft.irfft(spec, n=len(t)); pink /= pink.std()
eyes_closed = (t > 10)
alpha = 1.5 * np.sin(2*np.pi*10*t) * eyes_closed
eeg = pink + alpha + 0.3*np.sin(2*np.pi*50*t)       # + nhiễu điện lưới 50 Hz

def psd(x, fs, nwin=512):
    """Welch: chia đoạn chồng 50%, cửa sổ Hann, lấy trung bình |FFT|²."""
    w = np.hanning(nwin); step = nwin // 2; segs = []
    for s in range(0, len(x) - nwin, step):
        X = np.fft.rfft(w * (x[s:s+nwin] - x[s:s+nwin].mean()))
        segs.append(np.abs(X)**2 / (fs * (w**2).sum()))
    return np.fft.rfftfreq(nwin, 1/fs), np.mean(segs, axis=0)

fo, Po = psd(eeg[~eyes_closed], fs); fc, Pc = psd(eeg[eyes_closed], fs)

# spectrogram đơn giản
nwin, step = 256, 32
starts = range(0, len(t) - nwin, step)
S = np.array([np.abs(np.fft.rfft(np.hanning(nwin)*eeg[s:s+nwin]))**2 for s in starts]).T
fs_ax = np.fft.rfftfreq(nwin, 1/fs)

fig, ax = plt.subplots(1, 2, figsize=(10, 3.8))
ax[0].semilogy(fo, Po, label="mở mắt"); ax[0].semilogy(fc, Pc, label="nhắm mắt", color="#c1121f")
ax[0].set_xlim(0, 60); ax[0].set_xlabel("Hz"); ax[0].set_title("Mật độ phổ công suất (Welch)"); ax[0].legend()
ax[1].imshow(10*np.log10(S[fs_ax <= 40] + 1e-12), aspect="auto", origin="lower",
             extent=[0, t[-1], 0, 40], cmap="magma")
ax[1].set_xlabel("thời gian (s)"); ax[1].set_ylabel("Hz"); ax[1].set_title("Spectrogram")
plt.tight_layout(); plt.show()
band = (fc >= 8) & (fc <= 12)
print(f"Công suất alpha tăng {Pc[band].sum()/Po[band].sum():.1f} lần khi nhắm mắt")
# BÀI TẬP: đổi nwin thành 128 và 1024 – đánh đổi giữa độ phân giải tần số và thời gian là gì?
