package io.github.trihtien6.hydrofit;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.provider.AlarmClock;
import android.widget.Toast;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Locale;

/**
 * Đặt báo thức uống nước trong ứng dụng Đồng hồ của máy.
 *
 * Trang web HydroFit (chạy trong app) mở đường dẫn:
 *   intent://alarm?t=0800,0900,1000&l=Uống nước#Intent;scheme=hydrofit;package=io.github.trihtien6.hydrofit;end
 *   intent://alarm?show=1#Intent;...   → chỉ mở danh sách báo thức
 *
 * Vì trang web nào cũng có thể mở đường dẫn này, app luôn hỏi người dùng xác nhận trước khi đặt.
 * Mỗi báo thức được đặt lặp lại hằng ngày, không mở giao diện Đồng hồ (SKIP_UI) nếu máy hỗ trợ;
 * đặt lần lượt từng cái: Đồng hồ xử lý xong một cái thì quay về đây (onResume) để đặt cái tiếp theo.
 */
public class AlarmActivity extends Activity {
    private static final int MAX_ALARMS = 30;
    private static final String DEFAULT_LABEL = "HydroFit: uống nước 💧";

    private final ArrayList<int[]> times = new ArrayList<>();
    private String label = DEFAULT_LABEL;
    private int next = -1;          // -1: chưa xác nhận; 0..n: đang đặt cái thứ next
    private boolean waiting = false; // đang chờ Đồng hồ xử lý một báo thức

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        Uri uri = getIntent() != null ? getIntent().getData() : null;
        if (uri == null || !"alarm".equals(uri.getHost())) { finish(); return; }

        if ("1".equals(uri.getQueryParameter("show"))) {
            showAlarms();
            finish();
            return;
        }

        parse(uri);
        if (times.isEmpty()) {
            toast("Không có giờ nhắc hợp lệ");
            finish();
            return;
        }
        confirm();
    }

    private void parse(Uri uri) {
        String l = uri.getQueryParameter("l");
        if (l != null) {
            l = l.trim();
            if (!l.isEmpty()) label = l.length() > 40 ? l.substring(0, 40) : l;
        }
        String t = uri.getQueryParameter("t");
        if (t == null) return;
        for (String s : t.split(",")) {
            if (times.size() >= MAX_ALARMS) break;
            if (!s.matches("\\d{4}")) continue;
            int h = Integer.parseInt(s.substring(0, 2)), m = Integer.parseInt(s.substring(2));
            if (h > 23 || m > 59) continue;
            boolean dup = false;
            for (int[] x : times) if (x[0] == h && x[1] == m) { dup = true; break; }
            if (!dup) times.add(new int[]{h, m});
        }
    }

    private String fmt(int[] x) { return String.format(Locale.ROOT, "%02d:%02d", x[0], x[1]); }

    private void confirm() {
        String first = fmt(times.get(0)), last = fmt(times.get(times.size() - 1));
        String msg = "Đặt " + times.size() + " báo thức lặp lại hằng ngày trong ứng dụng Đồng hồ"
                + (times.size() > 1 ? ", từ " + first + " đến " + last : " lúc " + first)
                + ".\n\nTên báo thức: \"" + label + "\" — muốn đổi giờ, hãy xoá các báo thức này trong Đồng hồ rồi đặt lại.";
        new AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Light_Dialog_Alert)
                .setTitle("Đặt báo thức uống nước?")
                .setMessage(msg)
                .setPositiveButton("Đặt báo thức", (d, w) -> { next = 0; setNext(); })
                .setNegativeButton("Huỷ", (d, w) -> finish())
                .setOnCancelListener(d -> finish())
                .show();
    }

    private void setNext() {
        if (next >= times.size()) {
            toast("Đã đặt " + times.size() + " báo thức uống nước");
            showAlarms();
            finish();
            return;
        }
        int[] x = times.get(next++);
        Intent i = new Intent(AlarmClock.ACTION_SET_ALARM)
                .putExtra(AlarmClock.EXTRA_HOUR, x[0])
                .putExtra(AlarmClock.EXTRA_MINUTES, x[1])
                .putExtra(AlarmClock.EXTRA_MESSAGE, label)
                .putExtra(AlarmClock.EXTRA_DAYS, new ArrayList<>(Arrays.asList(1, 2, 3, 4, 5, 6, 7)))
                .putExtra(AlarmClock.EXTRA_VIBRATE, true)
                .putExtra(AlarmClock.EXTRA_SKIP_UI, true);
        try {
            waiting = true;
            startActivity(i);
        } catch (ActivityNotFoundException | SecurityException e) {
            waiting = false;
            toast("Máy không có ứng dụng Đồng hồ hỗ trợ đặt báo thức");
            finish();
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        // Đồng hồ đã xử lý xong báo thức trước → đặt cái tiếp theo
        if (waiting) { waiting = false; setNext(); }
    }

    private void showAlarms() {
        try {
            startActivity(new Intent(AlarmClock.ACTION_SHOW_ALARMS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        } catch (ActivityNotFoundException | SecurityException e) {
            toast("Máy không có ứng dụng Đồng hồ");
        }
    }

    private void toast(String s) { Toast.makeText(getApplicationContext(), s, Toast.LENGTH_LONG).show(); }
}
