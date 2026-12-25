# Frontend

Ứng dụng cửa hàng viết bằng React, React Router và Vite. Mã giao diện chính nằm trong `src/`.

## Cấu trúc source

```text
src/
├── App.jsx          # Khai báo route
├── main.jsx         # Khởi tạo ứng dụng và các context
├── pages/           # Màn hình theo route
├── components/      # Header, footer, banner, card và phần giao diện dùng chung
├── context/         # Trạng thái đăng nhập, giỏ hàng và wishlist
├── hooks/           # Hook dùng chung, bao gồm lấy sản phẩm
├── data/            # Dữ liệu sản phẩm dự phòng
└── lib/             # Cấu hình API và tiện ích
```

Khi thêm màn hình, đặt component trang trong `src/pages/` rồi khai báo URL trong `src/App.jsx`. Phần dùng lại giữa nhiều màn hình đặt trong `src/components/`.

## Chạy và kiểm tra

- `npm run dev` — chạy máy chủ phát triển Vite.
- `npm run build` — tạo bản production trong `dist/`.
- `npm run lint` — kiểm tra ESLint.

API mặc định dùng `http://localhost:5000/api`. Có thể cấu hình `VITE_API_URL` và `VITE_GOOGLE_CLIENT_ID` trong file `.env` của frontend.