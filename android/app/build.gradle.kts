plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "app.mdview"
    compileSdk = 34

    defaultConfig {
        applicationId = "app.mdview"
        // 30 (Android 11) is where "all files access" begins, which the file browser is built on
        minSdk = 30
        targetSdk = 34
        versionCode = 3
        versionName = "0.2.0"
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    testImplementation("junit:junit:4.13.2")
}

// The viewer itself is the web part of this project (../web). It is built into
// src/main/assets/web by ../build.mjs; doing that before every app build keeps the two in step.
val buildWeb by tasks.registering(Exec::class) {
    workingDir = rootDir.parentFile
    commandLine("cmd", "/c", "node", "build.mjs")
}
tasks.named("preBuild") { dependsOn(buildWeb) }
