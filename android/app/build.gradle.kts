import java.util.Properties
import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

/* ★ 출시용 서명(77-F) — 업로드 키는 **사장님만** 가진다(KEYS.md).
   keystore.properties 가 **없으면** 출시판은 서명 없이 만들어진다(시험용 debug APK 에는 상관없음).
   그 파일·열쇠는 .gitignore 로 저장소에 안 들어간다. */
val keyProps = Properties().apply {
    val f = rootProject.file("keystore.properties")
    if (f.exists()) f.inputStream().use { load(it) }
}

android {
    namespace = "com.cosroad.app"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.cosroad.app"
        minSdk = 26
        targetSdk = 36          // Play: 2026-08-31 부터 새 앱·업데이트는 Android 16(API 36) 이상(공식 문서)
        versionCode = 4
        versionName = "0.35 (웹 v391)"
    }

    signingConfigs {
        if (keyProps.getProperty("storeFile") != null) {
            create("upload") {
                storeFile = rootProject.file(keyProps.getProperty("storeFile"))
                storePassword = keyProps.getProperty("storePassword")
                keyAlias = keyProps.getProperty("keyAlias")
                keyPassword = keyProps.getProperty("keyPassword")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            if (keyProps.getProperty("storeFile") != null) signingConfig = signingConfigs.getByName("upload")
        }
        debug {
            applicationIdSuffix = ""
        }
    }

    buildFeatures { buildConfig = true }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

kotlin {
    compilerOptions { jvmTarget.set(JvmTarget.JVM_17) }
}

dependencies {
    implementation("com.google.android.gms:play-services-location:21.3.0")
    implementation("androidx.swiperefreshlayout:swiperefreshlayout:1.1.0")
}
