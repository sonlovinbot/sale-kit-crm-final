# 🚀 SaleKit AI - Trợ lý CRM & Sales Thông Minh

SaleKit là một hệ thống CRM (Customer Relationship Management) tối giản nhưng mạnh mẽ, được thiết kế chuyên biệt để giúp đội ngũ tiền tuyến (Sales) tối ưu hóa quy trình theo dõi, quản lý vòng đời khách hàng và tự động sinh kịch bản chốt đơn nhờ trí tuệ nhân tạo (AI).

## 🌟 Những gì đã có (Currently Implemented)

- **Quản lý dữ liệu tập trung (Global State & Persist):**
  - Mọi thao tác Thêm, Sửa, Xóa khách hàng đều đồng bộ theo thời gian thực trên toàn bộ phân hệ (Dashboard, Detail, AI) thông qua `LeadContext`.
  - Tự động duy trì và lưu trữ toàn bộ hồ sơ khách hàng ngay trên máy (LocalStorage), khắc phục triệt để và xóa sổ mọi dữ liệu mẫu (mock data), cho phép reset hệ thống sạch sẽ bằng 1 click.
- **Bảng điều khiển chiến lược (Dashboard):**
  - Tự động thống kê, tính toán KPI theo thời gian thực (Tổng lượng lead, Đang liên hệ, Hợp đồng đã chốt, v.v.).
  - Bảng Activity Feed theo sát các cập nhật và thay đổi trạng thái của từng khách hàng.
- **Quản lý danh bạ Khách hàng (Leads CRM) chi tiết:**
  - Form quản lý chuyên nghiệp với đầy đủ định danh khách hàng, công ty, phân loại tình trạng, giao quyền phụ trách.
  - Tích hợp thêm trường dữ liệu **Ghi chú (Notes & Pain points)** - là "nguyên liệu" sống để AI đọc và hiểu sâu về khách hàng.
- **Trợ lý Sale Guru AI (Contextual AI):**
  - Mô phỏng tích hợp AI (Live Tool). Tại đây, Sale Guru trực tiếp phân tích `Ghi chú` của khách hàng đang chọn để phác thảo các Kịch bản tiếp cận, các câu hỏi khai thác SPIN, và chỉ định chiến lược Xử lý từ chối phù hợp.

## 🚧 Những gì chưa có & Cần phát triển thêm (Future Roadmap)

- **Cơ sở dữ liệu đám mây (Cloud Backend):**
  - Chuyển đổi dữ liệu từ LocalStorage cục bộ lên cơ sở dữ liệu thực (Supabase / Firebase / Node.js) để các thiết bị khác nhau và nhiều nhân viên Sales có thể chia sẻ tệp khách theo thời gian thực.
- **Xác thực người dùng (Authentication & Authorization):**
  - Xây dựng trang Login hoàn chỉnh, cho phép phân quyền: Admin (nhìn thấy tất cả team), Sales Agent (chỉ nhìn thấy thông tin KH mình phụ trách).
- **Tích hợp LLM API Thực (OpenAI / Gemini):**
  - Gắn API thực tế vào mô đun *Sale Guru*. Thay vì các đoạn text dự báo sẵn, AI sẽ trả về kết quả mượt mà và sâu sắc hơn từ prompt thực tế và ghi chú dài của người dùng.
- **Tính năng Import / Export đa luồng:**
  - Bổ sung khả năng nhúng file Excel / CSV để nhập hàng loạt hàng trăm khách hàng cùng lúc vào SaleKit.

## 🗺 Sơ đồ luồng kiến trúc (Architecture Flow)

```mermaid
graph TD
    A[Quản trị viên / Sales] -->|Thêm & Sửa KH| B(Leads CRM - Input)
    B -->|Cập nhật Data + Ghi chú| C[(Lead Context / LocalStorage)]
    
    C -->|Real-time Fetch| D[Dashboard KPIs & Feed]
    C -->|Truy xuất chi tiết 1-1| G[Trang Thông số Khách Hàng - Detail]
    
    C -->|Bóc tách Pain points & Nhu cầu| E[Mô đun Sale Guru AI]
    E -->|Gửi Contextual Prompt| F[Sinh thẻ Kịch bản & Action chốt đơn]
```

## 💻 Cài đặt & Chạy cục bộ

1. **Yêu cầu môi trường:** `Node.js` hoặc `pnpm`/`bun`
2. **Clone dự án:**
   ```bash
   git clone https://github.com/sonlovinbot/sale-kit-demo.git
   cd sale-kit-demo
   ```
3. **Cài đặt thư viện phụ thuộc:**
   ```bash
   npm install
   ```
4. **Khởi chạy môi trường Dev:**
   ```bash
   npm run dev
   ```
   *Truy cập đường dẫn xuất ra màn hình Terminal (Thường là `http://localhost:8080`)*
