# android

The APK build for this app, kept in the repo so the next APK is built from here instead of from memory.

- `MainActivity.java` - runs the site from its real origin, answers every request from the bundle, and fetches `content-manifest.json`, `content-config.json` and any changed lecture file from the repo.
- `AndroidManifest.xml` - package com.hassankmal52r5crypto.radiology2, label "Faculty of Radiology Level 2".
- `ic_launcher.png` - the launcher icon (also used by my-3go).
- `build.sh` - copies the site into assets/www and builds and signs the APK.

Build:

    JAVA_HOME=/path/to/jdk-17 \
    BUILD_TOOLS=/path/to/build-tools/34.0.0 \
    ANDROID_JAR=/path/to/platforms/android-34/android.jar \
    KEYSTORE=/path/to/my3go-release.jks \
    SIGNING_PROPS=/path/to/signing.properties \
    ./android/build.sh 5 1.0.5

The signing key is not in the repo. It lives in Drive under "my3go signing - do not share", and it is the same key as my-3go: an update signed with it installs over the copy on the phone and keeps its progress.
