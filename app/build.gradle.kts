plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.blockmania.bedrock"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.blockmania.bedrock"
        minSdk = 23
        targetSdk = 35
        versionCode = 51020
        versionName = "5.101.10"
    }

    signingConfigs {
        create("release") {
            // Never commit a keystore or signing password. These values are supplied
            // locally or by protected CI secrets at release-build time.
            val keystorePath = System.getenv("BLOCKMANIA_KEYSTORE_PATH")
            if (!keystorePath.isNullOrBlank()) storeFile = file(keystorePath)
            storePassword = System.getenv("BLOCKMANIA_KEYSTORE_PASSWORD")
            keyAlias = System.getenv("BLOCKMANIA_KEY_ALIAS")
            keyPassword = System.getenv("BLOCKMANIA_KEY_PASSWORD")
        }
    }

    buildTypes {
        release {
            signingConfig = signingConfigs.getByName("release")
            isMinifyEnabled = false
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}

dependencies {
    implementation("androidx.webkit:webkit:1.12.1")
    implementation("androidx.activity:activity-ktx:1.9.3")
}

// Fail closed: never produce an accidentally unsigned or ambiguously signed release APK.
tasks.register("verifyReleaseSigning") {
    doLast {
        val required = listOf(
            "BLOCKMANIA_KEYSTORE_PATH",
            "BLOCKMANIA_KEYSTORE_PASSWORD",
            "BLOCKMANIA_KEY_ALIAS",
            "BLOCKMANIA_KEY_PASSWORD"
        )
        val missing = required.filter { System.getenv(it).isNullOrBlank() }
        check(missing.isEmpty()) {
            "Release signing is not configured. Set: ${missing.joinToString(", ")}. See docs/RELEASE_SIGNING_5_101_10.md."
        }
        val path = System.getenv("BLOCKMANIA_KEYSTORE_PATH")!!
        check(file(path).isFile) { "BLOCKMANIA_KEYSTORE_PATH does not point to an existing keystore file." }
    }
}

tasks.matching { it.name == "preReleaseBuild" }.configureEach {
    dependsOn("verifyReleaseSigning")
}
