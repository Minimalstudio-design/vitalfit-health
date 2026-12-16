-- VitalFit V4.7 · Siết bảo mật theo cảnh báo Supabase Advisor (16/12/2026)
-- Chạy trong Supabase > SQL Editor. Không đụng dữ liệu, chỉ đổi quyền và một policy.

-- 1) Hàm trigger / event trigger không cần gọi qua API (/rest/v1/rpc/...).
--    Trigger vẫn chạy bình thường sau khi thu quyền EXECUTE.
revoke execute on function public.handle_new_vitalfit_user() from public, anon, authenticated;
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;

-- 2) Thống kê và duyệt PT chỉ dành cho người đã đăng nhập (hàm bên trong vẫn tự kiểm tra admin).
revoke execute on function public.admin_stats() from public, anon;
revoke execute on function public.approve_pt_request(uuid) from public, anon;

-- 3) Policy cập nhật số đo: gọi auth.uid() một lần mỗi truy vấn thay vì mỗi dòng (nhanh hơn khi nhiều dữ liệu).
alter policy body_measurements_update_own on public.body_measurements
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Giữ nguyên: is_app_admin() (các policy RLS cần nó) và place_shop_order (khách chưa đăng nhập vẫn đặt hàng được).
-- Việc cần làm tay trong Dashboard: Authentication > Providers > Email > bật "Leaked password protection" (nếu gói của bạn hỗ trợ).
