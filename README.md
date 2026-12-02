# Habit Tracker (bản cá nhân)

App theo dõi thói quen dạng lưới, viết bằng HTML/CSS/JS thuần (ES modules), **không cần Node/npm, không cần build**. Đây là một PWA (Progressive Web App): cài lên màn hình chính iPhone qua Safari và chạy như app thật, kể cả khi offline.

- Code: https://github.com/hoang85t1/habit-tracker
- App: https://hoang85t1.github.io/habit-tracker/

## Cài lên iPhone

1. Mở link app ở trên bằng **Safari** (bắt buộc dùng Safari).
2. Bấm nút **Chia sẻ** (ô vuông có mũi tên) → **Thêm vào MH chính** (Add to Home Screen) → Thêm.
3. Từ giờ chỉ cần mở bằng icon Habit Tracker ngoài màn hình chính.

## Chạy trên laptop (để sửa code)

1. Double-click `start.bat`. Trình duyệt sẽ tự mở `http://localhost:5173`.
2. Hoặc mở PowerShell trong thư mục này và gõ: `python server.py`
3. Sửa code xong chỉ cần F5 là thấy thay đổi (server đã tắt cache khi dev).

> Đừng double-click `index.html`: trình duyệt chặn ES modules qua `file://`, bạn sẽ chỉ thấy màn hình trắng.

## Cập nhật app trên iPhone sau khi sửa code

1. Tăng `CACHE_VERSION` trong `sw.js` (ví dụ `habit-tracker-v2`).
2. Đưa file đã sửa lên repo GitHub (trên web: mở repo → **Add file → Upload files**), hoặc nhờ Claude đẩy lên.
3. Chờ khoảng 1 phút, rồi đóng hẳn app trên iPhone và mở lại 1–2 lần.

## Dữ liệu

- Dữ liệu lưu trong `localStorage` của từng máy. **Laptop và iPhone là 2 kho riêng, không tự đồng bộ.**
- ⚙︎ → **Xuất file backup** để sao lưu. Trên iPhone, file sẽ mở bảng chia sẻ để bạn lưu vào Files, Zalo hoặc Drive. Dùng **Nhập file backup** để khôi phục hoặc chuyển dữ liệu sang máy khác.
- Không có server hay tài khoản nào, nên dữ liệu không rời khỏi máy.

## Cấu trúc

```
index.html            khung trang + 2 hộp thoại (sửa thói quen, cài đặt)
css/styles.css        giao diện dark, lưới năm, bottom-sheet
js/app.js             khởi động, gắn sự kiện, đăng ký service worker
js/store.js           state + lưu localStorage + import/export (có sanitize dữ liệu)
js/date.js            tiện ích ngày (giờ địa phương), tính chuỗi (streak)
js/views.js           dựng thẻ thói quen: lưới Năm / hàng Tuần
js/editor.js          thêm / sửa / xoá / sắp xếp + thống kê
js/settings.js        tuần bắt đầu, backup, xoá dữ liệu
sw.js                 service worker (offline)
manifest.webmanifest  thông tin để "cài" như app
server.py, start.bat  chạy local trên Windows
```

## Lộ trình

- **Giai đoạn 1 (hiện tại):** PWA dùng cá nhân. Ghi lại những gì thấy thiếu khi dùng hằng ngày.
- **Giai đoạn 2 (khi muốn bán):** port sang Expo (React Native), thêm tính năng native (widget, thông báo nhắc giờ), đổi icon và nhận diện riêng, rồi build bằng EAS trên cloud, không cần Mac. Cần tài khoản Apple Developer 99 USD/năm. Phần `date.js` và `store.js` dùng lại được.
