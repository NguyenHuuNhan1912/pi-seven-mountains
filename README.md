# Thất Sơn, The Sacred Seven

Website kể chuyện 3D về Bảy Núi, An Giang. Địa hình, đường đồng mức và thanh tiến trình đều dựng từ dữ liệu độ cao thật.

## Chạy dự án

```bash
npm install
npm run dev                 # http://localhost:3000
npm run build && npm start
```

Đặt `NEXT_PUBLIC_SITE_URL` thành tên miền thật trước khi build để canonical, sitemap và ảnh chia sẻ đúng địa chỉ.

Thêm `?quality=low`, `medium` hoặc `high` vào URL để ép mức đồ họa. Mặc định trang tự chọn theo thiết bị và tự hạ khi khung hình chậm.

## Cấu trúc

| Thư mục | Nội dung |
| --- | --- |
| `src/app/[locale]` | Trang chủ, trang từng núi, nguồn và giấy phép |
| `src/components` | Bố cục, điều hướng, UI, các phần của trang chủ |
| `src/features` | Bản đồ, hành trình, thư viện, ngôn ngữ, giao diện sáng tối |
| `src/three` | Cảnh 3D: shader, camera, hiệu ứng, cấu hình chất lượng |
| `src/data` | Dữ liệu núi, địa điểm, ảnh, địa hình |
| `src/stores/experience.ts` | Trạng thái chung giữa giao diện và cảnh 3D |
| `messages` | Bản dịch 10 ngôn ngữ, `vi.json` là bản gốc |

Giao diện và cảnh 3D không gọi nhau trực tiếp. Mỗi phần của trang đặt `mode` và `focus` trong store, `CameraDirector` là nơi duy nhất di chuyển camera, còn `src/three/lib/bridge.ts` nối nhãn DOM với đỉnh núi.

## Script

| Lệnh | Công dụng |
| --- | --- |
| `node scripts/build-terrain.mjs` | Tải dữ liệu độ cao và dựng lại bản đồ địa hình |
| `node scripts/capture-stills.mjs [url]` | Chụp ảnh chờ và ảnh chia sẻ từ cảnh 3D |
| `node scripts/check-messages.mjs` | So khóa và biến giữa các bản dịch |
| `node scripts/check-site.mjs [url]` | Kiểm tra tương tác, 404, tràn ngang trên bản production |
| `node scripts/check-perf.mjs [url]` | Đo tốc độ khung hình và thời gian khởi động |

Các script chụp và kiểm tra dùng Microsoft Edge đã cài trên máy.

## Dữ liệu

Độ cao: Terrain Tiles trên AWS Open Data. Bản đồ nền: OpenStreetMap contributors. Ảnh: Wikimedia Commons, tác giả và giấy phép nằm trong `src/data/photos.json` và trang `/credits`. Địa danh theo Nghị quyết 1654/NQ-UBTVQH15.

Núi Nước quá nhỏ so với độ phân giải của dữ liệu nên được dựng lại theo chiều cao và chu vi đã công bố. Chiều cao trong cảnh được phóng đại 2,2 lần.
