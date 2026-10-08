# Ghi chú — ext dò tên riêng cho Quick Translator

## Mục đích

Tìm tên nhân vật / thế lực / chiêu thức **chưa có trong từ điển QT**, xuất ra danh sách
dán thẳng vào "từ điển riêng" của vBook.

Giải quyết đúng lỗi mô tả trong `qt/DOC-CAI-NAY.txt`: tên không có trong từ điển bị tách
thành từng chữ rời, ví dụ `毛晓琴` → "cọng lông hiểu đàn".

---

## Cơ chế phát hiện

Dựa trên hành vi **đo được** của `Qt.translate` (2026-09-06):

| Chuỗi thử | Kết quả segments |
|---|---|
| `张三笑了` — tên **có** trong từ điển | `张三` gộp thành **một** đoạn `srcLen=2` |
| `毛晓琴笑了` — tên **không có** | 毛 / 晓 / 琴 tách thành **ba** đoạn `srcLen=1` |

→ **Chuỗi các đoạn `srcLen=1` liên tiếp = ứng viên tên riêng chưa có.**

Đoạn xen giữa có `srcLen=0` (dấu cách app chèn vào bản dịch) — phải **bỏ qua mà không
cắt chuỗi đang gom**, nếu không sẽ không bao giờ gom được chuỗi dài hơn 1 chữ.

### Ba thứ trong tài liệu KHÔNG dùng được

Đã đo trên máy thật, tài liệu API sai ở cả ba:

1. **`type` không đáng tin.** Tài liệu ghi `1=Name`, `2=VietPhrase`. Thực tế `笑了`
   được `type=1` còn `张三` được `type=2`. Không dùng trường này để nhận tên.
2. **`ner: 1` trả về chuỗi RỖNG.** Không dùng.
3. **`person_name: true` không có tác dụng.** `Qt.translate('毛晓琴','hv')` và cùng lệnh
   kèm `person_name` cho kết quả giống hệt nhau.

---

## Cắt hư từ — bắt buộc

Chuỗi bị vỡ hay dính hư từ ở hai đầu. Đo trên 5 chương khi **chưa** cắt:

| Kết quả thô | Vấn đề |
|---|---|
| `萧诺` ×2 | đúng |
| `了萧诺` ×2 | dính trợ từ `了`, tách khỏi chính nó |
| `宗的`, `金塔的` | dính `的` |
| `宗给` | dính `给` |

7 ứng viên, 4 là rác. Sau khi cắt hư từ hai đầu: **4 ứng viên, 0 rác**, và `萧诺` gộp
lại thành ×7.

Danh sách `STOP` giữ ở mức **thận trọng** — chỉ những chữ gần như chắc chắn là ngữ pháp.
**Đừng thêm** những chữ hay nằm trong tên tu tiên như `无` (无极), `天` (天道), `道`,
`极`. Thêm vào là ăn mất tên thật.

---

## Chi phí request — 1, và đừng bao giờ để nó tăng

**Lấy văn bản từ file TXT sẵn có của site**, không cào từng chương:

```
/txt/?id=<id>&p=1     -> 500 chương trong MỘT request
```

### Bản v1 đã làm sai và hậu quả

v1 cào trang 1 của từng chương: quét N chương = **N+1 request**. Ngay lần chạy thử đầu
tiên của người dùng đã **bị chặn IP** (302 → google.com).

Điều tệ nhất: NOTES của ext shudugu đã ghi rõ site phạt nặng khi bắn liên tiếp, và
chính tôi viết dòng đó — rồi vẫn thiết kế một công cụ bắn 41 request không nghỉ.

**Bài học: trước khi viết vòng lặp gọi mạng, hỏi trước "site có sẵn cách lấy hàng loạt
không?".** Ở đây có, và nó nằm ngay trên trang truyện dưới nút `TXT下载`.

Đổi lại còn được nhiều dữ liệu hơn: 500 chương thay vì 5-40, nên tần suất chính xác hơn hẳn.

### `sleep()` có tồn tại

Đã đo trên máy thật: `typeof sleep === 'function'`, và `sleep(400)` trôi qua đúng 401ms.
Cảnh báo trong NOTES của ext 69shuba rằng `sleep()` không có ở mọi bản vBook **không**
áp dụng cho bản này.

Nhưng đừng dùng nó để "chữa" một thiết kế nhiều request — giãn nhịp chỉ kéo dài thời
gian chạy và vẫn có thể vượt hạn giờ của vBook. Giảm số request mới là cách đúng.

---

## Cấu trúc

`toc.js` **không** trả về chương thật, mà trả về các *mục quét* với URL giả
`/<id>/qtscan-<N>.html`. Chỉ `chap.js` của ext này hiểu URL đó — nó parse ra id truyện
và số chương, rồi chạy quét. URL này không tồn tại trên site và không bao giờ được tải.

`chap.js` trả về hai khối: **DÁN VÀO TỪ ĐIỂN** (dòng sạch dạng `汉字=Hán Việt`, dán
thẳng được) và **TẦN SUẤT** (kèm số lần xuất hiện để bạn tự lọc).

---

## Ngưỡng và giới hạn

- Chỉ giữ ứng viên xuất hiện **từ 2 lần trở lên**. Xuất hiện một lần thường là cụm bị vỡ
  ngẫu nhiên chứ không phải tên.
- Chỉ nhận chuỗi **2-4 chữ**. Một chữ thì không đủ tin; trên 4 chữ thường là cả câu vỡ.
- Tối đa 120 mục mỗi lần quét.
- **Không phải mục nào cũng là tên.** Đây là công cụ gợi ý, phải đọc lại trước khi dùng.

---

## Việc còn treo

**Extension không ghi được vào từ điển riêng của vBook** — không có API. Nên chỉ đề xuất
được danh sách, người dùng vẫn phải nhập tay. Muốn tự động hoàn toàn thì phải làm ext
loại `translate` tự đứng ra dịch (hướng B đã bàn), lớn hơn nhiều.

**Chỉ chạy với shudugu.org.** Selector lấy từ `vbook-shudugu`. Muốn dùng cho nguồn khác
thì đổi `getDoc` / `#list a` / `div.con` trong `config.js` và `chap.js`.

**Danh sách STOP mới thử trên một truyện.** Nếu thấy tên thật bị ăn mất, xem lại nó trước.
