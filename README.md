
# Intégration Android native (Capacitor 7)

Après `npx cap add android`, copie :
- `com/tempo/organiseur/TempoNativePlugin.java` vers `android/app/src/main/java/com/tempo/organiseur/`
- `com/tempo/organiseur/AlarmReceiver.java` au même endroit
- remplace `MainActivity.java` avec le fichier fourni (ou ajoute seulement `registerPlugin` à ton MainActivity existant).

Ajoute les permissions et receiver du fichier `AndroidManifest-additions.xml` dans `android/app/src/main/AndroidManifest.xml`, à l'intérieur de `<manifest>` pour les permissions et de `<application>` pour le receiver.

Vérifie le `namespace` Android. Il doit correspondre à `com.tempo.organiseur`.
