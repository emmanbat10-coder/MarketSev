const isPreview = process.env.APP_VARIANT === "preview";

module.exports = {
  expo: {
    name: isPreview ? "MarketSev Test" : "MarketSev",

    // Doit correspondre au projet EAS existant
    slug: "MarketRDC",

    scheme: isPreview ? "marketrdc-test" : "marketrdc",

    version: "1.0.0",

    orientation: "portrait",

    icon: "./assets/image/logo.png",

    userInterfaceStyle: "light",

    newArchEnabled: true,

    splash: {
      backgroundColor: "#22C55E",
      resizeMode: "contain",
    },

    ios: {
      supportsTablet: true,
      bundleIdentifier: isPreview
        ? "com.marketrdc.MarketSevTest"
        : "com.marketrdc.MarketSev",
    },

    android: {
  googleServicesFile: "./google-services.json",

  adaptiveIcon: {
    foregroundImage: "./assets/adaptive-icon.png",
    backgroundColor: "#22C55E",
  },

  edgeToEdgeEnabled: true,

  predictiveBackGestureEnabled: false,

  package: isPreview
    ? "com.marketrdc.MarketSevTest"
    : "com.marketrdc.MarketSev",
},

    web: {
      favicon: "./assets/favicon.png",
    },

    plugins: [
      "expo-router",
      "expo-font",
      "expo-notifications",
    ],

    extra: {
      router: {},

      eas: {
        projectId:
          "9102b52b-3145-4c0a-a243-9d0f02a531e8",
      },
    },

    runtimeVersion: {
      policy: "appVersion",
    },

    updates: {
      url:
        "https://u.expo.dev/9102b52b-3145-4c0a-a243-9d0f02a531e8",
    },
  },
};