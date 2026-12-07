# Giọng đọc Google Chirp 3 HD cho HÓA LAB

HÓA LAB phát giọng Google từ các file MP3 tạo sẵn trong thư mục `audio/`. Trình duyệt của học sinh không gọi Google, không cần key. Câu nào chưa có file (ví dụ số đo khác với lượt xem mẫu), máy mất mạng hoặc mở file trực tiếp trên máy thì tự đọc bằng giọng của trình duyệt (Edge HoaiMy). Cạnh nút **Đọc** có ô chọn **Giọng Google HD / Giọng máy (Edge)**; ô này chỉ hiện khi đã có file âm thanh.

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
5. **Tải lên repo** (giữ đúng cấu trúc thư mục): `index.html`, `.gitignore`, `.github/workflows/giong-doc.yml`, `tools/tts/collect.mjs`, `tools/tts/synth.mjs`, `tools/tts/texts.json`. Các file và thư mục khác (ví dụ `api/`) giữ nguyên.

## Tạo giọng đọc

- Vào tab **Actions** → **Tạo giọng đọc Google Chirp 3 HD** → **Run workflow** → chọn giọng → **Run workflow**.
- Workflow chạy khoảng 10–20 phút: mở từng bài, chạy **Xem mẫu** để gom câu đọc, gọi Google tạo MP3 cho câu còn thiếu, rồi lưu vào thư mục `audio/`.
- Kết quả (số câu, số kí tự đã dùng, lỗi nếu có) xem ở trang tóm tắt của lần chạy.
- Đợi GitHub Pages cập nhật (1–2 phút), mở HÓA LAB, bấm Ctrl+F5.

Lần đầu khoảng **1 075 câu ≈ 82 000 kí tự**, nằm trong mức miễn phí 1 triệu kí tự/tháng của Chirp 3 HD. Các lần sau chỉ tạo câu mới hoặc câu đã sửa. Mỗi lần thay `index.html`, workflow tự chạy lại.

## Đổi giọng

Chạy lại workflow và chọn giọng khác (Aoede, Kore, Leda, Despina là giọng nữ; Charon, Puck là giọng nam). Đổi giọng thì phải tạo lại toàn bộ (khoảng 82 000 kí tự). Nên tích **Xoá file âm thanh không còn dùng** để repo không phình to. Có thể nghe thử các giọng trong Google Cloud Console → Media Studio trước khi chọn.

## Khi có lỗi

- `Thiếu GOOGLE_TTS_KEY`: chưa tạo Secret hoặc đặt sai tên.
- `HTTP 403`: chưa bật Text-to-Speech API hoặc thanh toán, hoặc key bị giới hạn sai API.
- `HTTP 429`: vượt hạn mức; workflow tự thử lại, nếu vẫn lỗi thì chạy lại sau.
- `vượt giới hạn TTS_MAX_CHARS`: số kí tự cần tạo lớn hơn 300 000; sửa con số trong `giong-doc.yml` nếu chắc chắn.
