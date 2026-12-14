
package com.tempo.organiseur;

import android.app.*;
import android.content.*;
import android.os.Build;
import android.os.Vibrator;
import android.os.VibrationEffect;
import android.os.VibratorManager;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.net.Uri;

public class AlarmReceiver extends BroadcastReceiver {
    private static final String CHANNEL = "tempo_activity_reminders";
    @Override public void onReceive(Context context, Intent intent) {
        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel ch = new NotificationChannel(CHANNEL, "Rappels Tempo", NotificationManager.IMPORTANCE_HIGH);
            ch.enableVibration(true);
            ch.setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM),
                new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build());
            nm.createNotificationChannel(ch);
        }
        String title = intent.getStringExtra("title");
        String body = intent.getStringExtra("body");
        Notification.Builder builder = Build.VERSION.SDK_INT >= 26
            ? new Notification.Builder(context, CHANNEL) : new Notification.Builder(context);
        builder.setSmallIcon(context.getApplicationInfo().icon)
            .setContentTitle(title == null ? "Tempo" : title)
            .setContentText(body == null ? "Ton activité commence bientôt." : body)
            .setAutoCancel(true).setCategory(Notification.CATEGORY_ALARM)
            .setPriority(Notification.PRIORITY_MAX);
        nm.notify((int)System.currentTimeMillis(), builder.build());
        try {
            if (Build.VERSION.SDK_INT >= 31) {
                Vibrator v = ((VibratorManager)context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE)).getDefaultVibrator();
                v.vibrate(VibrationEffect.createWaveform(new long[]{0,400,200,400}, -1));
            } else {
                Vibrator v = (Vibrator)context.getSystemService(Context.VIBRATOR_SERVICE);
                if (Build.VERSION.SDK_INT >= 26) v.vibrate(VibrationEffect.createWaveform(new long[]{0,400,200,400}, -1));
                else v.vibrate(800);
            }
        } catch (Exception ignored) {}
    }
}
