# Khía cạnh phân tán trong hệ thống chat thời gian thực

Hệ thống được xây dựng dựa trên kiến trúc phân tán nhằm khắc phục những hạn chế của mô hình máy chủ đơn (single server) truyền thống. Trong mô hình tập trung, toàn bộ yêu cầu từ người dùng đều được xử lý bởi một máy chủ duy nhất. Khi số lượng người dùng tăng lên, máy chủ này dễ trở thành điểm nghẽn về hiệu năng, đồng thời nếu xảy ra sự cố thì toàn bộ dịch vụ sẽ bị gián đoạn. Do đó, đề tài lựa chọn áp dụng kiến trúc đa máy chủ (multi-server architecture) nhằm nâng cao khả năng mở rộng và tăng tính sẵn sàng của hệ thống.

Cụ thể, hệ thống bao gồm nhiều Chat Server hoạt động song song, mỗi máy chủ chịu trách nhiệm tiếp nhận và xử lý kết nối từ một nhóm người dùng nhất định. Các Chat Server này không hoạt động độc lập mà được liên kết với nhau thông qua Redis Pub/Sub. Redis đóng vai trò như một bộ môi giới thông điệp (message broker), cho phép các máy chủ trao đổi dữ liệu theo mô hình Publish/Subscribe.

Khi một người dùng gửi tin nhắn, Chat Server đang phục vụ người dùng đó sẽ thực hiện hai tác vụ chính. Thứ nhất, nội dung tin nhắn được lưu trữ vào cơ sở dữ liệu MySQL nhằm đảm bảo tính bền vững của dữ liệu và hỗ trợ truy xuất lịch sử trò chuyện khi cần thiết. Thứ hai, máy chủ sẽ phát (publish) thông điệp lên Redis thông qua một kênh (channel) đã được định nghĩa trước. Các Chat Server khác đang đăng ký (subscribe) vào kênh này sẽ nhận được thông điệp và chuyển tiếp tới những người dùng đang kết nối với chúng. Nhờ cơ chế đó, người dùng kết nối tới các máy chủ khác nhau vẫn có thể giao tiếp với nhau theo thời gian thực như đang sử dụng một hệ thống thống nhất.

Bên cạnh việc đồng bộ tin nhắn, Redis Pub/Sub còn được sử dụng để đồng bộ các sự kiện khác của hệ thống như trạng thái trực tuyến (online/offline) của người dùng và việc tạo mới phòng trò chuyện. Điều này giúp đảm bảo tính nhất quán giữa các nút trong hệ thống, đồng thời nâng cao trải nghiệm người dùng khi mọi thay đổi đều được cập nhật tức thời trên tất cả các máy chủ.

Kiến trúc được đề xuất còn thể hiện đặc tính mở rộng theo chiều ngang (horizontal scalability) của hệ phân tán. Khi nhu cầu sử dụng tăng lên, hệ thống có thể bổ sung thêm các Chat Server mới mà không cần thay đổi cấu trúc tổng thể. Việc phân phối người dùng lên nhiều máy chủ giúp giảm tải cho từng nút xử lý, cải thiện hiệu năng và tăng khả năng phục vụ đồng thời của hệ thống.

Ngoài ra, hệ thống cũng thể hiện tính chịu lỗi (fault tolerance) ở mức cơ bản. Trong trường hợp một Chat Server gặp sự cố, các Chat Server còn lại vẫn tiếp tục hoạt động và phục vụ những người dùng đang kết nối tới chúng. Mặc dù người dùng kết nối trực tiếp tới máy chủ gặp lỗi có thể bị gián đoạn tạm thời, toàn bộ hệ thống không bị ngừng hoạt động hoàn toàn. Đây là một trong những ưu điểm quan trọng của kiến trúc phân tán so với mô hình tập trung.

Thông qua việc áp dụng kiến trúc đa máy chủ kết hợp Redis Pub/Sub, đề tài không chỉ đáp ứng yêu cầu về chức năng của một ứng dụng nhắn tin thời gian thực mà còn thể hiện rõ các đặc trưng cốt lõi của hệ thống phân tán, bao gồm: phân tán xử lý, giao tiếp giữa các nút, đồng bộ dữ liệu, khả năng mở rộng và tính sẵn sàng của dịch vụ.

## Minh họa luồng xử lý tin nhắn giữa các máy chủ

```text
User A
   │
   ▼
Chat Server 3000
   │
   ├─ Lưu tin nhắn vào MySQL
   │
   └─ Publish thông điệp lên Redis
                │
                ▼
         Redis Pub/Sub
                │
                ▼
Chat Server 3001
   │
   └─ Chuyển tiếp tin nhắn
                │
                ▼
             User B
```

Luồng xử lý trên cho thấy mặc dù User A và User B kết nối tới hai Chat Server khác nhau, việc sử dụng Redis Pub/Sub giúp các máy chủ phối hợp với nhau để duy trì trải nghiệm giao tiếp liền mạch. Đây chính là minh chứng rõ ràng cho việc áp dụng các nguyên lý của hệ thống phân tán vào bài toán xây dựng ứng dụng nhắn tin thời gian thực.

sử dụng phương pháp mô phỏng hệ phân tán trên cùng một máy tính bằng cách khởi chạy nhiều instance độc lập của Chat Server trên các cổng khác nhau. Mỗi instance là một tiến trình Node.js riêng biệt, có bộ nhớ và kết nối Socket.IO độc lập. Các instance này giao tiếp với nhau thông qua Redis Pub/Sub. Vì vậy, việc thay đổi cổng chỉ là cách để định danh và truy cập các node khác nhau trong quá trình demo,