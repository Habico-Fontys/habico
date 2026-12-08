plugins {
    id("com.android.application")
}

android {
    namespace = "com.habico.controlpanel"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.habico.controlpanel"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0"
        buildConfigField("String", "CONTROL_PANEL_URL", "\"http://10.61.0.66/control-panel\"")
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    buildFeatures {
        buildConfig = true
    }
}
