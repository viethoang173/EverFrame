# EverFrame

Trang web xem ảnh từ **Google Drive**, viết bằng React. Web chỉ có frontend, không cần server hay cơ sở dữ liệu.

Danh sách album nằm trong một **Google Sheet**. Mỗi dòng là một album, trỏ tới một folder Google Drive. Muốn thêm hoặc bớt album, bạn chỉ cần sửa Sheet, không phải deploy lại.

## Tính năng

- **Danh sách album:** ảnh bìa ghép từ ảnh thật trong folder, có số ảnh và ô tìm kiếm.
- **Xem album:** lưới ảnh kiểu masonry, giữ đúng tỉ lệ ảnh.
- **Trình xem ảnh:**
  - Chuyển ảnh bằng phím ← →, nút bấm, hoặc vuốt trên điện thoại.
  - Zoom bằng lăn chuột, nháy đúp hoặc dùng hai ngón tay. Khi đã zoom, kéo để di chuyển ảnh.
  - Xoay ảnh 90°.
  - Dải ảnh nhỏ bên dưới để nhảy nhanh.
  - Tải ảnh gốc về máy.
- **Chọn nhiều ảnh:** tải về thành một file `.zip`.
- **Album riêng tư:** người xem đăng nhập Google và chỉ thấy những folder đã được share cho email của họ.
- **Quản trị:** chủ sở hữu ảnh có thể xóa một hoặc nhiều ảnh. Ảnh được chuyển vào Thùng rác Drive và khôi phục được trong 30 ngày.
- **Giao diện:** sáng và tối, dùng tốt trên điện thoại.

## Công nghệ

- [React 18](https://react.dev) và [Vite](https://vitejs.dev)
- [Google Drive API v3](https://developers.google.com/drive/api): đọc danh sách ảnh, tải ảnh, xóa ảnh.
- [Google Identity Services](https://developers.google.com/identity/oauth2/web/guides/use-token-model): đăng nhập Google để xem folder riêng tư.
- [fflate](https://github.com/101arrowz/fflate): nén nhiều ảnh thành file zip ngay trong trình duyệt.

## Cài đặt

### 1. Yêu cầu

- Node.js 18 trở lên
- Một tài khoản Google

### 2. Tạo API key và OAuth Client trên Google Cloud

1. Vào [Google Cloud Console](https://console.cloud.google.com) và tạo một Project mới.
2. Bật **Google Drive API** tại [trang thư viện API](https://console.cloud.google.com/apis/library/drive.googleapis.com).
3. **Tạo API key** tại [Credentials](https://console.cloud.google.com/apis/credentials), chọn **Create credentials → API key**:
   - **API restrictions:** chỉ chọn Google Drive API.
   - **Application restrictions:** chọn Websites, thêm `http://localhost:5173/*` và domain của bạn khi deploy.
4. **Cấu hình màn hình đăng nhập** tại [Google Auth Platform](https://console.cloud.google.com/auth/overview), chọn **Audience: External**.
5. **Tạo OAuth Client ID** tại [Clients](https://console.cloud.google.com/auth/clients), chọn **Create client → Web application**:
   - **Authorized JavaScript origins:** thêm `http://localhost:5173` và domain của bạn khi deploy, ví dụ `https://ten-ban.github.io`. Chỉ ghi domain, không có đường dẫn.
6. Khi app còn ở chế độ **Testing**, chỉ những email có trong **Audience → Test users** mới đăng nhập được.

> Nếu chỉ dùng album công khai, bạn có thể bỏ qua bước 4–6. Khi đó web chạy được mà không cần đăng nhập.

### 3. Tạo Google Sheet danh sách album

Tạo một Google Sheet theo mẫu dưới đây. Dòng 1 là tiêu đề:

| folder | link |
|---|---|
| Du lịch Đà Lạt | https://drive.google.com/drive/folders/xxxxxxxx |
| Sinh nhật 2025 | https://drive.google.com/drive/folders/yyyyyyyy |

- Share Sheet ở chế độ **Anyone with the link, Viewer**.
- Lấy **Sheet ID** từ link Sheet. Đó là đoạn nằm giữa `/d/` và `/edit`:
  `https://docs.google.com/spreadsheets/d/`**`SHEET_ID`**`/edit`

**Quyền của từng folder ảnh:**
- **Album công khai:** share folder ở chế độ **Anyone with the link, Viewer**.
- **Album riêng tư:** để **Restricted** và share cho từng email cần xem.

### 4. Cấu hình và chạy

```bash
npm install
cp .env.example .env   # rồi điền các giá trị vào .env
npm run dev            # mở http://localhost:5173
```

File `.env`:

```env
VITE_GOOGLE_API_KEY=AIzaSy...
VITE_SHEET_ID=1AbC...
VITE_GOOGLE_CLIENT_ID=1234567890-xxxx.apps.googleusercontent.com
```

## Deploy lên GitHub Pages

Project có sẵn workflow [.github/workflows/deploy.yml](.github/workflows/deploy.yml). Mỗi lần bạn push lên nhánh `main`, GitHub tự build và deploy.

1. Push code lên một repo GitHub **public**.
2. Vào **Settings → Secrets and variables → Actions → Variables** và tạo 3 biến `VITE_GOOGLE_API_KEY`, `VITE_SHEET_ID`, `VITE_GOOGLE_CLIENT_ID`, giá trị giống trong file `.env`.
3. Vào **Settings → Pages → Source** và chọn **GitHub Actions**.
4. Sau khi workflow chạy xong, web có địa chỉ `https://<username>.github.io/<tên-repo>/`.
5. Trên Google Cloud, thêm domain `https://<username>.github.io` vào:
   - **Authorized JavaScript origins** của OAuth Client,
   - **Website restrictions** của API key, dưới dạng `https://<username>.github.io/*`.

Trang chính sách quyền riêng tư nằm ở `/privacy.html`. Bạn cần link này khi điền mục **Branding** để Publish app trên Google Cloud.

## Bảo mật

- Vì web chỉ có frontend, API key, Client ID và Sheet ID sẽ nằm trong file JS mà trình duyệt tải về. Điều này không thể tránh và cũng là cách Google thiết kế. Cách bảo vệ là **giới hạn API key theo domain và chỉ cho Drive API**.
- Không bao giờ đưa **Client secret** vào project.
- File `.env` đã nằm trong `.gitignore`, nên không bị đẩy lên GitHub.
- **Quyền đăng nhập:**
  - Người xem chỉ cấp quyền **đọc** Drive.
  - Quyền **chỉnh sửa** chỉ được xin khi chủ sở hữu bấm xóa ảnh.
  - Token chỉ lưu trong trình duyệt của người dùng và tự hết hạn sau khoảng 1 giờ.
- Album riêng tư do chính Google Drive bảo vệ. Ai chưa được share thì không xem được, kể cả khi biết link.

## Giới hạn

- Khi app chưa được Google xét duyệt, tối đa **100 người** đăng nhập được, và họ sẽ thấy màn hình cảnh báo "unverified app" ở lần đăng nhập đầu tiên. Album công khai không bị giới hạn này.
- File zip được tạo ngay trong trình duyệt. Với album rất lớn, nên tải trực tiếp từ Google Drive qua nút **Mở trên Drive**.

## Cấu trúc thư mục

```
src/
├── App.jsx                  # Khung trang, thanh trên cùng, đổi theme
├── auth.jsx                 # Đăng nhập Google (OAuth token), xin thêm quyền xóa
├── drive.js                 # Gọi Drive API: liệt kê, tải, xóa ảnh, nén zip
├── folders.js               # Đọc danh sách album từ Google Sheet
├── theme.js                 # Giao diện sáng/tối
├── useFolderImages.js       # Hook tải danh sách ảnh của một album (có cache)
├── styles.css
└── components/
    ├── FolderList.jsx       # Trang chủ: danh sách album
    ├── FolderView.jsx       # Trang album: lưới ảnh, chọn nhiều, xóa
    ├── Lightbox.jsx         # Trình xem ảnh: zoom, xoay, tải về
    ├── DriveImage.jsx       # Hiển thị ảnh Drive (công khai hoặc qua token)
    ├── ConfirmDialog.jsx
    ├── Toast.jsx
    └── Icons.jsx
public/
└── privacy.html             # Chính sách quyền riêng tư
```

## Lệnh

| Lệnh | Mô tả |
|---|---|
| `npm run dev` | Chạy web ở chế độ phát triển (http://localhost:5173) |
| `npm run build` | Build ra thư mục `dist/` |
| `npm run preview` | Xem thử bản build |
