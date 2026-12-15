
package com.tempo.organiseur;

import android.Manifest;
import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.CalendarContract;
import android.provider.Settings;
import com.getcapacitor.*;
import com.getcapacitor.annotation.*;
import java.util.TimeZone;

@CapacitorPlugin(
    name = "TempoNative",
    permissions = {
        @Permission(alias = "notifications", strings = {Manifest.permission.POST_NOTIFICATIONS}),
        @Permission(alias = "calendar", strings = {Manifest.permission.READ_CALENDAR, Manifest.permission.WRITE_CALENDAR})
    }
)
public class TempoNativePlugin extends Plugin {
    @PluginMethod
    public void requestPermissions(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 33 && getPermissionState("notifications") != PermissionState.GRANTED) {
            requestPermissionForAlias("notifications", call, "permissionsResult");
            return;
        }
        if (getPermissionState("calendar") != PermissionState.GRANTED) {
            requestPermissionForAlias("calendar", call, "permissionsResult");
            return;
        }
        JSObject result = new JSObject();
        result.put("message", "Permissions vérifiées. Vérifie aussi l'accès aux alarmes exactes dans Android.");
        call.resolve(result);
    }

    @PermissionCallback
    private void permissionsResult(PluginCall call) {
        JSObject result = new JSObject();
        result.put("message", "Demande de permissions terminée. Autorise les notifications et le calendrier si nécessaire.");
        call.resolve(result);
    }

    @PluginMethod
    public void scheduleAlarm(PluginCall call) {
        String id = call.getString("id");
        String title = call.getString("title", "Activité Tempo");
        String body = call.getString("body", "Ton activité commence bientôt.");
        Long at = call.getLong("at");
        if (id == null || at == null) { call.reject("Paramètres manquants"); return; }
        Context ctx = getContext();
        AlarmManager manager = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (Build.VERSION.SDK_INT >= 31 && !manager.canScheduleExactAlarms()) {
            Intent settings = new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM);
            settings.setData(Uri.parse("package:" + ctx.getPackageName()));
            settings.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(settings);
            call.reject("Autorise les alarmes exactes puis réessaie.");
            return;
        }
        Intent intent = new Intent(ctx, AlarmReceiver.class);
        intent.putExtra("title", title);
        intent.putExtra("body", body);
        int requestCode = id.hashCode();
        PendingIntent pi = PendingIntent.getBroadcast(ctx, requestCode, intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        if (Build.VERSION.SDK_INT >= 23) manager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
        else manager.setExact(AlarmManager.RTC_WAKEUP, at, pi);
        call.resolve();
    }

    @PluginMethod
    public void cancelAlarm(PluginCall call) {
        String id = call.getString("id");
        if (id == null) { call.reject("id manquant"); return; }
        Context ctx = getContext();
        AlarmManager manager = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        Intent intent = new Intent(ctx, AlarmReceiver.class);
        PendingIntent pi = PendingIntent.getBroadcast(ctx, id.hashCode(), intent,
            PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE);
        if (pi != null) { manager.cancel(pi); pi.cancel(); }
        call.resolve();
    }

    @PluginMethod
    public void addCalendarEvent(PluginCall call) {
        if (getPermissionState("calendar") != PermissionState.GRANTED) {
            call.reject("Permission calendrier non accordée."); return;
        }
        String title = call.getString("title");
        Long start = call.getLong("start");
        Long end = call.getLong("end");
        if (title == null || start == null || end == null) { call.reject("Paramètres manquants"); return; }
        ContentValues values = new ContentValues();
        values.put(CalendarContract.Events.TITLE, title);
        values.put(CalendarContract.Events.DESCRIPTION, call.getString("description", "Activité planifiée avec Tempo"));
        values.put(CalendarContract.Events.DTSTART, start);
        values.put(CalendarContract.Events.DTEND, end);
        values.put(CalendarContract.Events.EVENT_TIMEZONE, TimeZone.getDefault().getID());
        values.put(CalendarContract.Events.CALENDAR_ID, 1);
        values.put(CalendarContract.Events.HAS_ALARM, 1);
        Uri uri = getContext().getContentResolver().insert(CalendarContract.Events.CONTENT_URI, values);
        if (uri == null) { call.reject("Impossible de créer l'événement. Vérifie le calendrier par défaut."); return; }
        ContentValues reminder = new ContentValues();
        reminder.put(CalendarContract.Reminders.EVENT_ID, Long.parseLong(uri.getLastPathSegment()));
        reminder.put(CalendarContract.Reminders.MINUTES, 10);
        reminder.put(CalendarContract.Reminders.METHOD, CalendarContract.Reminders.METHOD_ALERT);
        getContext().getContentResolver().insert(CalendarContract.Reminders.CONTENT_URI, reminder);
        JSObject result = new JSObject(); result.put("uri", uri.toString()); call.resolve(result);
    }
}
