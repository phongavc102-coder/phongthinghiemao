# Giọng đọc Google Chirp 3 HD cho HÓA LAB

HÓA LAB phát giọng Google từ các file MP3 tạo sẵn trong thư mục `audio/`. Trình duyệt của học sinh không gọi Google, không cần key. Câu nào chưa có file (ví dụ số đo khác với lượt xem mẫu), máy mất mạng hoặc mở file trực tiếp trên máy thì tự đọc bằng giọng của trình duyệt (Edge HoaiMy). Cạnh nút **Đọc** có ô chọn giọng: các giọng Google đã tạo (từ bản 0.42 mặc định chỉ tạo 1 giọng nữ Aoede để tiết kiệm; muốn thêm giọng thì nhập ở ô *Các giọng cần tạo*) và **Giọng máy (Edge)**. Ô này chỉ hiện khi đã có file âm thanh; lựa chọn được nhớ trên từng máy.

## Cài đặt một lần

1. **Google Cloud**: vào console.cloud.google.com, chọn project (có thể dùng lại project của phần mềm bài giảng), bật **Cloud Text-to-Speech API** và thanh toán.
2. **Tạo API key**: APIs & Services → Credentials → Create credentials → API key. Bấm **Edit API key** → *API restrictions* → **Restrict key** → chỉ chọn **Cloud Text-to-Speech API** → Save. (Key chỉ dùng trên GitHub Actions nên không cần giới hạn tên miền.)
3. **Giới hạn chi phí** (nên làm):
   - Billing → Budgets & alerts → tạo ngân sách 1 USD, bật email cảnh báo.
   - APIs & Services → Cloud Text-to-Speech API → Quotas: đặt giới hạn số kí tự mỗi ngày (ví dụ 300 000).
4. **Cất key vào GitHub**: repo `phongthinghiemao` → **Settings → Secrets and variables → Actions → New repository secret**
   - Name: `GOOGLE_TTS_KEY`
   - Secret: dán key → Add secret.
   Không dán key vào file nào trong repo và không gửi qua chat.
5. **Tải lên repo** (giữ đúng cấu trúc thư mục): `index.html`, `tools/tts/collect.mjs`, `tools/tts/synth.mjs`, `tools/tts/texts.json`. Riêng `.github/workflows/giong-doc.yml` phải tạo bằng **Add file → Create new file** rồi dán nội dung (kéo thả không tải được thư mục bắt đầu bằng dấu chấm). Các file và thư mục khác (ví dụ `api/`) giữ nguyên.

## Tạo giọng đọc

- Vào tab **Actions** → **Tạo giọng đọc Google Chirp 3 HD** → **Run workflow**:
  - *Các giọng cần tạo*: mặc định `Aoede` (giọng đầu là giọng mặc định trên web). Có thể đổi, ví dụ `Aoede,Kore,Achernar,Callirrhoe,Erinome`.
  - *Tốc độ đọc*: để trống hoặc `1.05` (nhanh hơn 5%).
  - *Xoá file và giọng không còn dùng*: nên để tích.
- Workflow chạy khoảng 15–30 phút: mở từng bài, chạy **Xem mẫu** để gom câu đọc, gọi Google tạo MP3 cho câu còn thiếu của từng giọng, lưu vào `audio/<giọng>/`.
- Kết quả (số câu mỗi giọng, số kí tự đã dùng, lỗi nếu có) xem ở trang tóm tắt của lần chạy.
- Đợi GitHub Pages cập nhật (1–2 phút), mở HÓA LAB, bấm Ctrl+F5.

Từ bản 0.42, mỗi giọng gồm lời Giới thiệu bài, lời từng bước Xem mẫu, kết luận và gợi ý (không chứa số đo) của 84 bài, khoảng **150 000–170 000 kí tự**; 1 giọng dùng khoảng 1/6 mức miễn phí 1 triệu kí tự/tháng của Chirp 3 HD. Các lần sau chỉ tạo câu mới hoặc câu đã sửa. Mỗi lần thay `index.html`, workflow tự chạy lại với danh sách giọng mặc định (đổi mặc định bằng biến `TTS_VOICES` trong Settings → Secrets and variables → Actions → Variables).

Giới hạn mỗi lần chạy là 250 000 kí tự (đủ 1 giọng). Mỗi lần đổi index.html, workflow tự xoá các file MP3 và thư mục giọng không còn dùng (các giọng Kore, Leda, Despina của bản 0.40–0.41 sẽ bị xoá). Muốn thêm nhiều giọng mới cùng lúc thì chạy làm 2 lần, mỗi lần vài giọng, hoặc sửa `TTS_MAX_CHARS` trong `giong-doc.yml`. Tạo hơn khoảng 12 giọng trong một tháng sẽ vượt mức miễn phí.

## Khi có lỗi

- `Thiếu GOOGLE_TTS_KEY`: chưa tạo Secret hoặc đặt sai tên.
- `HTTP 403`: chưa bật Text-to-Speech API hoặc thanh toán, hoặc key bị giới hạn sai API.
- `HTTP 429`: vượt hạn mức; workflow tự thử lại, nếu vẫn lỗi thì chạy lại sau.
- `vượt giới hạn TTS_MAX_CHARS`: số kí tự cần tạo lớn hơn 400 000; giảm số giọng hoặc sửa con số trong `giong-doc.yml` nếu chắc chắn.
